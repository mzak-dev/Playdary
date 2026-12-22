import { useEffect, useRef, useState } from "react";

const TOP_OFFSET = 140;
const MANUAL_SCROLL = ["wheel", "touchmove", "keydown"] as const;

export function useActiveSection(labels: string[]) {
  const [active, setActive] = useState(0);
  const pinned = useRef<number | null>(null);
  const key = labels.join("|");

  useEffect(() => {
    let frame = 0;
    pinned.current = null;

    const update = () => {
      frame = 0;
      if (pinned.current !== null) return;
      const headings = [...document.querySelectorAll("h2")];
      const tops = labels.map((label) => headings.find((heading) => heading.textContent?.startsWith(label))?.getBoundingClientRect().top ?? Infinity);
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const passed = tops.reduce((last, top, index) => (top <= TOP_OFFSET ? index : last), 0);
      setActive(atBottom ? labels.length - 1 : passed);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const unpin = () => {
      pinned.current = null;
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    MANUAL_SCROLL.forEach((event) => window.addEventListener(event, unpin, { passive: true }));
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      MANUAL_SCROLL.forEach((event) => window.removeEventListener(event, unpin));
    };
  }, [key]);

  const pin = (index: number) => {
    pinned.current = index;
    setActive(index);
  };

  return [active, pin] as const;
}
