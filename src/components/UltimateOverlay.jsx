export default function UltimateOverlay({ character }) {
  if (!character) return null;

  const ambient = character.ambientColor || {
    name: 'Astral Glow',
    hex: '#a855f7',
    secondaryHex: '#38bdf8',
    glowClass: 'shadow-purple-500/60 text-purple-300',
  };

  const primary = ambient.hex;
  const secondary = ambient.secondaryHex || ambient.hex;
  const isGojo = character.id === 'gojo';
  const isSukuna = character.id === 'sukuna';
  const isMahoraga = character.id === 'mahoraga';
  const hasVisor = character.id === 'hannah' || character.id === 'reina';
  const isAnotherDim = character.origin === 'Another Dimension';

  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-slate-950/85 backdrop-blur-sm"
      role="status"
      aria-live="assertive"
    >
      {/* LAYER 1: Background Ambient Radial Glow */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at center, ${primary}66 0%, ${secondary}2e 38%, rgba(5, 6, 11, 0.94) 76%)`,
        }}
      />

      {/* Subtle horizontal speedlines */}
      <div
        className="absolute inset-x-0 top-1/2 h-44 -translate-y-1/2 opacity-25"
        style={{
          background: `linear-gradient(90deg, transparent, ${primary}88, ${secondary}88, transparent)`,
        }}
      />

      {/* LAYER 2 (Behind Text): Large Character Silhouette / Sprite */}
      <div className="animate-ultimate-zoom relative z-10 flex h-[54vh] w-full items-center justify-center sm:h-[65vh] md:h-[70vh]">
        <svg
          viewBox="0 0 320 420"
          className="h-full max-h-[54vh] w-auto sm:max-h-[65vh] md:max-h-[70vh]"
          style={{
            filter: `drop-shadow(0 0 28px ${primary}) drop-shadow(0 0 60px ${secondary}99)`,
          }}
          aria-hidden="true"
        >
          {/* Occult / Domain Halo behind head */}
          <circle
            cx="160"
            cy="145"
            r="112"
            fill="none"
            stroke={primary}
            strokeOpacity="0.48"
            strokeWidth="2.5"
            strokeDasharray="10 7"
          />
          <circle
            cx="160"
            cy="145"
            r="86"
            fill="none"
            stroke={secondary}
            strokeOpacity="0.4"
            strokeWidth="1.5"
          />
          {isMahoraga && (
            <g stroke={primary} strokeWidth="3.5" fill="none">
              <circle cx="160" cy="64" r="34" />
              <circle cx="160" cy="64" r="10" />
              <line x1="160" y1="22" x2="160" y2="106" />
              <line x1="118" y1="64" x2="202" y2="64" />
              <line x1="130" y1="34" x2="190" y2="94" />
              <line x1="190" y1="34" x2="130" y2="94" />
            </g>
          )}

          {/* Shoulders / Coat Silhouette */}
          <path
            d="M42,420 C52,295 96,245 160,245 C224,245 268,295 278,420 Z"
            fill="#070b14"
            stroke={primary}
            strokeWidth="2.5"
          />
          {/* High Collar */}
          <path
            d="M104,272 L126,220 L160,245 L194,220 L216,272"
            fill="none"
            stroke={secondary}
            strokeWidth="3"
          />

          {/* Head */}
          <path
            d="M116,142 C116,90 204,90 204,142 C204,190 183,212 160,212 C137,212 116,190 116,142 Z"
            fill="#0b1120"
            stroke={primary}
            strokeWidth="2.2"
          />

          {/* Spiky / Flowing Anime Hair */}
          <path
            d="M104,150 L118,82 L145,102 L162,64 L184,100 L206,78 L218,150 L198,118 L176,126 L156,112 L130,128 Z"
            fill="#111827"
            stroke={secondary}
            strokeWidth="2"
          />

          {/* Eyes / Blindfold / Visor */}
          {isGojo ? (
            <>
              <rect
                x="114"
                y="128"
                width="92"
                height="26"
                rx="4"
                fill="#020617"
                stroke={secondary}
                strokeWidth="2"
              />
              <circle cx="142" cy="141" r="4" fill={secondary} />
              <circle cx="178" cy="141" r="4" fill={secondary} />
            </>
          ) : hasVisor ? (
            <path
              d="M120,132 L200,132 L192,150 L128,150 Z"
              fill={primary}
              fillOpacity="0.9"
            />
          ) : (
            <>
              <polygon points="128,136 148,142 130,148" fill={primary} />
              <polygon points="192,136 172,142 190,148" fill={primary} />
            </>
          )}

          {/* Sukuna Curse Marks */}
          {isSukuna && (
            <g stroke={primary} strokeWidth="2.5" strokeLinecap="round">
              <path d="M122,162 L138,170 M198,162 L182,170" />
              <path d="M146,112 L174,112" />
              <path d="M88,330 L128,310 M232,330 L192,310" />
            </g>
          )}
        </svg>
      </div>

      {/* LAYER 3 (Front): Sub-text Character Name + Giant Ultimate Title */}
      <div className="animate-ultimate-text absolute inset-x-3 z-20 flex flex-col items-center text-center sm:inset-x-4">
        {isAnotherDim && (
          <span className="chaos-glitch-text mb-1.5 border border-fuchsia-400/70 bg-purple-950/85 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-fuchsia-200 sm:mb-2 sm:px-3 sm:text-xs sm:tracking-[0.28em]">
            // OUTER RIFT • ANOTHER DIMENSION
          </span>
        )}
        <p
          className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-slate-100 sm:text-sm sm:tracking-[0.32em] md:text-base"
          style={{
            textShadow: `0 2px 10px #000, 0 0 18px ${primary}`,
          }}
        >
          {character.name} — {character.title}
        </p>
        <h2
          className="mt-1.5 font-display text-3xl font-bold uppercase italic leading-none tracking-tight text-white sm:mt-2 sm:text-5xl md:text-7xl"
          style={{
            WebkitTextStroke: '2px rgba(5, 6, 11, 0.92)',
            textShadow: `0 6px 18px rgba(0, 0, 0, 0.95), 0 0 28px ${primary}, 0 0 64px ${secondary}`,
          }}
        >
          {character.ultimate.name}
        </h2>
      </div>
    </div>
  );
}
