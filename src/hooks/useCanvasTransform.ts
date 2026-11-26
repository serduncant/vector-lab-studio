import { useEffect, useRef, type RefObject } from "react";
import { useVectorStore } from "@/store/vectorStore";

export const MIN_ZOOM = 0.1, MAX_ZOOM = 32;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function zoomAt(px: number, py: number, next: number) {
  const { transform: t, set } = useVectorStore.getState();
  const z = clamp(next, MIN_ZOOM, MAX_ZOOM);
  const k = z / t.zoom;
  set({ transform: { zoom: z, x: px - (px - t.x) * k, y: py - (py - t.y) * k } });
}

/** Wheel zoom (cursor-anchored) + drag pan on a viewport element. */
export function useCanvasTransform(ref: RefObject<HTMLDivElement | null>) {
  const drag = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      const z = useVectorStore.getState().transform.zoom;
      zoomAt(e.clientX - r.left, e.clientY - r.top, z * Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0015)));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [ref]);

  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0 && e.button !== 1) return;
      const t = useVectorStore.getState().transform;
      drag.current = { x: e.clientX, y: e.clientY, tx: t.x, ty: t.y };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const t = useVectorStore.getState().transform;
      useVectorStore.getState().set({ transform: { ...t, x: d.tx + e.clientX - d.x, y: d.ty + e.clientY - d.y } });
    },
    onPointerUp: () => { drag.current = null; },
  };
}
