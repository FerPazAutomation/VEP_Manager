import { PrismaClient, type MembershipRole } from "@vep/database";
import { getTestDatabaseUrl } from "@vep/database/test-support";
import { buildApp, type BuildAppOptions } from "../app.js";
import { hashPassword } from "../auth/password.js";
import { SESSION_COOKIE } from "../auth/guards.js";

export const testDb = new PrismaClient({ datasourceUrl: getTestDatabaseUrl() });

export const TEST_ORIGIN = "http://localhost:4321";
export const TEST_PASSWORD = "contraseña-de-prueba-ficticia";

// Parámetros scrypt bajos: los tests no necesitan costo de producción.
const FAST_SCRYPT = { N: 2 ** 10, r: 8, p: 1 };

export async function resetDb() {
  await testDb.auditLog.deleteMany();
  await testDb.batchConfirmation.deleteMany();
  await testDb.batchItemFollowup.deleteMany();
  await testDb.client.deleteMany();
  await testDb.invitation.deleteMany();
  await testDb.session.deleteMany();
  await testDb.membership.deleteMany();
  await testDb.user.deleteMany();
  await testDb.organization.deleteMany();
}

export function buildTestApp(options: BuildAppOptions = {}) {
  return buildApp({
    db: testDb,
    webOrigin: TEST_ORIGIN,
    cookieSecure: false,
    loginRateLimit: { max: 1000, timeWindow: 60_000 },
    ...options,
  });
}

export async function createOrg(name: string) {
  return testDb.organization.create({ data: { name } });
}

export async function createMember(
  organizationId: string,
  email: string,
  role: MembershipRole,
  opts: { isActive?: boolean } = {},
) {
  const user = await testDb.user.create({
    data: {
      email,
      name: `Ficticio ${email}`,
      passwordHash: await hashPassword(TEST_PASSWORD, FAST_SCRYPT),
      isActive: opts.isActive ?? true,
    },
  });
  const membership = await testDb.membership.create({
    data: { userId: user.id, organizationId, role },
  });
  return { user, membership };
}

type TestApp = Awaited<ReturnType<typeof buildApp>>;

export async function login(app: TestApp, email: string, password = TEST_PASSWORD) {
  const response = await app.inject({
    method: "POST",
    url: "/auth/login",
    headers: { origin: TEST_ORIGIN },
    payload: { email, password },
  });
  const cookie = response.cookies.find((c) => c.name === SESSION_COOKIE);
  return { response, token: cookie?.value };
}

export function withSession(token: string | undefined): Record<string, string> {
  return token ? { [SESSION_COOKIE]: token } : {};
}
