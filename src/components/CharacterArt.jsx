import { useEffect, useState } from 'react';

/**
 * Gambar portrait / ultimate art karakter dengan fallback gradasi + inisial yang aman
 * jika file asset gambar belum tersedia di public/.
 */
export default function CharacterArt({
  src,
  alt = '',
  name = '',
  ambientColor = null,
  className = 'h-full w-full object-cover object-top',
  fallbackClassName = '',
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const primary = ambientColor?.hex || '#22d3ee';
  const secondary = ambientColor?.secondaryHex || '#6366f1';
  const initials = (name || alt || 'AD')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  if (!src || failed) {
    return (
      <div
        aria-label={alt || name}
        className={`flex h-full w-full select-none flex-col items-center justify-center ${fallbackClassName}`}
        style={{
          background: `radial-gradient(circle at 35% 25%, ${primary}55 0%, ${secondary}33 48%, #0a0e17 100%)`,
        }}
      >
        <span className="font-display text-lg font-extrabold tracking-widest text-white/90 sm:text-2xl">
          {initials || 'AD'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
