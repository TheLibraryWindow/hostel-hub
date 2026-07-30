import type { ReactNode } from "react";
import { CopyButton } from "@/components/ui/CopyButton";

export function CopyableRow({
  label,
  value,
  copyValue,
  hint,
}: {
  label: string;
  value: string;
  copyValue?: string;
  hint?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border/70 py-4 last:border-0">
      <div className="min-w-0">
        <dt className="type-caption">{label}</dt>
        <dd className="mt-1 type-body-sm font-medium break-words">{value}</dd>
        {hint ? <p className="mt-1 type-caption">{hint}</p> : null}
      </div>
      {copyValue ? <CopyButton value={copyValue} label="Copy" /> : null}
    </div>
  );
}

export function InfoBlock({
  title,
  children,
  tone = "default",
}: {
  title: string;
  children: ReactNode;
  tone?: "default" | "accent" | "alert";
}) {
  const toneClass =
    tone === "alert"
      ? "bg-error-soft text-text-primary"
      : tone === "accent"
        ? "bg-surface-accent"
        : "bg-surface-elevated ring-1 ring-border/50";

  return (
    <section className={`rounded-[var(--radius-xl)] px-5 py-5 shadow-soft ${toneClass}`}>
      <h2 className="type-card">{title}</h2>
      <div className="mt-3 type-body-sm text-text-secondary">{children}</div>
    </section>
  );
}
