/** Soft drifting colour washes behind guest page content. CSS-only. */
export function AmbientLights() {
  return (
    <div className="guest-ambient" aria-hidden>
      <span className="guest-ambient__blob guest-ambient__blob--peach" />
      <span className="guest-ambient__blob guest-ambient__blob--sage" />
      <span className="guest-ambient__blob guest-ambient__blob--lavender" />
      <span className="guest-ambient__blob guest-ambient__blob--clay" />
      <span className="guest-ambient__blob guest-ambient__blob--sand" />
    </div>
  );
}
