"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pool = void 0;
exports.insertDeviceAuditEntry = insertDeviceAuditEntry;
const pg_1 = require("pg");
const config_1 = require("./config");
exports.pool = new pg_1.Pool({ connectionString: config_1.appConfig.dbConnectionString });
async function insertDeviceAuditEntry(entry) {
    const query = `
    INSERT INTO device_audit_log (device_id, event_type, payload)
    VALUES ($1, $2, $3::jsonb)
  `;
    await exports.pool.query(query, [entry.deviceId, entry.event, JSON.stringify(entry.metadata)]);
}
