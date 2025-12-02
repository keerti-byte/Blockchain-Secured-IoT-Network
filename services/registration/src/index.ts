import express, { Request, Response, NextFunction } from "express";
import createHttpError from "http-errors";
import { httpLogger, logger } from "./logger";
import { registryContract } from "./blockchain";
import {
  registerDeviceSchema,
  rotateCredentialsSchema,
  statusUpdateSchema
} from "./schemas";
import { insertDeviceAuditEntry } from "./db";
import { appConfig } from "./config";

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(httpLogger);

function uuidToBytes16(uuid: string): string {
  const hex = uuid.replace(/-/g, "");
  if (hex.length !== 32) {
    throw createHttpError(400, "deviceId must be a valid UUID v4");
  }
  return `0x${hex}`;
}

const statusToEnum: Record<string, number> = {
  Active: 1,
  Suspended: 2,
  Revoked: 3
};

app.post("/devices/register", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = registerDeviceSchema.parse(req.body);
    const tx = await registryContract.registerDevice(
      uuidToBytes16(payload.deviceId),
      payload.owner,
      payload.manufacturerId,
      payload.firmwareHash,
      payload.credentialsHash
    );
    const receipt = await tx.wait();
    await insertDeviceAuditEntry({
      deviceId: payload.deviceId,
      event: "DeviceRegistered",
      metadata: { txHash: receipt?.hash }
    });
    res.status(201).json({ txHash: receipt?.hash });
  } catch (error) {
    next(error);
  }
});

app.post("/devices/rotate-credentials", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = rotateCredentialsSchema.parse(req.body);
    const tx = await registryContract.rotateCredentials(
      uuidToBytes16(payload.deviceId),
      payload.credentialsHash
    );
    const receipt = await tx.wait();
    await insertDeviceAuditEntry({
      deviceId: payload.deviceId,
      event: "CredentialsRotated",
      metadata: { txHash: receipt?.hash }
    });
    res.json({ txHash: receipt?.hash });
  } catch (error) {
    next(error);
  }
});

app.post("/devices/status", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = statusUpdateSchema.parse(req.body);
    const statusEnum = statusToEnum[payload.status];
    if (!statusEnum) {
      throw createHttpError(400, "Unknown status value");
    }
    const tx = await registryContract.setDeviceStatus(
      uuidToBytes16(payload.deviceId),
      statusEnum,
      payload.reasonCode
    );
    const receipt = await tx.wait();
    await insertDeviceAuditEntry({
      deviceId: payload.deviceId,
      event: "StatusChanged",
      metadata: { txHash: receipt?.hash, status: payload.status }
    });
    res.json({ txHash: receipt?.hash });
  } catch (error) {
    next(error);
  }
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err.status) {
    res.status(err.status).json({ error: err.message });
  } else {
    logger.error({ err }, "Unhandled error");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.listen(appConfig.port, () => {
  logger.info(`Registration service running on port ${appConfig.port}`);
});
