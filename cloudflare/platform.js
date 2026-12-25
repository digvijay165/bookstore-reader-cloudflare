// Storage when running on Cloudflare: SQLite inside a Durable Object, and Workers KV for cached book texts.
// Offers the same small interface as src/platform/node.js, including the parts of node:sqlite the app uses.
const catalog = require('../data/books.json');

// Set by the Durable Object each time it starts (see worker.js)
let state = null;
let env = null;
const sql = () => state.storage.sql;

const db = {
  exec: (text) => { sql().exec(text); },
  prepare: (text) => ({
    get: (...params) => sql().exec(text, ...params).toArray()[0],
    all: (...params) => sql().exec(text, ...params).toArray(),
    run: (...params) => {
      sql().exec(text, ...params).toArray();
      return sql().exec('SELECT last_insert_rowid() AS lastInsertRowid, changes() AS changes').one();
    },
  }),
};

module.exports = {
  connect: (ctx, bindings) => { state = ctx; env = bindings; },
  db,
  transaction: (fn) => state.storage.transactionSync(fn),
  compressTexts: false, // Cloudflare compresses responses itself
  generateAdminPassword: false, // the admin is created once the ADMIN_PASSWORD secret is set
  getCatalogVersion: () => state.storage.kv.get('catalog_version') || 0,
  setCatalogVersion: (v) => state.storage.kv.put('catalog_version', v),
  loadCatalog: () => catalog,
  readCachedText: (gid) => env.BOOK_TEXTS.get(`gutenberg:${gid}`),
  writeCachedText: (gid, text) => env.BOOK_TEXTS.put(`gutenberg:${gid}`, text),
};
