"use client";

import * as React from "react";

import { useInView } from "@/lib/use-in-view";
import { cn } from "@/lib/utils";

/** Sobe e aparece quando entra na tela (classe .rv -> .in). */
export function Reveal({
  as = "div",
  className,
  delay,
  style,
  ...props
}: React.AllHTMLAttributes<HTMLElement> & { as?: React.ElementType; delay?: number }) {
  const [ref, inView] = useInView<HTMLElement>();
  const Comp = as;
  return (
    <Comp
      ref={ref}
      className={cn("rv", inView && "in", className)}
      style={delay ? { transitionDelay: `${delay}s`, ...style } : style}
      {...props}
    />
  );
}
