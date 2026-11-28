// Icons 1:1 aus dem Design (Design/Main.dc.html)
type P = { size?: number; className?: string; strokeWidth?: number; color?: string };

const base = (size: number, sw: number, color = "currentColor") => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: color,
  strokeWidth: sw,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

export const IconImage = ({ size = 24, strokeWidth = 1.4, className }: P) => (
  <svg {...base(size, strokeWidth)} className={className}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <circle cx="9" cy="10" r="2" />
    <path d="M21 16l-5-5-8 8" />
  </svg>
);
export const IconPin = ({ size = 16, strokeWidth = 2, className }: P) => (
  <svg {...base(size, strokeWidth)} className={className}>
    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </svg>
);
export const IconSun = ({ size = 18, strokeWidth = 2.2, color = "#E0A800" }: P) => (
  <svg {...base(size, strokeWidth, color)}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
export const IconCloud = ({ size = 16, strokeWidth = 2.2, color = "#8A93A0" }: P) => (
  <svg {...base(size, strokeWidth, color)}>
    <path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.5 3.5 0 0 0 7 18z" />
  </svg>
);
export const IconHeart = ({ size = 14, strokeWidth = 2.2, className }: P) => (
  <svg {...base(size, strokeWidth)} className={className}>
    <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
  </svg>
);
export const IconCheck = ({ size = 24, strokeWidth = 2.6, className }: P) => (
  <svg {...base(size, strokeWidth)} className={className}>
    <path d="M5 12l5 5L20 7" />
  </svg>
);
export const IconChevronLeft = ({ size = 22, strokeWidth = 2.2 }: P) => (
  <svg {...base(size, strokeWidth)}>
    <path d="M15 18l-6-6 6-6" />
  </svg>
);
export const IconChevronRight = ({ size = 20, strokeWidth = 2, color }: P) => (
  <svg {...base(size, strokeWidth, color)}>
    <path d="M9 6l6 6-6 6" />
  </svg>
);
export const IconUp = ({ size = 14, strokeWidth = 2.4 }: P) => (
  <svg {...base(size, strokeWidth)}>
    <path d="M6 15l6-6 6 6" />
  </svg>
);
export const IconExternal = ({ size = 14, strokeWidth = 2.4 }: P) => (
  <svg {...base(size, strokeWidth)}>
    <path d="M14 4h6v6" />
    <path d="M20 4l-9 9" />
  </svg>
);
export const IconShare = ({ size = 20, strokeWidth = 2 }: P) => (
  <svg {...base(size, strokeWidth)}>
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
  </svg>
);
export const IconCamera = ({ size = 18, strokeWidth = 2 }: P) => (
  <svg {...base(size, strokeWidth)}>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </svg>
);
export const IconShield = ({ size = 16, strokeWidth = 2 }: P) => (
  <svg {...base(size, strokeWidth)}>
    <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);
export const IconStar = ({ size = 18, strokeWidth = 2.2, color = "#A37800" }: P) => (
  <svg {...base(size, strokeWidth, color)}>
    <path d="M12 2l2.4 6.9H22l-6 4.4 2.3 7L12 16l-6.3 4.3 2.3-7-6-4.4h7.6z" />
  </svg>
);
export const IconBike = ({ size = 24, strokeWidth = 1.8 }: P) => (
  <svg {...base(size, strokeWidth)}>
    <circle cx="5.5" cy="17" r="3.5" />
    <circle cx="18.5" cy="17" r="3.5" />
    <path d="M5.5 17l4-8h6l3 8M9.5 9L12 17h2M14 6h3" />
  </svg>
);
export const IconPlace = ({ size = 18, strokeWidth = 2.2, color = "#FFC81E" }: P) => (
  <svg {...base(size, strokeWidth, color)}>
    <path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z" />
    <circle cx="12" cy="10" r="2" />
  </svg>
);

// Navigation
export const NavStart = () => (
  <svg {...base(22, 2)}>
    <path d="M3 11l9-7 9 7" />
    <path d="M5 10v10h14V10" />
  </svg>
);
export const NavNeues = () => (
  <svg {...base(22, 2)}>
    <rect x="4" y="4" width="16" height="16" rx="2" />
    <path d="M8 9h8M8 13h8M8 17h5" />
  </svg>
);
export const NavWunder = () => (
  <svg {...base(22, 2)}>
    <path d="M3 20l6-11 4 6 3-4 5 9z" />
  </svg>
);
export const NavMoment = () => (
  <svg {...base(22, 2)}>
    <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
  </svg>
);

export const IconUser = ({ size = 22, strokeWidth = 2 }: P) => (
  <svg {...base(size, strokeWidth)}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </svg>
);
export const IconGear = ({ size = 20, strokeWidth = 2 }: P) => (
  <svg {...base(size, strokeWidth)}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </svg>
);
