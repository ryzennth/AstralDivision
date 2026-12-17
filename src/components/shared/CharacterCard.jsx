import { GripVertical, Info, Lock, Shirt } from 'lucide-react';
import { ELEMENTS, getCharacterObtainLabel } from '../../data/characters.js';
import { getSkinsForCharacter, resolveCharacterVisuals } from '../../data/skins.js';
import { playCardHover, playCardSelect } from '../../utils/soundFx.js';
import CharacterArt from '../CharacterArt.jsx';
import ClassBadge from './ClassBadge.jsx';

export default function CharacterCard({
  char,
  index = 0,
  isOwned = false,
  assignedSlotIdx = -1,
  equippedSkins = {},
  selectionLocked = false,
  compact54 = true,
  onStartPointerDrag,
  onToggleSelect,
  onOpenDetail,
  onOpenSkinPicker,
}) {
  const el = ELEMENTS[char.element] || ELEMENTS.PUR;
  const charSkins = getSkinsForCharacter(char.id);
  const hasSkins = charSkins.length > 0;
  const visuals = resolveCharacterVisuals(char, isOwned ? equippedSkins : {});
  const obtainLabel = getCharacterObtainLabel(char);
  const isLimited = char.pool === 'limited';
  const isEquippedInTeam = assignedSlotIdx !== -1;

  return (
    <div
      style={{ '--stagger-i': index }}
      onMouseEnter={() => {
        if (isOwned && !selectionLocked) playCardHover();
      }}
      onPointerDown={
        isOwned && !selectionLocked && onStartPointerDrag
          ? (e) =>
              onStartPointerDrag(e, {
                source: 'collection',
                charId: char.id,
                touchMode: e.pointerType === 'mouse' ? 'instant' : 'hold',
              })
          : undefined
      }
      onDragStart={(e) => e.preventDefault()}
      onContextMenu={(e) => {
        if (isOwned && !selectionLocked) e.preventDefault();
      }}
      onClick={() => onToggleSelect?.(char.id)}
      className={`animate-stagger-item roster-no-select select-none relative flex flex-col justify-between rounded-[2px] border border-[var(--border-subtle)] p-2 text-left transition ${
        isEquippedInTeam
          ? 'cursor-pointer bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-astral)]'
          : !isOwned
            ? 'cursor-default bg-[var(--bg-canvas)] opacity-80'
            : selectionLocked
              ? 'cursor-not-allowed bg-[var(--bg-surface)] opacity-55'
              : 'cursor-pointer bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]'
      }`}
    >
      <div className="space-y-1.5">
        {/* Top Metadata & Quick Actions */}
        <div className="flex items-center justify-between gap-1">
          <div className="flex min-w-0 items-center gap-1">
            <ClassBadge character={char} size="xs" />
            <span
              className={`shrink-0 rounded-[2px] px-1 py-0.5 text-[9px] font-bold leading-none ${el.badgeClass}`}
            >
              {char.element}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {onOpenDetail && (
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  playCardSelect();
                  onOpenDetail(char);
                }}
                title={`Detail ${char.name}`}
                aria-label={`Detail ${char.name}`}
                className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-[2px] bg-[var(--bg-canvas)] text-[var(--text-secondary)] transition hover:bg-[var(--accent-astral)] hover:text-white active:scale-[0.95]"
              >
                <Info className="h-3 w-3" />
              </button>
            )}

            {hasSkins && onOpenSkinPicker && (
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  playCardSelect();
                  onOpenSkinPicker(char);
                }}
                title="Pilih / Ganti Skin"
                aria-label={`Pilih Skin ${char.name}`}
                className={`inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-[2px] transition active:scale-[0.95] ${
                  visuals.isAltSkin
                    ? 'bg-[var(--accent-gold)]/20 text-[var(--accent-gold)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Shirt className="h-3 w-3" />
              </button>
            )}

            {isOwned && !selectionLocked && onStartPointerDrag && (
              <span
                onPointerDown={(e) =>
                  onStartPointerDrag(e, {
                    source: 'collection',
                    charId: char.id,
                    touchMode: 'instant',
                  })
                }
                onDragStart={(e) => e.preventDefault()}
                onClick={(e) => e.stopPropagation()}
                title="Seret ke Formasi Lineup"
                className="touch-none select-none inline-flex h-5 w-5 cursor-grab items-center justify-center rounded-[2px] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:cursor-grabbing"
              >
                <GripVertical className="h-3 w-3" />
              </span>
            )}
          </div>
        </div>

        {/* Portrait: Compact 5:4 on Desktop md+ (square on tiny mobile if needed, or clean 5:4) */}
        <div
          className={`relative w-full overflow-hidden rounded-[2px] bg-[#111317] ${
            compact54 ? 'aspect-[5/4]' : 'aspect-square'
          }`}
        >
          <CharacterArt
            src={visuals.portrait}
            fallbackSrc={visuals.fallbackPortrait}
            alt={char.name}
            name={char.name}
            ambientColor={char.ambientColor}
            className={`h-full w-full object-cover object-top ${
              !isOwned ? 'grayscale brightness-75' : ''
            }`}
          />

          <span
            className={`absolute left-1 top-1 rounded-[2px] px-1 py-0.5 text-[9px] font-bold leading-none ${
              isLimited
                ? 'bg-[#C8A97E] text-[#111317]'
                : 'bg-[#181B21]/85 text-[#ECEEF2]'
            }`}
          >
            {isLimited ? 'S-Lim' : 'S-Std'}
          </span>

          {isEquippedInTeam && (
            <span className="absolute bottom-7 left-1 rounded-[2px] bg-[#0184FF] px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums text-white">
              Slot 0{assignedSlotIdx + 1}
            </span>
          )}

          {visuals.isAltSkin && isOwned && (
            <span className="absolute right-1 top-1 rounded-[2px] bg-[#C8A97E] px-1 py-0.5 text-[9px] font-bold leading-none text-[#111317]">
              Alt
            </span>
          )}

          {!isOwned && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-[#111317]/72 p-1.5 text-center">
              <span className="inline-flex items-center gap-1 rounded-[2px] bg-[#181B21] px-1.5 py-0.5 text-[10px] font-bold text-[#C8A97E]">
                <Lock className="h-2.5 w-2.5" /> Terkunci
              </span>
              <span className="text-[9.5px] leading-tight text-[#ECEEF2]/90">
                {obtainLabel}
              </span>
            </div>
          )}

          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 px-1.5 py-1"
            style={{
              background:
                'linear-gradient(180deg, transparent 0%, rgba(12,14,18,0.92) 100%)',
            }}
          >
            <p className="truncate font-display text-[12.5px] font-bold leading-tight text-white">
              {char.name}
            </p>
            <p className="truncate text-[10px] leading-tight text-white/70">
              {visuals.skin ? visuals.skin.name : char.title}
            </p>
          </div>
        </div>

        {/* Compact Stats Strip */}
        <div className="grid grid-cols-3 gap-1 rounded-[2px] bg-[var(--bg-canvas)] px-1 py-1 text-center text-[11px] tabular-nums">
          <div>
            <span className="block text-[9px] text-[var(--text-secondary)]">HP</span>
            <span className="font-bold text-[var(--accent-sage)]">{char.maxHp}</span>
          </div>
          <div>
            <span className="block text-[9px] text-[var(--text-secondary)]">ATK</span>
            <span className="font-bold text-[var(--accent-gold)]">{char.baseAtk}</span>
          </div>
          <div>
            <span className="block text-[9px] text-[var(--text-secondary)]">SPD</span>
            <span className="font-bold text-[var(--accent-astral)]">{char.speed}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
