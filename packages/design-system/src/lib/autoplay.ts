import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";

let playing = true;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const setPlaying = (next: boolean) => {
  playing = next;
  listeners.forEach((listener) => listener());
};

export const useAutoplay = () => [useSyncExternalStore(subscribe, () => playing), setPlaying] as const;

export function useOnScreen(ref: RefObject<Element | null>) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? true));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return visible;
}
