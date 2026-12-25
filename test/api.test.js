// End-to-end API check. Start the site first, with a throwaway database and ADMIN_PASSWORD set, then:
//   BASE_URL=http://localhost:3000 ADMIN_EMAIL=... ADMIN_PASSWORD=... npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { totpAt } = require('../src/security');

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const run = crypto.randomBytes(4).toString('hex');
const password = `Reader-${crypto.randomBytes(8).toString('hex')}1a`;

function client() {
  let cookie = '';
  return async (method, path, body, headers = {}) => {
    const res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'fetch', cookie, ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const text = await res.text();
    let data = text;
    try { data = JSON.parse(text); } catch { /* plain text */ }
    return { status: res.status, data, headers: res.headers };
  };
}
const ok = (r, status = 200) => { assert.equal(r.status, status, JSON.stringify(r.data).slice(0, 300)); return r.data; };

test('store', async (t) => {
  const user = client();
  const admin = client();
  const email = `reader-${run}@example.com`;

  await t.test('pages, headers and catalogue', async () => {
    const page = await user('GET', '/');
    assert.match(page.data, /<title>/);
    assert.match(page.headers.get('content-security-policy'), /script-src 'self'/);
    assert.equal(ok(await user('GET', '/health')).database, 'ok');
    assert.ok(ok(await user('GET', '/api/books?limit=5')).total >= 624);
    assert.ok(ok(await user('GET', '/api/books?q=PRIDE%20austen')).total >= 1);
    assert.equal(ok(await user('GET', `/api/books?q=${encodeURIComponent('क'.repeat(60))}`)).total, 0);
    assert.equal(ok(await user('GET', '/api/books?ids=1,2,3')).total, 3);
    const many = Array.from({ length: 100 }, (_, i) => i + 1).join(',');
    assert.equal(ok(await user('GET', `/api/books?limit=100&ids=${many}`)).items.length, 100);
    ok(await user('GET', '/api/books/1')); ok(await user('GET', '/api/genres')); ok(await user('GET', '/api/facets')); ok(await user('GET', '/api/stats'));
    ok(await user('GET', '/api/nope'), 404);
  });

  await t.test('requests from other sites are refused', async () => {
    ok(await user('POST', '/api/newsletter', { email }, { 'X-Requested-With': '' }), 403);
    ok(await user('POST', '/api/newsletter', { email }, { Origin: 'https://evil.example' }), 403);
    ok(await user('POST', '/api/newsletter', { email }, { Origin: BASE }), 201);
  });

  let book;
  await t.test('account, cart and orders', async () => {
    ok(await user('GET', '/api/cart'), 401);
    ok(await user('POST', '/api/auth/register', { name: 'Test Reader', email: process.env.ADMIN_EMAIL, password }), 403);
    ok(await user('POST', '/api/auth/register', { name: 'Test Reader', email, password }), 201);
    ok(await user('POST', '/api/auth/register', { name: 'Test Reader', email, password }), 409);
    book = ok(await user('GET', '/api/books?instock=1&min=300&limit=1')).items[0];
    ok(await user('POST', '/api/cart', { book_id: book.id, qty: 2 }));
    ok(await user('POST', '/api/cart/merge', { items: [{ book_id: book.id, qty: 1 }] }));
    const ship = { name: 'Test Reader', phone: '9876543210', address: '1 Test Road', city: 'Delhi', state: 'Delhi', pincode: '110001', payment_method: 'cod' };
    // A failure inside the transaction must leave the cart and stock alone
    ok(await user('POST', '/api/orders', { ...ship, coupon: 'NOPE' }), 400);
    assert.equal(ok(await user('GET', '/api/cart')).count, 2);
    const order = ok(await user('POST', '/api/orders', { ...ship, coupon: 'WELCOME10' }), 201);
    assert.equal(order.items[0].qty, 2);
    assert.ok(order.discount > 0);
    assert.equal(ok(await user('GET', `/api/books/${book.id}`)).book.stock, book.stock - 2);
    assert.equal(ok(await user('GET', '/api/orders')).length, 1);
    ok(await user('POST', `/api/orders/${order.id}/cancel`));
    assert.equal(ok(await user('GET', `/api/books/${book.id}`)).book.stock, book.stock);
    ok(await user('POST', '/api/wishlist', { book_id: book.id }), 201);
    assert.equal(ok(await user('GET', '/api/wishlist')).length, 1);
    ok(await user('POST', `/api/books/${book.id}/reviews`, { rating: 5, comment: 'Good' }), 201);
    ok(await user('PUT', `/api/progress/${book.id}`, { page: 3, total_pages: 9 }));
    ok(await user('POST', '/api/bookmarks', { book_id: book.id, page: 3, note: 'here' }), 201);
    ok(await user('GET', '/api/auth/security'));
    assert.equal(ok(await user('GET', '/api/auth/export')).bookmarks.length, 1);
  });

  await t.test('two-factor sign-in', async () => {
    const { secret, qr } = ok(await user('POST', '/api/auth/2fa/setup', { password }));
    assert.match(qr, /<svg/);
    const codes = ok(await user('POST', '/api/auth/2fa/enable', { code: totpAt(secret, Math.floor(Date.now() / 30000)) })).backup_codes;
    const other = client();
    const step = ok(await other('POST', '/api/auth/login', { email, password }));
    assert.equal(step.mfa_required, true);
    ok(await other('POST', '/api/auth/login/2fa', { mfa_token: step.mfa_token, code: '000' }), 401);
    ok(await other('POST', '/api/auth/login/2fa', { mfa_token: step.mfa_token, code: codes[0] }));
    ok(await other('POST', '/api/auth/login/2fa', { mfa_token: step.mfa_token, code: codes[1] }), 401);
    assert.equal(ok(await other('GET', '/api/auth/me')).user.email, email);
  });

  await t.test('publishing a long manuscript, and the admin screens', async () => {
    const content = 'नमस्ते दुनिया 📚 '.repeat(90000).trim();
    ok(await user('GET', '/api/admin/stats'), 403);
    const draft = { title: `Long ${run}`, genre: 'Fiction', language: 'Hindi', description: 'A long manuscript used to test publishing.', content, rights: true };
    const s = ok(await user('POST', '/api/submissions', draft), 201);
    assert.equal(ok(await user('GET', `/api/submissions/${s.id}`)).content, content);
    ok(await user('PUT', `/api/submissions/${s.id}`, draft));
    ok(await admin('POST', '/api/auth/login', { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }));
    for (const p of ['stats', 'orders', 'users', 'security', 'messages', 'submissions']) ok(await admin('GET', `/api/admin/${p}`));
    const { book_id: id } = ok(await admin('POST', `/api/admin/submissions/${s.id}/approve`, { note: '' }));
    assert.equal(ok(await user('GET', `/api/books/${id}/text`)), content);
    ok(await admin('DELETE', `/api/admin/books/${id}`));
    ok(await user('GET', `/api/books/${id}/text`), 404);
  });

  await t.test('free classics open in the reader', async () => {
    const classic = ok(await user('GET', '/api/books?q=Pride%20and%20Prejudice&free=1')).items[0];
    const text = ok(await user('GET', `/api/books/${classic.id}/text`));
    assert.ok(text.includes('universally acknowledged'), 'the book text is readable');
    const pooh = ok(await user('GET', '/api/books?q=Winnie-the-Pooh&free=1')).items[0];
    assert.doesNotMatch(ok(await user('GET', `/api/books/${pooh.id}/text`)).slice(0, 2000), /Project Gutenberg License/);
  });

  await t.test('picture books have all their pages', async () => {
    const { items } = ok(await user('GET', '/api/books?pictures=1&limit=100'));
    assert.ok(items.length >= 18);
    for (const b of items) {
      const pages = ok(await user('GET', `/pictures/${b.gutenberg_id}/book.json`));
      assert.equal(pages.length, b.pictures, b.title);
      const last = pages.flatMap((p) => p.img).at(-1)[0];
      const img = await fetch(`${BASE}/pictures/${b.gutenberg_id}/${last}.webp`);
      assert.equal(img.headers.get('content-type'), 'image/webp', b.title);
    }
  });

  await t.test('wrong passwords lock the account, and accounts can be deleted', async () => {
    const guest = client();
    for (let i = 0; i < 4; i++) ok(await guest('POST', '/api/auth/login', { email, password: 'wrong' }), 401);
    ok(await guest('POST', '/api/auth/login', { email, password: 'wrong' }), 423);
    ok(await user('DELETE', '/api/auth/account', { password, confirm: 'DELETE' }));
    assert.equal(ok(await user('GET', '/api/auth/me')).user, null);
  });
});
