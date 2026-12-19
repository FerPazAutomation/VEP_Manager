import type { MembershipRole } from "@vep/shared";

const ROLE_LABELS: Record<MembershipRole, string> = {
  ORG_ADMIN: "Administración del estudio",
  ACCOUNTANT: "Contador/a",
};

export function roleLabel(role: MembershipRole): string {
  return ROLE_LABELS[role];
}
