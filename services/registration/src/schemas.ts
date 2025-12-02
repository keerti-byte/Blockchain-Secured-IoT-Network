import { z } from "zod";

export const registerDeviceSchema = z.object({
  deviceId: z.string().uuid(),
  owner: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  manufacturerId: z.string().min(3),
  firmwareHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/),
  credentialsHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/)
});

export const rotateCredentialsSchema = z.object({
  deviceId: z.string().uuid(),
  credentialsHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/)
});

export const statusUpdateSchema = z.object({
  deviceId: z.string().uuid(),
  status: z.enum(["Active", "Suspended", "Revoked"]),
  reasonCode: z.string().regex(/^0x[a-fA-F0-9]{64}$/)
});

export type RegisterDeviceInput = z.infer<typeof registerDeviceSchema>;
export type RotateCredentialsInput = z.infer<typeof rotateCredentialsSchema>;
export type StatusUpdateInput = z.infer<typeof statusUpdateSchema>;
