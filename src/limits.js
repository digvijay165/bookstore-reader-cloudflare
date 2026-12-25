// Limits on sensitive actions, kept in the database so a restart does not reset them.
const { db } = require('./db');
const { HttpError } = require('./security');

function persistentLimiter(name, limit, windowMs, message = 'Too many attempts. Please wait a few minutes and try again.') {
  const clean = db.prepare('DELETE FROM rate_hits WHERE expires_at <= ?');
  const count = db.prepare('SELECT COUNT(*) AS n FROM rate_hits WHERE bucket = ?');
  const add = db.prepare('INSERT INTO rate_hits (bucket, expires_at) VALUES (?, ?)');
  return (key) => {
    const now = Date.now();
    const bucket = `${name}:${key}`;
    clean.run(now);
    if (count.get(bucket).n >= limit) throw new HttpError(429, message);
    add.run(bucket, now + windowMs);
  };
}

module.exports = { persistentLimiter };
