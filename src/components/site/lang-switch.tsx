"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Lang } from "@/data/projetos";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LangSwitch({ className }: { className?: string }) {
  const { lang, setLang } = useI18n();
  return (
    <ToggleGroup
      type="single"
      value={lang}
      onValueChange={(v) => v && setLang(v as Lang)}
      className={cn("lang", className)}
      aria-label="Idioma / Language"
    >
      <ToggleGroupItem value="pt" aria-label="Português">PT</ToggleGroupItem>
      <span aria-hidden>/</span>
      <ToggleGroupItem value="en" aria-label="English">EN</ToggleGroupItem>
    </ToggleGroup>
  );
}
