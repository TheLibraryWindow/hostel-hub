"use client";

/**
 * Cute hostel house face — eyes + door smile.
 * Stroke language matches guest house icons (round caps, ~1.7 stroke).
 */
export function HostelFaceIcon({
  size = 28,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden
    >
      {/* Roof */}
      <path
        d="M8 22.5L24 8l16 14.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* House body */}
      <path
        d="M12 21.5V38a2 2 0 0 0 2 2h20a2 2 0 0 0 2-2V21.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Eyes */}
      <circle cx="18.5" cy="26" r="2.1" fill="currentColor" />
      <circle cx="29.5" cy="26" r="2.1" fill="currentColor" />
      {/* Door smile */}
      <path
        d="M20 34.5c1.4 2.2 6.6 2.2 8 0"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Door frame hint */}
      <path
        d="M22 40V33.5a2 2 0 0 1 4 0V40"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.55"
      />
    </svg>
  );
}
