import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import type { PrismaClient } from "@vep/database";
import type {
  AuthMeResponse,
  CreateInvitationResponse,
  InvitationPreviewResponse,
  OrganizationInvitation,
  OrganizationInvitationsResponse,
} from "@vep/shared";
import type { AuthService } from "../auth/auth-service.js";
import { normalizeEmail } from "../auth/auth-service.js";
import { AUDIT_ACTIONS, recordAudit } from "../audit/audit-service.js";
import { authOf, type Guards, sendError, SESSION_COOKIE } from "../auth/guards.js";
import { hashPassword, MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH, verifyPassword } from "../auth/password.js";
import { generateSessionToken, hashSessionToken } from "../auth/token.js";

export const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export type InvitationRoutesOptions = {
  db: PrismaClient;
  guards: Guards;
  authService: AuthService;
  cookieSecure: boolean;
  acceptRateLimit: { max: number; timeWindow: number };
};

const CreateBody = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  name: z.string().trim().min(1).max(200),
  role: z.enum(["ORG_ADMIN", "ACCOUNTANT"]),
});

const TokenParams = z.object({ token: z.string().min(20).max(128) });
const IdParams = z.object({ id: z.string().min(1).max(64) });
const AcceptBody = z.object({
  token: z.string().min(20).max(128),
  password: z.string().min(1).max(MAX_PASSWORD_LENGTH),
});

function toInvitation(row: {
  id: string;
  email: string;
  name: string;
  role: OrganizationInvitation["role"];
  expiresAt: Date;
  createdAt: Date;
}): OrganizationInvitation {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    status: row.expiresAt.getTime() <= Date.now() ? "expired" : "pending",
    expiresAt: row.expiresAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}

function sendInvalidInvite(reply: FastifyReply) {
  return sendError(reply, 404, {
    error: "INVITATION_INVALID",
    message: "Esa invitación no es válida o ya no está disponible.",
  });
}

function toMe({ user, organization, role }: AuthMeResponse): AuthMeResponse {
  return { user, organization, role };
}

