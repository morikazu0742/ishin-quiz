export const HelpIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 9a3 3 0 1 1 4.2 2.75c-.75.33-1.2 1.08-1.2 1.9V14" />
    <circle cx="12" cy="18" r=".6" fill="currentColor" />
  </svg>
);

export const GearIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);

export const BackIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 5l-7 7 7 7" />
  </svg>
);

export const Hero = ({ label }: { label: string }) => (
  <svg className="hero" viewBox="0 0 340 170" role="img" aria-label={label}>
    <g className="hero-l">
      <rect x="10" y="20" width="150" height="100" rx="34" fill="#1fb5a8" />
      <path d="M60 118 L48 150 L92 118Z" fill="#1fb5a8" />
      <circle cx="62" cy="62" r="7" fill="#fff" />
      <circle cx="108" cy="62" r="7" fill="#fff" />
      <path d="M66 84 Q85 100 104 84" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" />
    </g>
    <g className="hero-r">
      <rect x="180" y="20" width="150" height="100" rx="34" fill="#ff5c6c" />
      <path d="M280 118 L292 150 L248 118Z" fill="#ff5c6c" />
      <circle cx="232" cy="62" r="7" fill="#fff" />
      <circle cx="278" cy="62" r="7" fill="#fff" />
      <path d="M236 84 Q255 100 274 84" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" />
    </g>
    <g className="hero-burst" stroke="#1f1a2e" strokeWidth="5" strokeLinecap="round">
      <path d="M170 34 V22" /><path d="M146 44 L138 36" /><path d="M194 44 L202 36" />
      <path d="M140 108 L131 116" /><path d="M200 108 L209 116" />
    </g>
    <path className="hero-heart" d="M170 70 C170 52 146 52 146 70 C146 86 170 98 170 106 C170 98 194 86 194 70 C194 52 170 52 170 70Z" fill="#fff" stroke="#1f1a2e" strokeWidth="4" />
  </svg>
);
