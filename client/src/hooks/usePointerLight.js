import { useEffect } from 'react';

/**
 * The "liquid glass" light: a soft highlight that follows the mouse over any .glass element.
 * One listener for the whole page; it writes --mx / --my on the element under the pointer.
 */
export function usePointerLight() {
  useEffect(() => {
    let lit = null;

    function handleMove(event) {
      const target = event.target instanceof Element ? event.target.closest('.glass') : null;
      if (lit && lit !== target) lit.classList.remove('lit');
      lit = target;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      target.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      target.style.setProperty('--my', `${event.clientY - rect.top}px`);
      target.classList.add('lit');
    }

    function handleLeave() {
      if (lit) lit.classList.remove('lit');
      lit = null;
    }

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('pointerleave', handleLeave);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('pointerleave', handleLeave);
    };
  }, []);
}
