// The soft light that follows the mouse over glass (same script as the DSA guide).
// It sets --mx / --my on the glass element under the pointer and adds the "lit" class.
// Call startGlassLight() once in main.jsx.

const GLASS = '.topbar, .btn, .card';

export function startGlassLight() {
  let lit = null;
  let pending = null;

  function paint() {
    const job = pending;
    pending = null;
    if (!job) return;
    const rect = job.el.getBoundingClientRect();
    job.el.style.setProperty('--mx', `${job.x - rect.left}px`);
    job.el.style.setProperty('--my', `${job.y - rect.top}px`);
  }

  function light(el) {
    if (lit === el) return;
    lit?.classList.remove('lit');
    lit = el;
    lit?.classList.add('lit');
  }

  document.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return; // no light on touch
      const el = event.target.closest?.(GLASS) ?? null;
      light(el);
      if (!el) return;
      if (!pending) requestAnimationFrame(paint);
      pending = { el, x: event.clientX, y: event.clientY };
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', () => light(null));
}
