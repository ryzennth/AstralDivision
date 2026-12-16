/**
 * Emblem geometris khas Astral Division: Astral Crest × Ouroboros Seal.
 * Desain garis teknis monokrom 1.5px agar selaras di mode Light & Dark.
 */
export default function AstralEmblem({ className = 'h-6 w-6', spinSlow = false }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${className} ${spinSlow ? 'animate-spin [animation-duration:36s]' : ''}`}
    >
      {/* Outer Octagonal Tactical Frame */}
      <polygon
        points="24,2 40,8 46,24 40,40 24,46 8,40 2,24 8,8"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeOpacity="0.45"
      />
      {/* Ouroboros Broken Ring */}
      <circle
        cx="24"
        cy="24"
        r="15.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeDasharray="68 10 12 8"
      />
      {/* Inner Inverted Exorcist Diamond */}
      <polygon
        points="24,9 36,24 24,39 12,24"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      {/* Crosshair Axes */}
      <line x1="24" y1="4" x2="24" y2="14" stroke="currentColor" strokeWidth="1.4" />
      <line x1="24" y1="34" x2="24" y2="44" stroke="currentColor" strokeWidth="1.4" />
      <line x1="4" y1="24" x2="14" y2="24" stroke="currentColor" strokeWidth="1.4" />
      <line x1="34" y1="24" x2="44" y2="24" stroke="currentColor" strokeWidth="1.4" />
      {/* Core Astral Node */}
      <rect
        x="21.25"
        y="21.25"
        width="5.5"
        height="5.5"
        transform="rotate(45 24 24)"
        fill="var(--accent-astral)"
      />
    </svg>
  );
}
