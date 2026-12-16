import { getCharacterById } from './characters.js';

/**
 * Katalog Kosmetik Karakter (Alt View).
 * Batch Perdana: Date A Live — Silent Night / Christmas Edition.
 */
export const SKINS = [
  {
    id: 'kurumi_xmas',
    characterId: 'kurumi',
    name: 'Crimson Noel Nightmare',
    theme: 'Date A Live: Silent Night',
    edition: 'Christmas Edition',
    pricePrisms: 980,
    portraitUrl: '/portraits/kurumi_christmas.webp',
    ultimateUrl: '/ultimates/kurumi_christmas_ult.webp',
    accentHex: '#e11d48',
    secondaryHex: '#f59e0b',
    desc: 'Busana musim dingin bernuansa beludru crimson & jam Zaphkiel yang diselimuti salju malam Natal.',
  },
  {
    id: 'mio_xmas',
    characterId: 'mio',
    name: 'Starlight Snow Sovereign',
    theme: 'Date A Live: Silent Night',
    edition: 'Christmas Edition',
    pricePrisms: 980,
    portraitUrl: '/portraits/mio_christmas.webp',
    ultimateUrl: '/ultimates/mio_christmas_ult.webp',
    accentHex: '#38bdf8',
    secondaryHex: '#e0f2fe',
    desc: 'Gaun kristal salju bercahaya bintang malam yang menyelimuti kekuatan Ain Soph Aur.',
  },
  {
    id: 'origami_xmas',
    characterId: 'origami',
    name: 'Frost Angel Metatron',
    theme: 'Date A Live: Silent Night',
    edition: 'Christmas Edition',
    pricePrisms: 980,
    portraitUrl: '/portraits/origami_christmas.webp',
    ultimateUrl: '/ultimates/origami_christmas_ult.webp',
    accentHex: '#60a5fa',
    secondaryHex: '#fef08a',
    desc: 'Armor cahaya perak dingin bermahkota es musim dingin dengan sayap Malaikat Salju.',
  },
  {
    id: 'tohka_xmas',
    characterId: 'tohka',
    name: 'Astral Holiday Princess',
    theme: 'Date A Live: Silent Night',
    edition: 'Christmas Edition',
    pricePrisms: 980,
    portraitUrl: '/portraits/tohka_christmas.webp',
    ultimateUrl: '/ultimates/tohka_christmas_ult.webp',
    accentHex: '#a855f7',
    secondaryHex: '#facc15',
    desc: 'Jubah Sandalphon edisi perayaan malam sunyi beraksen emas hangat dan pita violet.',
  },
];

export const SKIN_MAP = Object.fromEntries(SKINS.map((skin) => [skin.id, skin]));

export function getSkinById(skinId) {
  return SKIN_MAP[skinId] ?? null;
}

export function getSkinsForCharacter(characterId) {
  return SKINS.filter((skin) => skin.characterId === characterId);
}

/**
 * Mengembalikan visual portrait & ultimateArt karakter sesuai skin aktif pada equippedSkins,
 * lengkap dengan fallback aman ke visual default karakter.
 */
export function resolveCharacterVisuals(characterOrId, equippedSkins = {}) {
  const char =
    typeof characterOrId === 'string'
      ? getCharacterById(characterOrId)
      : characterOrId?.portrait
        ? characterOrId
        : getCharacterById(characterOrId?.id) || characterOrId;

  if (!char) {
    return {
      portrait: null,
      ultimateArt: null,
      fallbackPortrait: null,
      fallbackUltimateArt: null,
      skin: null,
      isAltSkin: false,
    };
  }

  const baseMeta = getCharacterById(char.id) || char;
  const activeSkinId = equippedSkins?.[char.id];
  const skin = activeSkinId ? getSkinById(activeSkinId) : null;

  if (skin && skin.characterId === char.id) {
    return {
      portrait: skin.portraitUrl || baseMeta.portrait || null,
      ultimateArt: skin.ultimateUrl || baseMeta.ultimateArt || null,
      fallbackPortrait: baseMeta.portrait || null,
      fallbackUltimateArt: baseMeta.ultimateArt || null,
      skin,
      isAltSkin: true,
    };
  }

  return {
    portrait: baseMeta.portrait || char.portrait || null,
    ultimateArt: baseMeta.ultimateArt || char.ultimateArt || null,
    fallbackPortrait: baseMeta.portrait || char.portrait || null,
    fallbackUltimateArt: baseMeta.ultimateArt || char.ultimateArt || null,
    skin: null,
    isAltSkin: false,
  };
}

/**
 * Resolve pilihan visual Avatar / Banner dari id string ('riku-mugen' atau 'skin:kurumi_xmas').
 */
export function resolveCosmeticRefVisual(refValue, mode = 'portrait') {
  const raw = String(refValue || '').trim();
  if (raw.startsWith('skin:')) {
    const skinId = raw.slice(5);
    const skin = getSkinById(skinId);
    const baseChar = skin ? getCharacterById(skin.characterId) : null;
    if (skin && baseChar) {
      return {
        src: mode === 'ultimate' ? skin.ultimateUrl : skin.portraitUrl,
        fallbackSrc: mode === 'ultimate' ? baseChar.ultimateArt : baseChar.portrait,
        label: `${baseChar.name} — ${skin.name}`,
        character: baseChar,
        skin,
      };
    }
  }

  const cleanId = raw.startsWith('char:') ? raw.slice(5) : raw;
  const baseChar = getCharacterById(cleanId) || getCharacterById('riku-mugen');
  return {
    src: mode === 'ultimate' ? baseChar?.ultimateArt : baseChar?.portrait,
    fallbackSrc: mode === 'ultimate' ? baseChar?.ultimateArt : baseChar?.portrait,
    label: baseChar?.name || 'Riku Mugen',
    character: baseChar,
    skin: null,
  };
}
