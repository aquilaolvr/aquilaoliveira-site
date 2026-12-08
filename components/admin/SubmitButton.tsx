"use client";
import { useFormStatus } from "react-dom";

export default function SubmitButton({ children, className = "btn", name, value, disabled, pendingText, formAction, title }: {
  children: React.ReactNode; className?: string; name?: string; value?: string; disabled?: boolean; pendingText?: string; title?: string;
  formAction?: (f: FormData) => void | Promise<void>;
}) {
  const { pending } = useFormStatus();
  return (
    <button title={title} className={className} name={name} value={value} disabled={disabled || pending} formAction={formAction}>
      {pending ? <><span className="op-spin sm" /> {pendingText ?? "Enviando…"}</> : children}
    </button>
  );
}
