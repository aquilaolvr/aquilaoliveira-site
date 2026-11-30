"use client";

import * as React from "react";

import { useI18n } from "@/lib/i18n";
import { prefersReducedMotion, useInView, useVisible } from "@/lib/use-in-view";
import { cn } from "@/lib/utils";

export const img = (n: string) => `/images/${n}.jpg`;

/**
 * Foto com cortina de revelação, grão e deslize lento.
 * Com várias fotos vira galeria (crossfade a cada ~5 s, só quando visível).
 * Sem foto, mostra um degradê em movimento.
 */
export function Media({
  imgs,
  bp = "center",
  dir = "l",
  className,
}: {
  imgs: string[];
  bp?: string;
  dir?: "l" | "r";
  className?: string;
}) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const visible = useVisible(ref, 0);
  const [idx, setIdx] = React.useState(0);
  const many = imgs.length > 1;

  React.useEffect(() => {
    if (!many || !inView || !visible || prefersReducedMotion()) return;
    const id = setInterval(() => setIdx((i) => (i + 1) % imgs.length), 5400);
    return () => clearInterval(id);
  }, [many, inView, visible, imgs.length]);

  return (
    <div
      ref={ref}
      className={cn("ph clip", imgs.length > 0 && "im", `kb-${dir}`, inView && "in", className)}
      style={{ "--bp": bp } as React.CSSProperties}
    >
      {imgs.length ? (
        imgs.map((n, i) => (
          <i
            key={n}
            className={cn("sl", i === idx && "on", n.startsWith("projetos/") && "art")}
            // as fotos seguintes da galeria só carregam depois que o bloco aparece
            style={i === 0 || inView ? { backgroundImage: `url(${img(n)})` } : undefined}
          />
        ))
      ) : (
        <i className="drift" />
      )}
    </div>
  );
}

/** Loop curto sem som: toca só enquanto aparece na tela. */
export function VideoThumb({ clip, poster, label = true }: { clip: string; poster: string; label?: boolean }) {
  const { t } = useI18n();
  const [ref, inView] = useInView<HTMLDivElement>();
  const vref = React.useRef<HTMLVideoElement>(null);
  const visible = useVisible(vref, 0.25);

  React.useEffect(() => {
    const v = vref.current;
    if (!v) return;
    if (visible) {
      v.preload = "auto";
      v.play().catch(() => {});
    } else v.pause();
  }, [visible]);

  return (
    <div ref={ref} className={cn("ph clip vthumb", inView && "in")}>
      <video ref={vref} src={`/video/${clip}.mp4`} poster={img(poster)} muted loop playsInline preload="none" />
      {label && <span className="live cap">● {t("video")}</span>}
    </div>
  );
}
