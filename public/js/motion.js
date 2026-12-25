/* Motion helpers built on the Web Animations and View Transitions APIs (no library needed).
   Every helper finishes instantly when the visitor asks for reduced motion or the browser lacks the API. */
'use strict';

const Motion = {
  OUT: 'cubic-bezier(.2, .8, .2, 1)',
  IN: 'cubic-bezier(.5, 0, .9, .4)',

  get off() { return matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden || !Element.prototype.animate; },

  // Runs keyframes on an element. Resolves when done, even if the animation is cancelled.
  play(el, frames, options) {
    if (this.off || !el) return Promise.resolve();
    return el.animate(frames, { duration: 240, easing: this.OUT, ...options }).finished.catch(() => {});
  },

  // Swaps the page with a cross-fade. `from` is a cover on the old page and `to()` finds the same cover on the
  // new page; when both exist it travels from one place to the other.
  async swap(apply, { from, to } = {}) {
    if (this.off || !document.startViewTransition) { apply(); return; }
    if (from) from.style.viewTransitionName = 'book-cover';
    let target = null;
    const vt = document.startViewTransition(() => {
      apply();
      if (from) from.style.viewTransitionName = '';
      target = from && to ? to() : null;
      if (target) target.style.viewTransitionName = 'book-cover';
    });
    vt.ready.catch(() => {});
    vt.finished.catch(() => {}).then(() => { if (target) target.style.viewTransitionName = ''; });
    await vt.updateCallbackDone;
  },

  // Spreads the new colour theme outwards from the button that was pressed.
  theme(button, apply) {
    if (this.off || !document.startViewTransition) { apply(); return; }
    const r = button.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const root = document.documentElement;
    root.classList.add('vt-theme');
    const vt = document.startViewTransition(apply);
    vt.ready.then(() => root.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 520, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' },
    )).catch(() => {});
    vt.finished.catch(() => {}).then(() => root.classList.remove('vt-theme'));
  },

  // Sends a copy of the cover to the cart icon, then nudges the count.
  async toCart(cover) {
    const cart = ['#cartCount', '#tabCartCount'].map((s) => document.querySelector(s)).find((el) => el && el.offsetParent);
    if (this.off || !cover || !cart) return;
    const a = cover.getBoundingClientRect();
    const b = cart.getBoundingClientRect();
    if (a.bottom < 0 || a.top > innerHeight || !a.width) return;
    const ghost = cover.cloneNode(true);
    ghost.setAttribute('aria-hidden', 'true');
    Object.assign(ghost.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: 0, zIndex: 350, pointerEvents: 'none', transformOrigin: 'center', transition: 'none' });
    document.body.appendChild(ghost);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    await this.play(ghost, [
      { transform: 'none', opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 50}px) scale(.5) rotate(-8deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(.06) rotate(4deg)`, opacity: 0.4 },
    ], { duration: 560, easing: 'cubic-bezier(.45, .05, .55, .95)' });
    ghost.remove();
    this.play(cart, [{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 300 });
  },

  // Folds a row away before it is removed from the list.
  async collapse(el) {
    if (this.off || !el) return;
    el.style.overflow = 'hidden';
    await this.play(el, [
      { height: `${el.offsetHeight}px`, opacity: 1 },
      { height: '0px', opacity: 0, paddingTop: 0, paddingBottom: 0 },
    ], { duration: 220, easing: this.IN, fill: 'forwards' });
  },
};
