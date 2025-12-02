import { Pool } from "pg";
import { appConfig } from "./config";

export const pool = new Pool({ connectionString: appConfig.dbConnectionString });

export async function insertDeviceAuditEntry(entry: {
  deviceId: string;
  event: string;
  metadata: Record<string, unknown>;
}): Promise<void> {
  const query = `
    INSERT INTO device_audit_log (device_id, event_type, payload)
    VALUES ($1, $2, $3::jsonb)
  `;
  await pool.query(query, [entry.deviceId, entry.event, JSON.stringify(entry.metadata)]);
}
