import { LOGO_PATH, LOGO_VIEWBOX } from "@/generated/logo";

export const Logo = ({ className = "", title = "ZOYA Egypt" }: { className?: string; title?: string }) => (
  <svg viewBox={LOGO_VIEWBOX} className={className} role="img" aria-label={title} fill="currentColor">
    <use href="#zoya-logo" />
  </svg>
);
/** Rendered once per page so the outline is sent a single time. */
export const LogoDefs = () => (
  <svg width="0" height="0" className="absolute" aria-hidden="true">
    <symbol id="zoya-logo" viewBox={LOGO_VIEWBOX}>
      <path d={LOGO_PATH} fillRule="evenodd" />
    </symbol>
  </svg>
);
/** The four-point star from the logo. */
export const Star = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true" fill="currentColor">
    <path d="M20 0c1.4 12 6.600 18.600 20 20-13.400 1.400-18.600 8-20 20-1.400-12-6.600-18.600-20-20C13.400 18.600 18.600 12 20 0Z" />
  </svg>
);
/** Star with its tapering trail: the flight path that runs through the brochure. Decorative only. */
export const Comet = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 600 200" className={`flip ${className}`} aria-hidden="true" fill="none">
    <path d="M4 190C150 196 380 170 556 40" pathLength={1} className="comet-draw" stroke="currentColor" strokeWidth="1.600" />
    <path d="M556 40C480 100 400 138 300 160 410 142 490 108 562 48Z" fill="currentColor" opacity=".8" />
    <path d="M570 4c1.600 16 8 24 26 28-18 3-24 10-26 28-2-18-8-25-26-28 18-4 24-12 26-28Z" fill="currentColor" />
  </svg>
);
