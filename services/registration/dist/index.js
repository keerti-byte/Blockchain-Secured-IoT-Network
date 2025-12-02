"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const http_errors_1 = __importDefault(require("http-errors"));
const logger_1 = require("./logger");
const blockchain_1 = require("./blockchain");
const schemas_1 = require("./schemas");
const db_1 = require("./db");
const config_1 = require("./config");
const app = (0, express_1.default)();
app.use(express_1.default.json({ limit: "1mb" }));
app.use(logger_1.httpLogger);
function uuidToBytes16(uuid) {
    const hex = uuid.replace(/-/g, "");
    if (hex.length !== 32) {
        throw (0, http_errors_1.default)(400, "deviceId must be a valid UUID v4");
    }
    return `0x${hex}`;
}
const statusToEnum = {
    Active: 1,
    Suspended: 2,
    Revoked: 3
};
app.post("/devices/register", async (req, res, next) => {
    try {
        const payload = schemas_1.registerDeviceSchema.parse(req.body);
        const tx = await blockchain_1.registryContract.registerDevice(uuidToBytes16(payload.deviceId), payload.owner, payload.manufacturerId, payload.firmwareHash, payload.credentialsHash);
        const receipt = await tx.wait();
        await (0, db_1.insertDeviceAuditEntry)({
            deviceId: payload.deviceId,
            event: "DeviceRegistered",
            metadata: { txHash: receipt?.hash }
        });
        res.status(201).json({ txHash: receipt?.hash });
    }
    catch (error) {
        next(error);
    }
});
app.post("/devices/rotate-credentials", async (req, res, next) => {
    try {
        const payload = schemas_1.rotateCredentialsSchema.parse(req.body);
        const tx = await blockchain_1.registryContract.rotateCredentials(uuidToBytes16(payload.deviceId), payload.credentialsHash);
        const receipt = await tx.wait();
        await (0, db_1.insertDeviceAuditEntry)({
            deviceId: payload.deviceId,
            event: "CredentialsRotated",
            metadata: { txHash: receipt?.hash }
        });
        res.json({ txHash: receipt?.hash });
    }
    catch (error) {
        next(error);
    }
});
app.post("/devices/status", async (req, res, next) => {
    try {
        const payload = schemas_1.statusUpdateSchema.parse(req.body);
        const statusEnum = statusToEnum[payload.status];
        if (!statusEnum) {
            throw (0, http_errors_1.default)(400, "Unknown status value");
        }
        const tx = await blockchain_1.registryContract.setDeviceStatus(uuidToBytes16(payload.deviceId), statusEnum, payload.reasonCode);
        const receipt = await tx.wait();
        await (0, db_1.insertDeviceAuditEntry)({
            deviceId: payload.deviceId,
            event: "StatusChanged",
            metadata: { txHash: receipt?.hash, status: payload.status }
        });
        res.json({ txHash: receipt?.hash });
    }
    catch (error) {
        next(error);
    }
});
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err, _req, res, _next) => {
    if (err.status) {
        res.status(err.status).json({ error: err.message });
    }
    else {
        logger_1.logger.error({ err }, "Unhandled error");
        res.status(500).json({ error: "Internal Server Error" });
    }
});
app.listen(config_1.appConfig.port, () => {
    logger_1.logger.info(`Registration service running on port ${config_1.appConfig.port}`);
});
