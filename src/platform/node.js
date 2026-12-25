// Storage when running on Node: a SQLite file plus a folder of cached book texts.
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
// The database and cached book texts can live elsewhere (e.g. a persistent disk) via DATA_DIR
const STORE_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : DATA_DIR;
const TEXT_DIR = path.join(STORE_DIR, 'texts');
fs.mkdirSync(TEXT_DIR, { recursive: true });

const db = new DatabaseSync(path.join(STORE_DIR, 'bookstore.db'));
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

// Run fn inside a transaction; rolls back on error.
function transaction(fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

const textFile = (gid) => path.join(TEXT_DIR, `${gid}.txt`);

module.exports = {
  db,
  transaction,
  compressTexts: true,
  generateAdminPassword: true, // printed once in the terminal
  getCatalogVersion: () => db.prepare('PRAGMA user_version').get().user_version,
  setCatalogVersion: (v) => db.exec(`PRAGMA user_version = ${Number(v)}`),
  loadCatalog: () => JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'books.json'), 'utf8')),
  readCachedText: async (gid) => (fs.existsSync(textFile(gid)) ? fs.promises.readFile(textFile(gid), 'utf8') : null),
  writeCachedText: (gid, text) => fs.promises.writeFile(textFile(gid), text, 'utf8'),
};
