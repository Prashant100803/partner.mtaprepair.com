import { useEffect, useRef } from 'react';

// Stack of open dialogs using this hook, so Escape only closes the top-most one.
const openStack: symbol[] = [];

// The element that last had focus OUTSIDE any dialog (the button that opened a dialog). Tracked globally
// because a field inside the dialog may focus itself (autoFocus) before the dialog's effect runs.
let lastOutsideFocus: HTMLElement | null = null;
if (typeof document !== 'undefined') {
  document.addEventListener('focusin', (e) => {
    const t = e.target as HTMLElement;
    if (t && !t.closest('[role="dialog"]')) lastOutsideFocus = t;
  }, true);
  // Clicking a non-focusable opener still counts (e.g. a card), so remember pointer targets too
  document.addEventListener('pointerdown', (e) => {
    const t = (e.target as HTMLElement)?.closest<HTMLElement>('button, a, [role="button"], [tabindex]');
    if (t && !t.closest('[role="dialog"]')) lastOutsideFocus = t;
  }, true);
}

/**
 * Keyboard & screen-reader behaviour for a custom modal:
 *  - Escape closes it (only the top-most open dialog)
 *  - focus moves into the dialog when it opens and returns to the opener when it closes
 * Attach the returned ref to the dialog element (with role="dialog" aria-modal="true").
 */
export function useDialogA11y<T extends HTMLElement = HTMLDivElement>(open: boolean, onClose: () => void) {
  const ref = useRef<T>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const id = Symbol('dialog');
    openStack.push(id);
    const active = document.activeElement as HTMLElement | null;
    // The element focused when this dialog opened - unless focus already moved INTO this dialog (autoFocus)
    const opener = active && active !== document.body && !ref.current?.contains(active) ? active : lastOutsideFocus;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && openStack[openStack.length - 1] === id) {
        e.stopPropagation();
        closeRef.current();
      }
    };
    window.addEventListener('keydown', onKey, true); // capture: runs before dialogs underneath

    const raf = requestAnimationFrame(() => {
      const el = ref.current;
      if (!el || el.contains(document.activeElement)) return;
      const first = el.querySelector<HTMLElement>('input:not([type="hidden"]):not([tabindex="-1"]), select, textarea, button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])');
      (first || el).focus({ preventScroll: true });
    });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true);
      const i = openStack.indexOf(id);
      if (i >= 0) openStack.splice(i, 1);
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, [open]);

  return ref;
}
