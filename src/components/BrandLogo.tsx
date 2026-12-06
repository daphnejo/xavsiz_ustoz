interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Geometric minimalist inline SVG mark for XAVFSIZ USTOZ:
 * Open-top Safety Amber (#F59E0B) shield, ribbed hard hat overlapping top crest,
 * 5-tooth industrial half-gear (adaptive navy in Light Mode, crisp white in Dark Mode),
 * internal AI circuit traces with circular node pads, and lower shield stems.
 */
export function BrandLogo({ size = 34, className = '' }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Outer Shield Outline (open at top behind the safety helmet) */}
      <path
        d="M41 25.5 L18 34.5 V65 C18 90.5 36.5 108 64 119.5 C91.5 108 110 90.5 110 65 V34.5 L87 25.5"
        stroke="#F59E0B"
        strokeWidth="6.2"
        strokeLinecap="butt"
        strokeLinejoin="miter"
        fill="none"
      />

      {/* Lower Vertical Shield Circuit Stems */}
      <g stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round">
        <line x1="51.5" y1="99.5" x2="51.5" y2="112.5" />
        <line x1="64" y1="108" x2="64" y2="117" />
        <line x1="76.5" y1="99.5" x2="76.5" y2="112.5" />
      </g>

      {/* Safety Hard Hat / Helmet (overlapping top shield edge) */}
      {/* Center raised crown rib */}
      <path
        d="M57 12.5 H71 C73.2 12.5 75 14.3 75 16.5 V45.5 H53 V16.5 C53 14.3 54.8 12.5 57 12.5 Z"
        fill="#F59E0B"
      />
      {/* Left dome lobe with angled rib cutout */}
      <path
        d="M50 18.8 C37.2 23.6 29.2 33.8 27.6 45.5 H53.2 L48.2 33 Z"
        fill="#F59E0B"
      />
      {/* Right dome lobe with angled rib cutout */}
      <path
        d="M78 18.8 C90.8 23.6 98.8 33.8 100.4 45.5 H74.8 L79.8 33 Z"
        fill="#F59E0B"
      />
      {/* Seamless lower dome join above brim */}
      <path d="M29 41.5 H99 V47.5 H29 Z" fill="#F59E0B" />
      {/* Rounded pill brim */}
      <rect x="22" y="45.2" width="84" height="7.6" rx="3.8" fill="#F59E0B" />

      {/* Industrial Gear (Deep Navy in Light Mode, Crisp White in Dark Mode) */}
      <path
        className="fill-[#0F172A] dark:fill-slate-50 transition-colors duration-150"
        d="
          M87.7 56
          A27.5 27.5 0 0 1 90.6 64.3
          L98.4 64.9 V75.1 L90.6 75.7
          A27.5 27.5 0 0 1 86.8 84.8
          L92.0 90.7 L84.7 98.0 L78.8 92.8
          A27.5 27.5 0 0 1 69.7 96.6
          L69.1 104.4 H58.9 L58.3 96.6
          A27.5 27.5 0 0 1 49.2 92.8
          L43.3 98.0 L36.0 90.7 L41.2 84.8
          A27.5 27.5 0 0 1 37.4 75.7
          L29.6 75.1 V64.9 L37.4 64.3
          A27.5 27.5 0 0 1 40.3 56
          H50.4
          A19.5 19.5 0 1 0 77.6 56
          Z
        "
      />

      {/* Internal AI Circuit Lines & Circular Node Pads */}
      <g
        stroke="#F59E0B"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        {/* Top-center short node trace */}
        <line x1="64" y1="56.5" x2="64" y2="62.2" />
        <circle cx="64" cy="65.8" r="3.4" />

        {/* Center-right angled spine trace */}
        <polyline points="72.5,56.5 72.5,67 64,75.2 64,86.5" />

        {/* Left branch node trace */}
        <polyline points="58.2,86.5 58.2,79 52.6,73.5" />
        <circle cx="50.2" cy="71.2" r="3.2" />

        {/* Right branch node trace */}
        <polyline points="69.8,86.5 69.8,79 75.4,73.5" />
        <circle cx="77.8" cy="71.2" r="3.2" />
      </g>
    </svg>
  );
}
