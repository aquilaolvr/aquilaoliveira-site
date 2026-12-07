"use client";
import { useFormStatus } from "react-dom";

export default function SubmitButton({ children, className = "btn", name, value, disabled, pendingText, formAction }: {
  children: React.ReactNode; className?: string; name?: string; value?: string; disabled?: boolean; pendingText?: string;
  formAction?: (f: FormData) => void | Promise<void>;
}) {
  const { pending } = useFormStatus();
  return (
    <button className={className} name={name} value={value} disabled={disabled || pending} formAction={formAction}>
      {pending ? <><span className="op-spin sm" /> {pendingText ?? "Enviando…"}</> : children}
    </button>
  );
}
