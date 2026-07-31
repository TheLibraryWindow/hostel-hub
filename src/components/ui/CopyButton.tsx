"use client";

import { useState } from "react";

export function CopyButton({
  value,
  label = "Copy",
  className = "",
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={onCopy}
      className={
        className ||
        "shrink-0 rounded-full px-3 py-1.5 type-caption font-medium text-accent-primary transition-colors hover:bg-accent-primary-soft"
      }
      aria-label={copied ? "Copied to clipboard" : `Copy ${label === "Copy" ? "value" : label.toLowerCase()}`}
    >
      {copied ? "Copied" : label}
    </button>
  );
}
