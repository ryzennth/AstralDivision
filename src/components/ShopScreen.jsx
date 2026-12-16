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
  const [previewModes, setPreviewModes] = useState({});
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
      {/* Sticky Boutique Header */}
      <section className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#111622] p-3.5 sm:p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#F59E0B]">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#F59E0B]">
              Cosmetic Boutique · Date A Live
            </p>
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">
              Silent Night Christmas Edition
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#090C12] px-3 py-1.5 font-mono text-xs font-bold tabular-nums text-[#F59E0B]">
            <Gem className="h-3.5 w-3.5" />
            {astralPrisms.toLocaleString()} Prism
          </span>
          <button
            type="button"
            onMouseEnter={playMenuHover}
            onClick={() => {
              playCardSelect();
              onOpenTopUp?.();
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#0184FF] px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#1a92ff]"
          >
            <Plus className="h-3.5 w-3.5" />
            Top-Up
          </button>
        </div>
      </section>

      {feedback.text && (
        <div
          className={`shrink-0 rounded-xl border px-3.5 py-2.5 font-mono text-xs ${
            feedback.tone === 'error'
              ? 'border-rose-500/40 bg-rose-950/35 text-rose-200'
              : feedback.tone === 'success'
                ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-200'
                : 'border-[#0184FF]/40 bg-[#182030] text-sky-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Scrollable Skin Grid */}
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        <div className="grid gap-3.5 pb-2 lg:grid-cols-2">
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
                className={`flex flex-col justify-between gap-3.5 rounded-2xl border p-4 transition ${
                  isEquipped
                    ? 'border-[#F59E0B]/65 bg-[#182030]'
                    : 'border-white/[0.08] bg-[#111622]'
                }`}
              >
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#F59E0B]">
                        {skin.edition}
                      </span>
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${el.badgeClass}`}
                      >
                        {baseChar?.name}
                      </span>
                      {isEquipped && (
                        <span className="inline-flex items-center gap-1 rounded bg-[#F59E0B] px-1.5 py-0.5 font-mono text-[9px] font-black text-slate-950">
                          <CheckCircle2 className="h-2.5 w-2.5" /> EQUIPPED
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-bold text-white sm:text-lg">
                      {skin.name}
                    </h3>
                  </div>

                  {/* Preview Mode Switcher */}
                  <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#090C12] p-0.5 font-mono text-[10px]">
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
                            ? 'bg-[#0184FF]/20 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {modeOpt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Preview Stage */}
                {previewMode === 'split' ? (
                  <div className="grid grid-cols-[1fr_1.78fr] gap-2.5">
                    <div className="relative aspect-square overflow-hidden rounded-xl border border-white/[0.08] bg-[#090C12]">
                      <CharacterArt
                        src={skin.portraitUrl}
                        fallbackSrc={baseChar?.portrait}
                        alt={`${baseChar?.name} - ${skin.name} Portrait`}
                        name={baseChar?.name}
                        ambientColor={baseChar?.ambientColor}
                      />
                      <span className="absolute bottom-1 left-1 rounded bg-[#090C12]/85 px-1.5 py-0.5 font-mono text-[8px] font-bold text-sky-200">
                        CARD 1:1
                      </span>
                    </div>
                    <div className="relative aspect-video self-center overflow-hidden rounded-xl border border-white/[0.08] bg-[#090C12]">
                      <CharacterArt
                        src={skin.ultimateUrl}
                        fallbackSrc={baseChar?.ultimateArt}
                        alt={`${baseChar?.name} - ${skin.name} Ultimate`}
                        name={baseChar?.name}
                        ambientColor={baseChar?.ambientColor}
                        className="h-full w-full object-cover object-center"
                      />
                      <span className="absolute bottom-1 left-1 rounded bg-[#090C12]/85 px-1.5 py-0.5 font-mono text-[8px] font-bold text-[#F59E0B]">
                        ULT 16:9
                      </span>
                    </div>
                  </div>
                ) : previewMode === 'portrait' ? (
                  <div className="mx-auto w-full max-w-[240px]">
                    <div className="relative aspect-square overflow-hidden rounded-xl border border-white/[0.08] bg-[#090C12]">
                      <CharacterArt
                        src={skin.portraitUrl}
                        fallbackSrc={baseChar?.portrait}
                        alt={`${baseChar?.name} - ${skin.name} Portrait`}
                        name={baseChar?.name}
                        ambientColor={baseChar?.ambientColor}
                      />
                      <span className="absolute bottom-2 left-2 rounded bg-[#090C12]/85 px-2 py-0.5 font-mono text-[9px] font-bold text-sky-200">
                        CARD PORTRAIT (1:1)
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#090C12]">
                    <CharacterArt
                      src={skin.ultimateUrl}
                      fallbackSrc={baseChar?.ultimateArt}
                      alt={`${baseChar?.name} - ${skin.name} Ultimate`}
                      name={baseChar?.name}
                      ambientColor={baseChar?.ambientColor}
                      className="h-full w-full object-cover object-center"
                    />
                    <span className="absolute bottom-2 left-2 rounded bg-[#090C12]/85 px-2 py-0.5 font-mono text-[9px] font-bold text-[#F59E0B]">
                      ULTIMATE CUT-IN (16:9)
                    </span>
                  </div>
                )}

                <p className="text-xs leading-relaxed text-slate-300">
                  {skin.desc}
                </p>

                {!isCharOwned && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#F59E0B]/25 bg-[#090C12] px-3 py-2 font-mono text-[10.5px] text-amber-200/90">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                    <span>
                      Karakter dasar <strong>{baseChar?.name}</strong> belum dimiliki. Skin tetap bisa dikoleksi dan aktif otomatis setelah karakter didapat.
                    </span>
                  </div>
                )}

                {/* Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
                  <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
                    {isSkinOwned ? (
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-300">
                        <Layers className="h-3.5 w-3.5" />
                        Dimiliki
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-extrabold text-[#F59E0B]">
                        <Gem className="h-3.5 w-3.5" />
                        {skin.pricePrisms} Prism
                      </span>
                    )}
                  </div>

                  {isSkinOwned ? (
                    <button
                      type="button"
                      onMouseEnter={playMenuHover}
                      onClick={() => handleToggleEquip(skin)}
                      className={`cursor-pointer rounded-xl px-4 py-2 font-display text-xs font-bold uppercase tracking-wider transition active:scale-95 ${
                        isEquipped
                          ? 'border border-[#F59E0B]/50 bg-[#090C12] text-[#F59E0B] hover:bg-[#F59E0B]/10'
                          : 'bg-[#0184FF] text-white hover:bg-[#1a92ff]'
                      }`}
                    >
                      {isEquipped ? 'Unequip' : 'Equip Skin'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onMouseEnter={playMenuHover}
                      onClick={() => handleBuy(skin)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 font-display text-xs font-bold uppercase tracking-wider transition active:scale-95 ${
                        astralPrisms >= skin.pricePrisms
                          ? 'bg-[#F59E0B] text-slate-950 hover:bg-amber-400'
                          : 'border border-white/[0.08] bg-[#090C12] text-slate-400 hover:border-[#F59E0B]/40'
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
