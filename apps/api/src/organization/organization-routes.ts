import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "@vep/database";
import type { OrganizationMembersResponse } from "@vep/shared";
import { authOf, type Guards } from "../auth/guards.js";

export type OrganizationRoutesOptions = { db: PrismaClient; guards: Guards };

export async function organizationRoutes(app: FastifyInstance, options: OrganizationRoutesOptions) {
  const { db, guards } = options;

  /** Solo ORG_ADMIN. Lista miembros del estudio de la sesión; nunca acepta un organizationId externo. */
  app.get(
    "/organization/members",
    { preHandler: guards.requireRole("ORG_ADMIN") },
    async (request): Promise<OrganizationMembersResponse> => {
      const { organization } = authOf(request);
      const memberships = await db.membership.findMany({
        where: { organizationId: organization.id },
        include: { user: { select: { id: true, name: true, email: true, isActive: true } } },
        orderBy: { createdAt: "asc" },
      });
      return {
        members: memberships.map((m) => ({
          userId: m.user.id,
          name: m.user.name,
          email: m.user.email,
          role: m.role,
          isActive: m.user.isActive,
        })),
      };
    },
  );
}
