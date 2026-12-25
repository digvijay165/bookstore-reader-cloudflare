// Cloudflare entry point. Pages, styles and scripts are served as static assets; /api requests go to one
// Durable Object that runs the Express app next to its own SQLite database.
import { DurableObject } from 'cloudflare:workers';
import { handleAsNodeRequest } from 'cloudflare:node';
import platform from '#platform';

const PORT = 3000;
let listening = false;

export class Bookstore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    platform.connect(ctx, env);
    if (!listening) {
      require('../src/app').listen(PORT);
      listening = true;
    }
  }

  fetch(request) {
    return handleAsNodeRequest(PORT, request);
  }
}

export default {
  fetch(request, env) {
    // Tell Express the real visitor address, replacing anything the visitor sent themselves
    const headers = new Headers(request.headers);
    headers.set('X-Forwarded-For', request.headers.get('CF-Connecting-IP') || '127.0.0.1');
    headers.set('X-Forwarded-Proto', new URL(request.url).protocol.slice(0, -1));
    return env.BOOKSTORE.getByName('main').fetch(new Request(request, { headers }));
  },
};