export async function invitationRoutes(app: FastifyInstance, options: InvitationRoutesOptions) {
  const { db, guards, authService, cookieSecure, acceptRateLimit } = options;

  app.get(
    "/organization/invitations",
    { preHandler: guards.requireRole("ORG_ADMIN") },
    async (request): Promise<OrganizationInvitationsResponse> => {
      const { organization } = authOf(request);
      const invitations = await db.invitation.findMany({
        where: { organizationId: organization.id, acceptedAt: null, revokedAt: null },
        orderBy: { createdAt: "desc" },
      });
      return { invitations: invitations.map(toInvitation) };
    },
  );

  app.post(
    "/organization/invitations",
    { preHandler: guards.requireRole("ORG_ADMIN") },
    async (request, reply) => {
      const parsed = CreateBody.safeParse(request.body);
      if (!parsed.success) {
        return sendError(reply, 400, { error: "INVALID_REQUEST", message: "Completá nombre, email y rol." });
      }

      const { organization, user } = authOf(request);
      const email = normalizeEmail(parsed.data.email);
      const existingMember = await db.membership.findFirst({
        where: { organizationId: organization.id, user: { email } },
      });
      if (existingMember) {
        return sendError(reply, 409, {
          error: "MEMBER_ALREADY",
          message: "Esa persona ya es miembro de este estudio.",
        });
      }

      const token = generateSessionToken();
      const invitation = await db.$transaction(async (tx) => {
        await tx.invitation.updateMany({
          where: { organizationId: organization.id, email, acceptedAt: null, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        return tx.invitation.create({
          data: {
            organizationId: organization.id,
            email,
            name: parsed.data.name,
            role: parsed.data.role,
            tokenHash: hashSessionToken(token),
            invitedByUserId: user.id,
            expiresAt: new Date(Date.now() + INVITATION_TTL_MS),
          },
        });
      });

      await recordAudit(db, {
        organizationId: organization.id,
        actorUserId: user.id,
        action: AUDIT_ACTIONS.INVITATION_CREATED,
        entityType: "invitation",
        entityId: invitation.id,
        summary: `Invitación creada para ${invitation.name}`,
      });
      const body: CreateInvitationResponse = { invitation: toInvitation(invitation), token };
      return reply.code(201).send(body);
    },
  );

  app.post(
    "/organization/invitations/:id/revoke",
    { preHandler: guards.requireRole("ORG_ADMIN") },
    async (request, reply) => {
      const params = IdParams.safeParse(request.params);
      if (!params.success) {
        return sendError(reply, 404, { error: "NOT_FOUND", message: "No encontramos esa invitación." });
      }
      const { organization, user } = authOf(request);
      const existing = await db.invitation.findFirst({
        where: {
          id: params.data.id,
          organizationId: organization.id,
          acceptedAt: null,
          revokedAt: null,
        },
      });
      if (!existing) {
        return sendError(reply, 404, { error: "NOT_FOUND", message: "No encontramos esa invitación." });
      }
      const updated = await db.invitation.updateMany({
        where: {
          id: existing.id,
          organizationId: organization.id,
          acceptedAt: null,
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
      if (updated.count === 0) {
        return sendError(reply, 404, { error: "NOT_FOUND", message: "No encontramos esa invitación." });
      }
      await recordAudit(db, {
        organizationId: organization.id,
        actorUserId: user.id,
        action: AUDIT_ACTIONS.INVITATION_REVOKED,
        entityType: "invitation",
        entityId: existing.id,
        summary: `Invitación revocada para ${existing.name}`,
      });
      return reply.code(204).send();
    },
  );

  app.get("/auth/invitations/:token", async (request, reply) => {
    const params = TokenParams.safeParse(request.params);
    if (!params.success) return sendInvalidInvite(reply);

    const invitation = await db.invitation.findUnique({
      where: { tokenHash: hashSessionToken(params.data.token) },
      include: { organization: { select: { name: true } } },
    });
    if (!invitation || invitation.acceptedAt || invitation.revokedAt || invitation.expiresAt <= new Date()) {
      return sendInvalidInvite(reply);
    }

    const accountExists = Boolean(await db.user.findUnique({ where: { email: invitation.email }, select: { id: true } }));
    const body: InvitationPreviewResponse = {
      email: invitation.email,
      name: invitation.name,
      role: invitation.role,
      organizationName: invitation.organization.name,
      accountExists,
    };
    return body;
  });

  app.post(
    "/auth/invitations/accept",
    { config: { rateLimit: acceptRateLimit } },
    async (request, reply) => {
      const parsed = AcceptBody.safeParse(request.body);
      if (!parsed.success) {
        return sendError(reply, 400, { error: "INVALID_REQUEST", message: "Completá la contraseña." });
      }

      const invitation = await db.invitation.findUnique({
        where: { tokenHash: hashSessionToken(parsed.data.token) },
      });
      if (!invitation || invitation.acceptedAt || invitation.revokedAt || invitation.expiresAt <= new Date()) {
        return sendInvalidInvite(reply);
      }

      const existingUser = await db.user.findUnique({ where: { email: invitation.email } });
      let membershipId: string;

      if (existingUser) {
        if (!existingUser.isActive) return sendInvalidInvite(reply);
        const passwordOk = await verifyPassword(parsed.data.password, existingUser.passwordHash);
        if (!passwordOk) {
          return sendError(reply, 401, { error: "INVALID_CREDENTIALS", message: "Email o contraseña incorrectos." });
        }
        const already = await db.membership.findUnique({
          where: { userId_organizationId: { userId: existingUser.id, organizationId: invitation.organizationId } },
        });
        if (already) {
          await db.invitation.update({ where: { id: invitation.id }, data: { acceptedAt: new Date() } });
          return sendError(reply, 409, {
            error: "MEMBER_ALREADY",
            message: "Ya formás parte de este estudio. Iniciá sesión para continuar.",
          });
        }
        const membership = await db.membership.create({
          data: { userId: existingUser.id, organizationId: invitation.organizationId, role: invitation.role },
        });
        membershipId = membership.id;
      } else {
        if (parsed.data.password.length < MIN_PASSWORD_LENGTH) {
          return sendError(reply, 400, {
            error: "INVALID_REQUEST",
            message: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
          });
        }
        const passwordHash = await hashPassword(parsed.data.password);
        const created = await db.$transaction(async (tx) => {
          const user = await tx.user.create({
            data: { email: invitation.email, name: invitation.name, passwordHash },
          });
          return tx.membership.create({
            data: { userId: user.id, organizationId: invitation.organizationId, role: invitation.role },
          });
        });
        membershipId = created.id;
      }

      await db.invitation.update({ where: { id: invitation.id }, data: { acceptedAt: new Date() } });
      const actor = existingUser ?? (await db.user.findUnique({ where: { email: invitation.email } }));
      await recordAudit(db, {
        organizationId: invitation.organizationId,
        actorUserId: actor?.id ?? null,
        action: AUDIT_ACTIONS.INVITATION_ACCEPTED,
        entityType: "invitation",
        entityId: invitation.id,
        summary: `Invitación aceptada por ${invitation.name}`,
      });

      const previous = request.cookies[SESSION_COOKIE];
      if (previous) await authService.logout(previous);

      const session = await authService.createSession(membershipId);
      if (!session) return sendInvalidInvite(reply);

      reply.setCookie(SESSION_COOKIE, session.token, {
        httpOnly: true,
        secure: cookieSecure,
        sameSite: "lax",
        path: "/",
        expires: session.expiresAt,
      });
      return toMe(session.context);
    },
  );
}
