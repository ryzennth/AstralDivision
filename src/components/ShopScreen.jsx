import { useState } from 'react';
import {
  CheckCircle2,
  Gem,
  Info,
  Layers,
  Plus,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { ELEMENTS, getCharacterById } from '../data/characters.js';
import { SKINS } from '../data/skins.js';
import { playCardDrop, playCardSelect, playMenuHover } from '../utils/soundFx.js';
import CharacterArt from './CharacterArt.jsx';

export default function ShopScreen({
  player,
  onBuySkin,
  onToggleEquipSkin,
  onOpenTopUp,
}) {
  const [previewModes, setPreviewModes] = useState({}); // { [skinId]: 'split' | 'portrait' | 'ultimate' }
  const [feedback, setFeedback] = useState({ tone: '', text: '' });

  const ownedCharacters = player?.ownedCharacters || [];
  const ownedSkins = player?.ownedSkins || [];
  const equippedSkins = player?.equippedSkins || {};
  const astralPrisms = player?.astralPrisms || 0;

  const handleBuy = (skin) => {
    setFeedback({ tone: '', text: '' });
    const res = onBuySkin?.(skin.id);
    if (!res?.ok) {
      setFeedback({ tone: 'error', text: res?.error || 'Pembelian skin gagal.' });
      return;
    }
    playCardDrop();
    setFeedback({
      tone: 'success',
      text: `Berhasil membeli skin ${skin.name} untuk ${getCharacterById(skin.characterId)?.name}!`,
    });
  };

  const handleToggleEquip = (skin) => {
    setFeedback({ tone: '', text: '' });
    const res = onToggleEquipSkin?.(skin.id);
    if (!res?.ok) {
      setFeedback({ tone: 'error', text: res?.error || 'Gagal mengganti skin.' });
      return;
    }
    playCardSelect();
    setFeedback({
      tone: 'info',
      text: res.equipped
        ? `Skin ${skin.name} dipasang!`
        : `Skin ${skin.name} dilepas (kembali ke tampilan default).`,
    });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
      {/* Boutique Header (Sticky) */}
      <section className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#111827] p-3.5 sm:p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-500/15 text-amber-300">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-amber-300">
              // COSMETIC BOUTIQUE • DATE A LIVE: SILENT NIGHT
            </p>
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">
              Shop Alt View — Christmas Edition
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0A0E17] px-3 py-1.5 font-mono text-xs font-bold text-amber-300">
            <Gem className="h-3.5 w-3.5" />
            {astralPrisms.toLocaleString()} Astral Prism
          </span>
          <button
            type="button"
            onMouseEnter={playMenuHover}
            onClick={() => {
              playCardSelect();
              onOpenTopUp?.();
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-cyan-500 px-3 py-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-slate-950 hover:bg-cyan-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Top-Up Prism
          </button>
        </div>
      </section>

      {feedback.text && (
        <div
          className={`shrink-0 rounded-lg border px-3.5 py-2.5 font-mono text-xs ${
            feedback.tone === 'error'
              ? 'border-rose-500/40 bg-rose-950/40 text-rose-200'
              : feedback.tone === 'success'
                ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-200'
                : 'border-cyan-500/40 bg-cyan-950/35 text-cyan-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Scrollable Skin Showcase Grid */}
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        <div className="grid gap-4 pb-2 lg:grid-cols-2">
        {SKINS.map((skin) => {
          const baseChar = getCharacterById(skin.characterId);
          const el = ELEMENTS[baseChar?.element || 'ARC'];
          const isSkinOwned = ownedSkins.includes(skin.id);
          const isEquipped = equippedSkins[skin.characterId] === skin.id;
          const isCharOwned = ownedCharacters.includes(skin.characterId);
          const previewMode = previewModes[skin.id] || 'split';

          return (
            <article
              key={skin.id}
              className={`flex flex-col justify-between gap-3.5 rounded-xl border p-4 transition ${
                isEquipped
                  ? 'border-amber-400/70 bg-[#151C2C]'
                  : 'border-white/10 bg-[#111827]'
              }`}
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded border border-rose-400/40 bg-rose-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-rose-200">
                      {skin.edition}
                    </span>
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${el.badgeClass}`}
                    >
                      {baseChar?.name}
                    </span>
                    {isEquipped && (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-400 px-1.5 py-0.5 font-mono text-[9px] font-black text-slate-950">
                        <CheckCircle2 className="h-2.5 w-2.5" /> EQUIPPED
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-bold text-white sm:text-lg">
                    {skin.name}
                  </h3>
                </div>

                {/* Preview Mode Toggle */}
                <div className="inline-flex rounded-lg border border-white/10 bg-[#0A0E17] p-0.5 font-mono text-[10px]">
                  {[
                    { id: 'split', label: 'Split' },
                    { id: 'portrait', label: '1:1' },
                    { id: 'ultimate', label: '16:9' },
                  ].map((modeOpt) => (
                    <button
                      key={modeOpt.id}
                      type="button"
                      onClick={() => {
                        playCardSelect();
                        setPreviewModes((prev) => ({
                          ...prev,
                          [skin.id]: modeOpt.id,
                        }));
                      }}
                      className={`cursor-pointer rounded-md px-2 py-1 font-bold transition ${
                        previewMode === modeOpt.id
                          ? 'bg-cyan-500/20 text-cyan-200'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {modeOpt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Visual Preview Stage */}
              {previewMode === 'split' ? (
                <div className="grid grid-cols-[1fr_1.78fr] gap-2.5">
                  <div className="relative aspect-square overflow-hidden rounded-lg border border-white/10 bg-[#0A0E17]">
                    <CharacterArt
                      src={skin.portraitUrl}
                      fallbackSrc={baseChar?.portrait}
                      alt={`${baseChar?.name} - ${skin.name} Portrait`}
                      name={baseChar?.name}
                      ambientColor={baseChar?.ambientColor}
                    />
                    <span className="absolute bottom-1 left-1 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[8px] font-bold text-cyan-200">
                      CARD 1:1
                    </span>
                  </div>
                  <div className="relative aspect-video overflow-hidden rounded-lg border border-white/10 bg-[#0A0E17] self-center">
                    <CharacterArt
                      src={skin.ultimateUrl}
                      fallbackSrc={baseChar?.ultimateArt}
                      alt={`${baseChar?.name} - ${skin.name} Ultimate`}
                      name={baseChar?.name}
                      ambientColor={baseChar?.ambientColor}
                      className="h-full w-full object-cover object-center"
                    />
                    <span className="absolute bottom-1 left-1 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[8px] font-bold text-amber-200">
                      ULTIMATE 16:9
                    </span>
                  </div>
                </div>
              ) : previewMode === 'portrait' ? (
                <div className="mx-auto w-full max-w-[240px]">
                  <div className="relative aspect-square overflow-hidden rounded-lg border border-white/10 bg-[#0A0E17]">
                    <CharacterArt
                      src={skin.portraitUrl}
                      fallbackSrc={baseChar?.portrait}
                      alt={`${baseChar?.name} - ${skin.name} Portrait`}
                      name={baseChar?.name}
                      ambientColor={baseChar?.ambientColor}
                    />
                    <span className="absolute bottom-2 left-2 rounded bg-black/80 px-2 py-0.5 font-mono text-[9px] font-bold text-cyan-200">
                      PREVIEW CARD PORTRAIT (1:1)
                    </span>
                  </div>
                </div>
              ) : (
                <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-white/10 bg-[#0A0E17]">
                  <CharacterArt
                    src={skin.ultimateUrl}
                    fallbackSrc={baseChar?.ultimateArt}
                    alt={`${baseChar?.name} - ${skin.name} Ultimate`}
                    name={baseChar?.name}
                    ambientColor={baseChar?.ambientColor}
                    className="h-full w-full object-cover object-center"
                  />
                  <span className="absolute bottom-2 left-2 rounded bg-black/80 px-2 py-0.5 font-mono text-[9px] font-bold text-amber-200">
                    PREVIEW ULTIMATE CUT-IN (16:9)
                  </span>
                </div>
              )}

              <p className="text-xs leading-relaxed text-slate-300">
                {skin.desc}
              </p>

              {!isCharOwned && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-400/25 bg-amber-950/20 px-2.5 py-2 font-mono text-[10.5px] text-amber-200/90">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span>
                    Karakter dasar <strong>{baseChar?.name}</strong> belum dimiliki. Skin tetap bisa dibeli & otomatis aktif begitu karakter didapat.
                  </span>
                </div>
              )}

              {/* Footer Action */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                <div className="flex items-center gap-1.5 font-mono text-xs">
                  {isSkinOwned ? (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-300">
                      <Layers className="h-3.5 w-3.5" />
                      Dimiliki di Koleksi
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-extrabold text-amber-300">
                      <Gem className="h-3.5 w-3.5" />
                      {skin.pricePrisms} Astral Prism
                    </span>
                  )}
                </div>

                {isSkinOwned ? (
                  <button
                    type="button"
                    onMouseEnter={playMenuHover}
                    onClick={() => handleToggleEquip(skin)}
                    className={`cursor-pointer rounded-lg px-4 py-2 font-display text-xs font-extrabold uppercase tracking-wider transition active:scale-95 ${
                      isEquipped
                        ? 'border border-amber-400/50 bg-[#0A0E17] text-amber-200 hover:bg-amber-500/15'
                        : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                    }`}
                  >
                    {isEquipped ? 'Unequip Skin' : 'Equip Skin'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onMouseEnter={playMenuHover}
                    onClick={() => handleBuy(skin)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 font-display text-xs font-extrabold uppercase tracking-wider transition active:scale-95 ${
                      astralPrisms >= skin.pricePrisms
                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                        : 'border border-white/10 bg-[#0A0E17] text-slate-400 hover:border-amber-400/40'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Beli Skin
                  </button>
                )}
              </div>
            </article>
          );
        })}
        </div>
      </div>
    </div>
  );
}
