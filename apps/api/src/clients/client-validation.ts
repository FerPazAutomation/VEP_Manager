import { z } from "zod";

/**
 * Forma del body: solo tipos y largos máximos. Las reglas de negocio (CUIT, celular, medio de pago)
 * las valida `validateClientInput` de @vep/business-rules para devolver un mensaje por campo.
 * organizationId no existe acá: zod lo descarta y el estudio sale siempre de la sesión.
 */
export const ClientBody = z.object({
  name: z.string().max(500).optional(),
  cuit: z.string().max(50).optional(),
  phone: z.string().max(50).nullable().optional(),
  email: z.string().max(254).nullable().optional(),
  preferredPaymentMethod: z.string().max(50).optional(),
  isActive: z.boolean().optional(),
});
