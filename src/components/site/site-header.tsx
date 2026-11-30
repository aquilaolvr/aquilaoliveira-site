"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { LangSwitch } from "./lang-switch";
import { NAV } from "./nav-links";
import { TransitionLink } from "./page-transition";

export function SiteHeader() {
  const { t } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  return (
    <header className="site-header">
      <TransitionLink href="/" className="brand">
        Áquila Oliveira
      </TransitionLink>

      <nav className="nav-desk" aria-label="Principal">
        {NAV.map((n) => (
          <TransitionLink
            key={n.href}
            href={n.href}
            className={cn(n.match && pathname.startsWith(n.match) && "act")}
          >
            {t(n.key)}
          </TransitionLink>
        ))}
        <LangSwitch />
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="caption" size="none" className="menu-btn min-[900px]:hidden">
            {t("menu")}
          </Button>
        </SheetTrigger>
        <SheetContent side="full" overlay={false} className="menu-sheet" aria-describedby={undefined}>
          <div className="top">
            <SheetTitle asChild>
              <span className="brand">Áquila Oliveira</span>
            </SheetTitle>
            <SheetClose className="cap">{t("close")}</SheetClose>
          </div>
          <ul>
            {NAV.map((n) => (
              <li key={n.href}>
                <TransitionLink href={n.href} onClick={() => setOpen(false)}>
                  {t(n.key)}
                </TransitionLink>
              </li>
            ))}
          </ul>
          <div className="bottom">
            <span className="cap mute">Salvador — Bahia</span>
            <LangSwitch className="cap" />
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
