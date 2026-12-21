'use strict';
const { q } = require('../config/db');
async function audit(userId, action, entity, entityId, detail) {
  try {
    await q('INSERT INTO audit_logs (user_id, action, entity, entity_id, detail) VALUES (?,?,?,?,?)',
      [userId || null, action, entity, entityId == null ? null : String(entityId), detail ? JSON.stringify(detail) : null]);
  } catch (e) { /* log tidak boleh menggagalkan proses utama */ }
}
module.exports = { audit };
