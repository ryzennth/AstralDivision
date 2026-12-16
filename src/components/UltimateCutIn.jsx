import { useEffect, useState } from 'react';
import { ELEMENTS, getCharacterById } from '../data/characters.js';
import { resolveCharacterVisuals } from '../data/skins.js';
import { triggerHeavyHaptic } from '../utils/haptics.js';

export const ULTIMATE_CUTIN_DURATION_MS = 2600;

/**
 * Overlay animasi cut-in sinematik Ultimate berdurasi 2.6 detik (2600ms).
 * Menampilkan screen flash, vignette ambientColor, frame widescreen 16:9 diagonal
 * dengan zoom-in + screen shake, serta tipografi besar nama jurus & karakter.
 */
export default function UltimateCutIn({ character, actorLabel = '' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const [useDefaultArt, setUseDefaultArt] = useState(false);
  const [isVisible, setIsVisible] = useState(Boolean(character));

  useEffect(() => {
    if (!character) {
      setIsVisible(false);
      return undefined;
    }
    setImgFailed(false);
    setUseDefaultArt(false);
    setIsVisible(true);
    triggerHeavyHaptic();
    const timer = setTimeout(() => {
      setIsVisible(false);
    }, ULTIMATE_CUTIN_DURATION_MS);
    return () => clearTimeout(timer);
  }, [character]);

  if (!character || !isVisible) return null;

  const fallbackMeta = getCharacterById(character.id);
  const resolvedDefault = resolveCharacterVisuals(fallbackMeta || character, {});
  const ambient = character.ambientColor ||
    fallbackMeta?.ambientColor || {
      name: 'Astral Glow',
      hex: '#a855f7',
      secondaryHex: '#38bdf8',
      glowClass: 'shadow-purple-500/60 text-purple-300',
    };

  const primary = ambient.hex;
  const secondary = ambient.secondaryHex || ambient.hex;
  const primaryArtSrc = character.ultimateArt || resolvedDefault.ultimateArt || null;
  const defaultArtSrc = resolvedDefault.fallbackUltimateArt || fallbackMeta?.ultimateArt || null;
  const ultimateArtSrc = useDefaultArt ? defaultArtSrc : primaryArtSrc;
  const ultimateInfo = character.ultimate || fallbackMeta?.ultimate || {};
  const ultimateName = ultimateInfo.name || 'ASTRAL BURST';
  const elementMeta = ELEMENTS[character.element] || ELEMENTS.ARC;
  const isAnotherDim =
    (character.origin || fallbackMeta?.origin) === 'Another Dimension';

  return (
    <div
      className="animate-cutin-backdrop pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-slate-950/85 backdrop-blur-sm select-none"
      role="status"
      aria-live="assertive"
    >
      {/* 1. Ambient Vignette berwarna sesuai character.ambientColor */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 80% 65% at 50% 50%, ${primary}38 0%, ${secondary}24 44%, rgba(3, 5, 11, 0.96) 85%)`,
          boxShadow: `inset 0 0 130px ${primary}66, inset 0 0 240px rgba(2, 6, 23, 0.94)`,
        }}
      />

      {/* 2. Horizontal Energy Band & Diagonal Cyber Grid Streaks */}
      <div
        className="absolute inset-x-0 top-1/2 h-56 -translate-y-1/2 opacity-40 sm:h-72"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${primary}55 25%, ${secondary}66 50%, ${primary}55 75%, transparent 100%)`,
        }}
      />
      <div
        className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-[116px] opacity-75 sm:-translate-y-[150px]"
        style={{
          background: `linear-gradient(90deg, transparent, ${secondary}, #ffffff, ${primary}, transparent)`,
        }}
      />
      <div
        className="absolute inset-x-0 top-1/2 h-[2px] translate-y-[116px] opacity-75 sm:translate-y-[150px]"
        style={{
          background: `linear-gradient(90deg, transparent, ${primary}, #ffffff, ${secondary}, transparent)`,
        }}
      />

      {/* 3. Initial Screen Flash */}
      <div
        className="animate-cutin-flash absolute inset-0 z-30"
        style={{
          background: `radial-gradient(circle at center, rgba(255, 255, 255, 0.92) 0%, ${primary}aa 45%, ${secondary}55 100%)`,
        }}
      />

      {/* 4. Screen Shake + Zoom-In Widescreen 16:9 Cut-In Stage */}
      <div className="animate-cutin-shake relative z-20 flex w-full max-w-5xl flex-col items-center justify-center px-3 sm:px-6">
        <div
          className="animate-cutin-banner relative w-full max-w-[min(94vw,980px)]"
          style={{
            filter: `drop-shadow(0 0 28px ${primary}aa) drop-shadow(0 0 64px ${secondary}66)`,
          }}
        >
          {/* Decorative Diagonal Accent Blades */}
          <div
            className="absolute -left-2 -top-1.5 z-20 h-2.5 w-28 -skew-x-24 sm:h-3 sm:w-44"
            style={{
              background: `linear-gradient(90deg, ${primary}, #fde047)`,
              boxShadow: `0 0 18px ${primary}`,
            }}
          />
          <div
            className="absolute -bottom-1.5 -right-2 z-20 h-2.5 w-28 -skew-x-24 sm:h-3 sm:w-44"
            style={{
              background: `linear-gradient(90deg, #fde047, ${secondary})`,
              boxShadow: `0 0 18px ${secondary}`,
            }}
          />

          {/* Slanted / Diagonal 16:9 Widescreen Banner Frame */}
          <div
            className="clip-cutin-banner relative aspect-video w-full max-h-[64vh] p-[2.5px] sm:p-[3px]"
            style={{
              background: `linear-gradient(125deg, ${primary} 0%, #fde047 38%, ${secondary} 72%, ${primary} 100%)`,
            }}
          >
            <div className="clip-cutin-banner-inner relative h-full w-full overflow-hidden bg-slate-950">
              {/* 16:9 Ultimate Artwork with Fast Zoom-In */}
              {ultimateArtSrc && !imgFailed ? (
                <img
                  src={ultimateArtSrc}
                  alt={`${character.name} - ${ultimateName}`}
                  onError={() => {
                    if (!useDefaultArt && defaultArtSrc && defaultArtSrc !== primaryArtSrc) {
                      setUseDefaultArt(true);
                    } else {
                      setImgFailed(true);
                    }
                  }}
                  className="animate-cutin-art-zoom h-full w-full object-cover object-center"
                />
              ) : (
                <div
                  className="animate-cutin-art-zoom h-full w-full"
                  style={{
                    background: `radial-gradient(circle at 60% 45%, ${primary}88 0%, ${secondary}44 45%, #060913 100%)`,
                  }}
                />
              )}

              {/* Diagonal Light Slash Sweep */}
              <div
                className="animate-cutin-slash pointer-events-none absolute inset-y-0 w-1/3"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, ${secondary}66 80%, transparent 100%)`,
                }}
              />

              {/* Subtle Vignette & Bottom/Left Scrim for Typography Contrast */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background: `linear-gradient(180deg, rgba(4,7,15,0.35) 0%, rgba(4,7,15,0.05) 38%, rgba(4,7,15,0.78) 76%, rgba(4,7,15,0.95) 100%)`,
                }}
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  boxShadow: `inset 0 0 48px ${primary}66`,
                }}
              />

              {/* Top-Left Telemetry Tag */}
              <div className="absolute left-[6%] top-2.5 z-10 flex flex-wrap items-center gap-1.5 sm:top-4 sm:gap-2">
                {actorLabel && (
                  <span
                    className="clip-tag-chamfer border px-2 py-0.5 font-mono text-[8.5px] font-extrabold uppercase tracking-[0.2em] text-white sm:px-2.5 sm:text-[10px]"
                    style={{
                      borderColor: `${primary}cc`,
                      backgroundColor: 'rgba(5, 8, 17, 0.85)',
                      textShadow: `0 0 10px ${primary}`,
                    }}
                  >
                    {actorLabel}
                  </span>
                )}
                {isAnotherDim ? (
                  <span className="chaos-glitch-text border border-fuchsia-400/75 bg-purple-950/85 px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[0.18em] text-fuchsia-200 sm:px-2.5 sm:text-[10px]">
                    // OUTER RIFT • ANOTHER DIMENSION
                  </span>
                ) : (
                  <span
                    className={`border px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[0.18em] backdrop-blur-xs sm:px-2.5 sm:text-[10px] ${elementMeta.badgeClass}`}
                  >
                    // {elementMeta.label}
                  </span>
                )}
              </div>

              {/* Bottom Typography: Character Name + Giant Ultimate Move Name */}
              <div className="animate-cutin-text absolute inset-x-[6%] bottom-3 z-20 flex flex-col items-start text-left sm:bottom-5 md:bottom-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-block h-1.5 w-6 sm:w-10"
                    style={{
                      background: `linear-gradient(90deg, ${primary}, #fde047)`,
                      boxShadow: `0 0 12px ${primary}`,
                    }}
                  />
                  <p
                    className="font-mono text-[10px] font-extrabold uppercase tracking-[0.22em] text-slate-100 sm:text-xs sm:tracking-[0.3em] md:text-sm"
                    style={{
                      textShadow: `0 2px 10px #000, 0 0 16px ${primary}`,
                    }}
                  >
                    {character.name}
                    {character.title ? ` // ${character.title}` : ''}
                  </p>
                </div>

                <h2
                  className="mt-1 font-display text-2xl font-black uppercase italic leading-[0.95] tracking-tight text-white sm:mt-1.5 sm:text-4xl md:text-6xl"
                  style={{
                    WebkitTextStroke: '1.5px rgba(5, 6, 11, 0.92)',
                    textShadow: `0 5px 18px rgba(0, 0, 0, 0.95), 0 0 24px ${primary}, 0 0 54px ${secondary}`,
                  }}
                >
                  {ultimateName}
                </h2>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
