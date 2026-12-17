import { useState } from 'react';
import {
  CheckCircle2,
  Gem,
  Info,
  Layers,
  Loader2,
  Plus,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { ELEMENTS, getCharacterById } from '../data/characters.js';
import { SKINS } from '../data/skins.js';
import { playSfx } from '../lib/sfx.js';
import { playCardSelect, playMenuHover } from '../utils/soundFx.js';
import CharacterArt from './CharacterArt.jsx';

export default function ShopScreen({
  player,
  isBuyingSkin = false,
  onBuySkin,
  onToggleEquipSkin,
  onOpenTopUp,
}) {
  const [previewModes, setPreviewModes] = useState({});
  const [pendingSkinId, setPendingSkinId] = useState(null);
  const [feedback, setFeedback] = useState({ tone: '', text: '' });

  const ownedCharacters = player?.ownedCharacters || [];
  const ownedSkins = player?.ownedSkins || [];
  const equippedSkins = player?.equippedSkins || {};
  const astralPrisms = player?.astralPrisms || 0;
  const isLocked = isBuyingSkin || pendingSkinId !== null;

  const handleBuy = async (skin) => {
    if (isLocked) return;
    setFeedback({ tone: '', text: '' });
    setPendingSkinId(skin.id);
    try {
      const res = await onBuySkin?.(skin.id);
      if (!res?.ok) {
        setFeedback({ tone: 'error', text: res?.error || 'Pembelian skin gagal.' });
        return;
      }
      playSfx('purchase');
      setFeedback({
        tone: 'success',
        text: `Berhasil membeli & menyimpan skin ${skin.name} untuk ${getCharacterById(skin.characterId)?.name}!`,
      });
    } finally {
      setPendingSkinId(null);
    }
  };

  const handleToggleEquip = async (skin) => {
    if (isLocked) return;
    setFeedback({ tone: '', text: '' });
    setPendingSkinId(skin.id);
    try {
      const res = await onToggleEquipSkin?.(skin.id);
      if (!res?.ok) {
        setFeedback({ tone: 'error', text: res?.error || 'Gagal mengganti skin.' });
        return;
      }
      playSfx('equip_success');
      setFeedback({
        tone: 'info',
        text: res.equipped
          ? `Skin ${skin.name} dipasang!`
          : `Skin ${skin.name} dilepas (kembali ke tampilan default).`,
      });
    } finally {
      setPendingSkinId(null);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-2.5 overflow-hidden [@media(max-height:500px)]:gap-1.5">
      {/* Clean Boutique Header */}
      <section className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 sm:p-4 [@media(max-height:500px)]:p-2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">
              Cosmetic Shop · Date A Live
            </p>
            <h2 className="font-display text-[20px] font-bold text-[var(--text-primary)]">
              Silent Night Christmas Edition
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[var(--bg-canvas)] px-3 py-1.5 text-[13px] font-semibold tabular-nums text-[var(--accent-gold)]">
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
            className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] bg-[var(--cta-bg)] px-3.5 py-1.5 font-display text-[13px] font-bold text-[var(--cta-text)] transition hover:opacity-90 active:scale-[0.97]"
          >
            <Plus className="h-3.5 w-3.5" />
            Top-Up
          </button>
        </div>
      </section>

      {feedback.text && (
        <div
          className={`shrink-0 rounded-[4px] px-3.5 py-2.5 text-[13px] font-medium ${
            feedback.tone === 'error'
              ? 'bg-[var(--accent-coral)]/12 text-[var(--accent-coral)]'
              : feedback.tone === 'success'
                ? 'bg-[var(--accent-sage)]/12 text-[var(--accent-sage)]'
                : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Scrollable Skin Grid */}
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        <div className="grid gap-3 pb-2 md:grid-cols-2">
          {SKINS.map((skin, idx) => {
            const baseChar = getCharacterById(skin.characterId);
            const el = ELEMENTS[baseChar?.element || 'ARC'];
            const isSkinOwned = ownedSkins.includes(skin.id);
            const isEquipped = equippedSkins[skin.characterId] === skin.id;
            const isCharOwned = ownedCharacters.includes(skin.characterId);
            const previewMode = previewModes[skin.id] || 'split';

            return (
              <article
                key={skin.id}
                style={{ '--stagger-i': idx }}
                className={`animate-stagger-item flex flex-col justify-between gap-3.5 rounded-[4px] p-4 transition ${
                  isEquipped
                    ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-gold)]'
                    : 'bg-[var(--bg-surface)]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-[3px] bg-[var(--accent-gold)]/12 px-2 py-0.5 text-[12px] font-semibold text-[var(--accent-gold)]">
                        {skin.edition}
                      </span>
                      <span
                        className={`rounded-[3px] px-2 py-0.5 text-[12px] font-semibold ${el.badgeClass}`}
                      >
                        {baseChar?.name}
                      </span>
                      {isEquipped && (
                        <span className="inline-flex items-center gap-1 rounded-[3px] bg-[#C8A97E] px-2 py-0.5 text-[11px] font-bold text-[#111317]">
                          <CheckCircle2 className="h-3 w-3" /> Terpasang
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 font-display text-[16px] font-bold text-[var(--text-primary)]">
                      {skin.name}
                    </h3>
                  </div>

                  {/* Preview Mode Switcher */}
                  <div className="inline-flex rounded-[4px] bg-[var(--bg-canvas)] p-0.5 text-[12px]">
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
                        className={`cursor-pointer rounded-[3px] px-2.5 py-1 font-semibold transition active:scale-[0.97] ${
                          previewMode === modeOpt.id
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {modeOpt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {previewMode === 'split' ? (
                  <div className="grid grid-cols-[1fr_1.78fr] gap-2.5">
                    <div className="relative aspect-square overflow-hidden rounded-[4px] bg-[#121316]">
                      <CharacterArt
                        src={skin.portraitUrl}
                        fallbackSrc={baseChar?.portrait}
                        alt={`${baseChar?.name} - ${skin.name} Portrait`}
                        name={baseChar?.name}
                        ambientColor={baseChar?.ambientColor}
                      />
                      <span className="absolute bottom-1.5 left-1.5 rounded-[3px] bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        Card 1:1
                      </span>
                    </div>
                    <div className="relative aspect-video self-center overflow-hidden rounded-[4px] bg-[#121316]">
                      <CharacterArt
                        src={skin.ultimateUrl}
                        fallbackSrc={baseChar?.ultimateArt}
                        alt={`${baseChar?.name} - ${skin.name} Ultimate`}
                        name={baseChar?.name}
                        ambientColor={baseChar?.ambientColor}
                        className="h-full w-full object-cover object-center"
                      />
                      <span className="absolute bottom-1.5 left-1.5 rounded-[3px] bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold text-[#C8A97E]">
                        Ult 16:9
                      </span>
                    </div>
                  </div>
                ) : previewMode === 'portrait' ? (
                  <div className="mx-auto w-full max-w-[240px]">
                    <div className="relative aspect-square overflow-hidden rounded-[4px] bg-[#121316]">
                      <CharacterArt
                        src={skin.portraitUrl}
                        fallbackSrc={baseChar?.portrait}
                        alt={`${baseChar?.name} - ${skin.name} Portrait`}
                        name={baseChar?.name}
                        ambientColor={baseChar?.ambientColor}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="relative aspect-video w-full overflow-hidden rounded-[4px] bg-[#121316]">
                    <CharacterArt
                      src={skin.ultimateUrl}
                      fallbackSrc={baseChar?.ultimateArt}
                      alt={`${baseChar?.name} - ${skin.name} Ultimate`}
                      name={baseChar?.name}
                      ambientColor={baseChar?.ambientColor}
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                )}

                <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {skin.desc}
                </p>

                {!isCharOwned && (
                  <div className="flex items-start gap-2 rounded-[4px] bg-[var(--bg-canvas)] px-3 py-2 text-[12.5px] text-[var(--accent-gold)]">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      Karakter dasar <strong>{baseChar?.name}</strong> belum dimiliki. Skin tetap bisa dikoleksi dan aktif otomatis setelah karakter didapat.
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="flex items-center gap-1.5 text-[13px] tabular-nums">
                    {isSkinOwned ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-sage)]">
                        <Layers className="h-3.5 w-3.5" />
                        Dimiliki
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-bold text-[var(--accent-gold)]">
                        <Gem className="h-3.5 w-3.5" />
                        {skin.pricePrisms} Prism
                      </span>
                    )}
                  </div>

                  {isSkinOwned ? (
                    <button
                      type="button"
                      disabled={isLocked}
                      onMouseEnter={playMenuHover}
                      onClick={() => handleToggleEquip(skin)}
                      className={`inline-flex items-center gap-1.5 rounded-[2px] px-4 py-2 font-display text-[13px] font-bold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-55 ${
                        isEquipped
                          ? 'cursor-pointer bg-[var(--bg-canvas)] text-[var(--accent-gold)] hover:opacity-85'
                          : 'cursor-pointer bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90'
                      }`}
                    >
                      {pendingSkinId === skin.id ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Memproses...
                        </>
                      ) : isEquipped ? (
                        'Lepas Skin'
                      ) : (
                        'Pasang Skin'
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isLocked}
                      onMouseEnter={playMenuHover}
                      onClick={() => handleBuy(skin)}
                      className={`inline-flex items-center gap-1.5 rounded-[2px] px-4 py-2 font-display text-[13px] font-bold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-55 ${
                        astralPrisms >= skin.pricePrisms
                          ? 'cursor-pointer bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90'
                          : 'cursor-pointer bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {pendingSkinId === skin.id ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Membeli...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5" /> Beli Skin
                        </>
                      )}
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
