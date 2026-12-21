'use strict';
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const bad = msg => new HttpError(400, msg);
const forbidden = msg => new HttpError(403, msg || 'Anda tidak punya akses ke data ini.');
const notFound = msg => new HttpError(404, msg || 'Data tidak ditemukan.');
module.exports = { HttpError, wrap, bad, forbidden, notFound };
