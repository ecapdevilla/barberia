"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { contrastTextColor } from "@/lib/utils";

type Props = {
  background: string;
  children: ReactNode;
  className?: string;
};

/**
 * Avatar con color dinámico. Aplica el fondo y el color de texto por CSSOM
 * (propiedades de estilo vía JS, permitidas por CSP sin style-src-attr unsafe-inline).
 */
export function ColorAvatar({ background, children, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.background = background;
    el.style.color = contrastTextColor(background);
  }, [background]);
  return (
    <div ref={ref} className={"avatar" + (className ? " " + className : "")}>
      {children}
    </div>
  );
}
