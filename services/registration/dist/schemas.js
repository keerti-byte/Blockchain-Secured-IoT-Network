"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.statusUpdateSchema = exports.rotateCredentialsSchema = exports.registerDeviceSchema = void 0;
const zod_1 = require("zod");
exports.registerDeviceSchema = zod_1.z.object({
    deviceId: zod_1.z.string().uuid(),
    owner: zod_1.z.string().regex(/^0x[a-fA-F0-9]{40}$/),
    manufacturerId: zod_1.z.string().min(3),
    firmwareHash: zod_1.z.string().regex(/^0x[a-fA-F0-9]{64}$/),
    credentialsHash: zod_1.z.string().regex(/^0x[a-fA-F0-9]{64}$/)
});
exports.rotateCredentialsSchema = zod_1.z.object({
    deviceId: zod_1.z.string().uuid(),
    credentialsHash: zod_1.z.string().regex(/^0x[a-fA-F0-9]{64}$/)
});
exports.statusUpdateSchema = zod_1.z.object({
    deviceId: zod_1.z.string().uuid(),
    status: zod_1.z.enum(["Active", "Suspended", "Revoked"]),
    reasonCode: zod_1.z.string().regex(/^0x[a-fA-F0-9]{64}$/)
});
