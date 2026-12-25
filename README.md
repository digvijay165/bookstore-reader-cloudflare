<div align="center">

# Online Bookstore & Reader Zone

**Buy books, read 333 of them free, and publish your own.**

[**Open the live site**](https://bookstore-reader.resumeiq.workers.dev) &nbsp;•&nbsp; [Read a comic](https://bookstore-reader.resumeiq.workers.dev/#/reader?pictures=1) &nbsp;•&nbsp; [Run it yourself](#run-it-yourself) &nbsp;•&nbsp; [Deploy to Cloudflare](#deploy-to-cloudflare)

<img src="https://img.shields.io/badge/Cloudflare-Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare Workers">
<img src="https://img.shields.io/badge/Node.js-22%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 22%2B">
<img src="https://img.shields.io/badge/Express-4-000000?style=flat-square&logo=express&logoColor=white" alt="Express 4">
<img src="https://img.shields.io/badge/SQLite-Durable_Object-003B57?style=flat-square&logo=sqlite&logoColor=white" alt="SQLite Durable_Object">
<img src="https://img.shields.io/badge/JavaScript-no_framework-F7DF1E?style=flat-square&logo=javascript&logoColor=black" alt="JavaScript no_framework">

<br>

<a href="https://bookstore-reader.resumeiq.workers.dev">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/dark-mode.webp">
    <img src="docs/screenshots/home.webp" alt="Home page: a bookshelf where tapping a spine turns the book to show its cover" width="900">
  </picture>
</a>

</div>

<br>

A full bookstore with a built-in e-reader. It has 628 titles in 31 categories, from novels and Indian literature to engineering textbooks, comics and exam guides. The front end is plain HTML, CSS and JavaScript, and the whole site runs on Cloudflare.

> [!NOTE]
> Checkout is a demonstration. No real payment is taken and nothing is shipped.

## A look around

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/comic.webp" alt="Comics and picture books"><br><b>Comics and picture books</b><br>18 classics shown page by page with their original drawings.</td>
    <td width="50%" valign="top"><img src="docs/screenshots/reader.webp" alt="A comfortable reader"><br><b>A comfortable reader</b><br>Four themes, three fonts, chapters, bookmarks and saved progress.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/library.webp" alt="Reader Zone"><br><b>Reader Zone</b><br>333 free books, sorted into shelves for comics, humour, mysteries and more.</td>
    <td width="50%" valign="top"><img src="docs/screenshots/book.webp" alt="Book pages"><br><b>Book pages</b><br>Buy a copy, or start reading straight away if it is free.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="docs/screenshots/shop.webp" alt="Shop"><br><b>Shop</b><br>Filter by type, genre, study level, language, price and stock.</td>
    <td width="50%" valign="top"><img src="docs/screenshots/publish.webp" alt="Write and publish"><br><b>Write and publish</b><br>Members submit their own books, and an editor reviews each one.</td>
  </tr>
</table>

<div align="center">
<br>
<img src="docs/screenshots/phone-home.webp" alt="Home page on a phone" width="240">&nbsp;&nbsp;&nbsp;
<img src="docs/screenshots/phone-library.webp" alt="Comics on a phone" width="240">&nbsp;&nbsp;&nbsp;
<img src="docs/screenshots/phone-comic.webp" alt="Reading a comic on a phone" width="240">
<br><br>
</div>

## What it does

| | |
|---|---|
| **Store** | Live search, filters, cart, coupons, checkout, order tracking, reviews and wishlist |
| **Reader** | Free public-domain books from [Project Gutenberg](https://www.gutenberg.org), with bookmarks, notes and progress synced to your account |
| **Study** | Textbooks for UG, PG and PhD, plus UPSC, JEE, NEET, CAT and SSC guides |
| **Publishing** | Write or upload a book, save drafts, and get feedback from an editor before it goes live |
| **Admin** | Sales dashboard, stock, orders, customers, review queue and an audit log |
| **Accounts** | Two-step sign-in, device list, sign-in history, data export and account deletion |
| **Design** | Dark mode, phone layout, keyboard support, and motion that respects reduced-motion settings |

## How it works

```mermaid
flowchart LR
    U[Browser<br/>HTML · CSS · JS SPA] -- pages --> F[Workers static assets<br/>public/]
    U -- /api --> W[Worker] --> S[Durable Object<br/>Express app]
    S --> DB[(SQLite)]
    S --> K[(Workers KV<br/>book texts)]
    S -- first open only --> G[Project Gutenberg]
```

The API is an Express app. On Cloudflare it runs inside a Durable Object, next to its own SQLite database. On your computer the same code runs on Node with a SQLite file.

## Run it yourself

You need [Node.js](https://nodejs.org) 22.13 or newer.

```bash
git clone https://github.com/digvijay165/bookstore-reader-cloudflare.git
cd bookstore-reader-cloudflare
npm install
cp .env.example .env    # then set your admin email and password
npm start
```

Open **http://127.0.0.1:3000**. The database, catalogue and admin account are created on first start.

<details>
<summary><b>Settings</b></summary>
<br>

All settings are environment variables (or lines in `.env`):

| Variable | Description | Default |
|---|---|---|
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | First admin account, created only if no admin exists | random password printed once if empty |
| `PORT` / `HOST` | Address the server listens on | `3000` / `127.0.0.1` |
| `HTTPS_ONLY` | `1` behind HTTPS: secure cookies and HSTS | off |
| `TRUST_PROXY` | `1` behind a hosting proxy (Render, Nginx) for correct visitor IPs | off |
| `DATA_DIR` | Folder for the database and cached texts (e.g. a persistent disk) | `./data` |

Store settings such as coupons, shipping and security limits live in [`src/config.js`](src/config.js).

</details>

<details>
<summary><b>Coupon codes</b></summary>
<br>

| Code | Offer |
|---|---|
| `WELCOME10` | 10% off orders over ₹299 (up to ₹200) |
| `STUDENT15` | 15% off textbooks and exam books (up to ₹500) |
| `READ50` | ₹50 off orders over ₹499 |
| `FREESHIP` | Free delivery on any order |

</details>

<details>
<summary><b>Run the tests</b></summary>
<br>

The end-to-end tests cover accounts, two-step sign-in, orders, publishing, admin and the reader. Start the site with a throwaway database, then:

```bash
BASE_URL=http://localhost:3000 ADMIN_EMAIL=... ADMIN_PASSWORD=... npm test
```

</details>

## Deploy to Cloudflare

This site runs on [Cloudflare Workers](https://workers.cloudflare.com), set up in [`wrangler.jsonc`](wrangler.jsonc):

| Cloudflare service | Used for |
|---|---|
| **Workers static assets** | Pages, styles and scripts, with security headers from `public/_headers` |
| **Durable Object with SQLite** | The Express API and its database: accounts, catalogue, carts, orders and manuscripts |
| **Workers KV** | Cached texts of the free classics |
| **Worker secrets** | `ADMIN_PASSWORD` |

To deploy your own copy, change `ADMIN_NAME` and `ADMIN_EMAIL` in `wrangler.jsonc`, then:

```bash
npx wrangler login
npm run cf:deploy
npx wrangler secret put ADMIN_PASSWORD   # creates the admin account
```

The first deploy creates the KV namespace and the database. `npm run cf:dev` runs the same setup on your computer.

Uptime monitors can poll `https://bookstore-reader.resumeiq.workers.dev/health`, which reports `"ok"` while the database answers.

The project also still runs on any Node host. A [Render Blueprint](render.yaml) is included; Render's free plan
resets the database on every restart.

## More details

<details>
<summary><b>Security</b></summary>
<br>

Security was designed in from the start:

- **Passwords:** salted **scrypt** hashing; common, weak and email-based passwords are rejected
- **Two-step verification:** authenticator-app codes (TOTP) with QR setup, replay protection and 8 single-use backup codes
- **Brute-force protection:** accounts lock for 15 minutes after 5 wrong passwords, plus per-IP and site-wide rate limits
- **Sessions:** random 256-bit tokens in `HttpOnly`, `SameSite`, `Secure` cookies with idle timeout, a device list and remote sign-out
- **Web protections:** strict **Content Security Policy**, CSRF checks (custom header + Origin), clickjacking protection, `Permissions-Policy`, COOP/CORP, HSTS
- **Data safety:** parameterised SQL everywhere, output escaping, request size limits, `no-store` on API responses
- **Transparency:** users see their sign-in history; admins get an **audit log** of every admin action
- **Privacy:** users can download all their data or permanently delete their account

Found a vulnerability? Please email **digvijaysingh5360@gmail.com** rather than opening a public issue.

</details>

<details>
<summary><b>API reference</b></summary>
<br>

All endpoints are under `/api` and exchange JSON. State-changing requests require the `X-Requested-With: fetch` header.

| Area | Endpoints |
|---|---|
| **Health** | `GET /health` (also `/api/health`): `200` with `{"status":"ok"}` while the app and database respond, `503` otherwise |
| **Catalog** | `GET /books` (search, filters, sorting, pagination) · `GET /books/:id` · `GET /genres` · `GET /facets` · `GET /stats` |
| **Auth** | `POST /auth/register` · `POST /auth/login` · `POST /auth/login/2fa` · `POST /auth/logout` · `GET /auth/me` |
| **Security centre** | `GET /auth/security` · `DELETE /auth/sessions/:id` · `POST /auth/2fa/setup` · `POST /auth/2fa/enable` · `GET /auth/export` · `DELETE /auth/account` |
| **Shopping** | `GET/POST/PUT/DELETE /cart` · `/wishlist` · `POST /coupons/apply` · `POST /orders` · `GET /orders` |
| **Reader** | `GET /books/:id/text` · `GET/PUT /progress/:id` · `GET/POST/DELETE /bookmarks` |
| **Publishing** | `POST /submissions` · `GET /submissions/mine` · `PUT /submissions/:id` |
| **Admin** | `/admin/stats` · `/admin/books` · `/admin/orders` · `/admin/users` · `/admin/submissions` · `/admin/security` |

</details>

<details>
<summary><b>Project structure</b></summary>
<br>

```
bookstore-reader-cloudflare/
├── server.js              # Entry point on Node
├── cloudflare/            # Entry point and storage on Cloudflare
├── wrangler.jsonc         # Cloudflare deployment settings
├── test/                  # End-to-end API tests
├── render.yaml            # Render deployment blueprint
├── .env.example           # Template for private settings (copy to .env)
├── data/
│   └── books.json         # Catalog used to seed the database
├── src/
│   ├── app.js             # Express app: security headers, sessions and routing
│   ├── platform/          # Storage on Node
│   ├── config.js          # Ports, security limits, shipping and coupons
│   ├── db.js              # SQLite schema, migrations and seeding
│   ├── security.js        # Password hashing and policy, TOTP, auth middleware, validation
│   ├── audit.js           # Sign-in events and admin audit log
│   └── routes/            # auth · books · shop · reader · publish · admin
└── public/
    ├── index.html         # Single-page app shell
    ├── css/style.css      # Styles, dark mode and responsive layout
    ├── js/                # app.js (the app) · motion.js · icons.js · theme.js
    └── pictures/          # Pages of the comics and picture books
```

</details>

## Credits

Free books come from [Project Gutenberg](https://www.gutenberg.org). Icons are from [Lucide](https://lucide.dev), and fonts are from [Google Fonts](https://fonts.google.com).

Made by **Digvijay Singh**: [GitHub](https://github.com/digvijay165), [email](mailto:digvijaysingh5360@gmail.com)
