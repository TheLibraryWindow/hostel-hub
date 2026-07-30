import type { ReactNode } from "react";

type StatusTone = "neutral" | "accent" | "success" | "warning" | "info";

const toneClass: Record<StatusTone, string> = {
  neutral: "bg-surface-accent text-text-secondary",
  accent: "bg-accent-primary-soft text-accent-primary-hover",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  info: "bg-info-soft text-info",
};

export function StatusChip({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: StatusTone;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 type-caption font-medium ${toneClass[tone]}`}
    >
      {children}
    </span>
  );
}
