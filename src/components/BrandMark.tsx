import Link from "next/link";

/** Compact top-left mark. Pass `href` for the home target (guest vs marketing). */
export function BrandMark({
  label,
  href = "/",
  className,
  homeLabel = "Home",
}: {
  label: string;
  href?: string;
  className?: string;
  /** Screen-reader name for the link destination. */
  homeLabel?: string;
}) {
  const classes = ["hh-brand", className].filter(Boolean).join(" ");

  return (
    <Link href={href} className={classes} aria-label={homeLabel}>
      <span className="hh-brand__mark" aria-hidden />
      <span className="hh-brand__label">{label}</span>
    </Link>
  );
}
