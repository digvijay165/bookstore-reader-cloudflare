// Long manuscripts. Cloudflare limits a database row to 2 MB, so the first part of a text stays in its own
// table and anything longer continues in text_parts.
const { db } = require('./db');

const PART = 450000; // characters; at most 1.35 MB in UTF-8

function split(text) {
  const parts = [];
  for (let i = 0; i < text.length;) {
    let end = Math.min(i + PART, text.length);
    // Keep surrogate pairs (emoji) together
    if (end < text.length && /[\uD800-\uDBFF]/.test(text[end - 1])) end--;
    parts.push(text.slice(i, end));
    i = end;
  }
  return parts.length ? parts : [''];
}

// Stores everything after the first part, which the caller saves itself. Call inside a transaction.
function saveRest(kind, refId, parts) {
  db.prepare('DELETE FROM text_parts WHERE kind = ? AND ref_id = ?').run(kind, refId);
  const insert = db.prepare('INSERT INTO text_parts (kind, ref_id, seq, content) VALUES (?, ?, ?, ?)');
  parts.slice(1).forEach((content, i) => insert.run(kind, refId, i + 1, content));
}

function join(kind, refId, first) {
  const rest = db.prepare('SELECT content FROM text_parts WHERE kind = ? AND ref_id = ? ORDER BY seq').all(kind, refId);
  return first + rest.map((r) => r.content).join('');
}

module.exports = { split, saveRest, join };
