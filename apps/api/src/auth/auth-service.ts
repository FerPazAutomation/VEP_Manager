import type { PrismaClient } from "@vep/database";
import type { AuthMeResponse } from "@vep/shared";
import { generateRandomPassword, hashPassword, verifyPassword } from "./password.js";
import { generateSessionToken, hashSessionToken } from "./token.js";

/** Identidad resuelta de una petición autenticada. El tenant sale de acá y de ningún otro lado. */
export type AuthContext = AuthMeResponse & { sessionId: string };

export type LoginResult = { token: string; expiresAt: Date; context: AuthContext };

export type AuthServiceOptions = {
  /** Vida máxima absoluta de la sesión, haya o no actividad. */
  sessionTtlMs: number;
  /** Cierre por inactividad: sin peticiones durante este tiempo, la sesión se revoca. */
  idleTimeoutMs: number;
};

export const DEFAULT_SESSION_TTL_MS = 8 * 60 * 60 * 1000;
export const DEFAULT_IDLE_TIMEOUT_MS = 2 * 60 * 60 * 1000;
/** Evita escribir en la base en cada petición; el error máximo del cierre por inactividad es este valor. */
const LAST_SEEN_UPDATE_INTERVAL_MS = 60 * 1000;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function createAuthService(db: PrismaClient, options: AuthServiceOptions) {
  // Hash señuelo: si el email no existe igual corremos scrypt, así el tiempo de respuesta
  // no revela qué emails están registrados.
  let decoyHash: Promise<string> | undefined;
  const getDecoyHash = () => (decoyHash ??= hashPassword(generateRandomPassword()));

  async function login(email: string, password: string): Promise<LoginResult | null> {
    const user = await db.user.findUnique({
      where: { email: normalizeEmail(email) },
      include: {
        // Sin selector multi-estudio todavía: se usa la membresía más antigua.
        memberships: { orderBy: { createdAt: "asc" }, take: 1, include: { organization: true } },
      },
    });

    if (!user) {
      await verifyPassword(password, await getDecoyHash());
      return null;
    }

    const passwordOk = await verifyPassword(password, user.passwordHash);
    const membership = user.memberships[0];
    if (!passwordOk || !user.isActive || !membership) return null;

    return createSession(membership.id);
  }

  /** Abre sesión en una membresía concreta: al aceptar una invitación entra a ESE estudio. */
  async function createSession(membershipId: string): Promise<LoginResult | null> {
    const membership = await db.membership.findUnique({
      where: { id: membershipId },
      include: {
        user: { select: { id: true, email: true, name: true, isActive: true } },
        organization: { select: { id: true, name: true } },
      },
    });
    if (!membership || !membership.user.isActive) return null;

    const token = generateSessionToken();
    const expiresAt = new Date(Date.now() + options.sessionTtlMs);
    const session = await db.session.create({
      data: { tokenHash: hashSessionToken(token), membershipId: membership.id, expiresAt },
    });

    return {
      token,
      expiresAt,
      context: {
        sessionId: session.id,
        user: { id: membership.user.id, email: membership.user.email, name: membership.user.name },
        organization: membership.organization,
        role: membership.role,
      },
    };
  }

  /**
   * Devuelve null si el token no existe, está revocado, vencido, inactivo por más de
   * idleTimeoutMs o el usuario fue desactivado.
   */
  async function resolveSession(token: string): Promise<AuthContext | null> {
    const session = await db.session.findUnique({
      where: { tokenHash: hashSessionToken(token) },
      include: {
        membership: {
          include: {
            user: { select: { id: true, email: true, name: true, isActive: true } },
            organization: { select: { id: true, name: true } },
          },
        },
      },
    });

    const now = new Date();
    if (!session || session.revokedAt || session.expiresAt <= now) return null;
    const { user, organization, role } = session.membership;
    if (!user.isActive) return null;

    const idleMs = now.getTime() - session.lastSeenAt.getTime();
    if (idleMs > options.idleTimeoutMs) {
      await db.session.update({ where: { id: session.id }, data: { revokedAt: now } });
      return null;
    }
    if (idleMs > LAST_SEEN_UPDATE_INTERVAL_MS) {
      await db.session.update({ where: { id: session.id }, data: { lastSeenAt: now } });
    }

    return {
      sessionId: session.id,
      user: { id: user.id, email: user.email, name: user.name },
      organization,
      role,
    };
  }

  async function logout(token: string): Promise<void> {
    await db.session.updateMany({
      where: { tokenHash: hashSessionToken(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  return { login, createSession, resolveSession, logout };
}

export type AuthService = ReturnType<typeof createAuthService>;
