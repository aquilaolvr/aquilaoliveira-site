"use client";

import * as React from "react";
import { WarpCarousel } from "@/components/ui/warp-carousel";

/** Warp Carousel filling the preview (estilos inline: o projeto não usa Tailwind). */
export default function WarpCarouselDemo() {
  return (
    <main style={{ position: "relative", height: "100vh", minHeight: 340, width: "100%", overflow: "hidden", backgroundColor: "#efefef" }}>
      <WarpCarousel style={{ width: "100%", height: "100%" }} />
    </main>
  );
}
