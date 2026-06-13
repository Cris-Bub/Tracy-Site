import { useCallback, useRef } from 'react';

interface DragOptions {
  onDragEnd?: (x: number, y: number) => void;
  onClick?: () => void;
  onDoubleClick?: () => void;
  getContainer?: () => HTMLElement | null;
  minY?: number;
}

export function useDraggable(
  elmRef: React.RefObject<HTMLElement | null>,
  options: DragOptions = {}
) {
  const lastClick = useRef(0);
  const optsRef = useRef(options);
  optsRef.current = options;

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest?.('.light, .no-drag')) return;

    const elm = elmRef.current;
    if (!elm) return;

    const container = optsRef.current.getContainer?.() || (elm.offsetParent as HTMLElement) || document.body;
    const elmRect = elm.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();

    // Convert to left/top if right/bottom is used
    const currentLeft = elmRect.left - containerRect.left;
    const currentTop  = elmRect.top  - containerRect.top;
    elm.style.left   = currentLeft + 'px';
    elm.style.top    = currentTop  + 'px';
    elm.style.right  = 'auto';
    elm.style.bottom = 'auto';

    const ox = e.clientX - elmRect.left;
    const oy = e.clientY - elmRect.top;
    const minY = optsRef.current.minY ?? 24;
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      const nx = ev.clientX - containerRect.left - ox;
      const ny = ev.clientY - containerRect.top  - oy;
      if (Math.abs(nx - currentLeft) > 3 || Math.abs(ny - currentTop) > 3) moved = true;
      elm.style.left = Math.max(-30, nx) + 'px';
      elm.style.top  = Math.max(minY, ny) + 'px';
    };

    const onUp = () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      const finalX = parseFloat(elm.style.left);
      const finalY = parseFloat(elm.style.top);
      optsRef.current.onDragEnd?.(finalX, finalY);
      if (!moved) {
        optsRef.current.onClick?.();
        const now = Date.now();
        if (now - lastClick.current < 380) optsRef.current.onDoubleClick?.();
        lastClick.current = now;
      }
    };

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  }, [elmRef]);

  return onPointerDown;
}
