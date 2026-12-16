import { useEffect, useRef, useState } from 'react';
import {
  BookmarkCheck,
  Check,
  CheckCircle2,
  Edit3,
  GripVertical,
  Lock,
  Save,
  Shirt,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CHARACTERS,
  CHARACTER_FACTIONS,
  ELEMENTS,
  getCharacterById,
  getCharacterFaction,
  getCharacterObtainLabel,
} from '../data/characters.js';
import { getSkinsForCharacter, resolveCharacterVisuals } from '../data/skins.js';
import {
  playCardDrop,
  playCardHover,
  playCardSelect,
  playMenuHover,
} from '../utils/soundFx.js';
import CharacterArt from './CharacterArt.jsx';

function buildFixedSlots(selectedIds = []) {
  const slots = [null, null, null, null];
  const unique = Array.from(new Set((selectedIds || []).filter(Boolean))).slice(0, 4);
  unique.forEach((id, idx) => {
    slots[idx] = id;
  });
  return slots;
}

export default function RosterBuilder({
  selectedIds = [],
  ownedCharacters = [],
  equippedSkins = {},
  ownedSkins = [],
  teamPresets = [],
  selectionLocked = false,
  compactCards = false,
  onChangeSelectedIds,
  onSelectSkin,
  onSavePreset,
  onGoToShop,
  headerActions = null,
}) {
  const [slots, setSlots] = useState(() => buildFixedSlots(selectedIds));
  const [factionFilter, setFactionFilter] = useState('all');
  const [activePresetIdx, setActivePresetIdx] = useState(0);
  const [renamingPresetIdx, setRenamingPresetIdx] = useState(null);
  const [renameInput, setRenameInput] = useState('');
  const [presetFeedback, setPresetFeedback] = useState('');

  // Skin picker popover/modal
  const [skinPickerChar, setSkinPickerChar] = useState(null);

  // Pointer drag state (collection -> slot, slot -> slot swap, slot -> outside unequip)
  const [pointerDrag, setPointerDrag] = useState(null);
  const [hoveredSlotIdx, setHoveredSlotIdx] = useState(null);
  const pointerCleanupRef = useRef(null);
  const slotsRef = useRef(slots);
  slotsRef.current = slots;

  // Keep slots synced when external selectedIds changes (e.g. Random Squad / Reset)
  useEffect(() => {
    const incoming = (selectedIds || []).filter(Boolean);
    const currentCompact = slotsRef.current.filter(Boolean);
    const same =
      incoming.length === currentCompact.length &&
      incoming.every((id, i) => id === currentCompact[i]);
    if (!same) {
      setSlots(buildFixedSlots(incoming));
    }
  }, [selectedIds]);

  useEffect(() => {
    return () => {
      pointerCleanupRef.current?.();
    };
  }, []);

  const commitSlots = (nextSlots) => {
    setSlots(nextSlots);
    onChangeSelectedIds?.(nextSlots.filter(Boolean));
  };

  const visibleRoster = CHARACTERS.filter((char) => {
    const unlockedOrActive =
      char.isAvailable !== false || ownedCharacters.includes(char.id);
    if (!unlockedOrActive) return false;
    if (factionFilter === 'all') return true;
    return getCharacterFaction(char) === factionFilter;
  });

  const findSlotIndexAtPoint = (clientX, clientY) => {
    const els = document.querySelectorAll('[data-roster-drop-slot]');
    for (const el of els) {
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        const idx = Number(el.getAttribute('data-roster-drop-slot'));
        return Number.isInteger(idx) ? idx : null;
      }
    }
    return null;
  };

  const startPointerDrag = (e, { source, charId, fromSlotIdx = null }) => {
    if (selectionLocked || !charId || (e.pointerType === 'mouse' && e.button !== 0)) {
      return;
    }
    e.stopPropagation();
    pointerCleanupRef.current?.();

    const startX = e.clientX;
    const startY = e.clientY;
    let hasDragged = false;

    const handleMove = (moveEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      if (!hasDragged && Math.hypot(dx, dy) < 8) return;
      hasDragged = true;

      setPointerDrag({
        isDragging: true,
        source,
        charId,
        fromSlotIdx,
        x: moveEvent.clientX,
        y: moveEvent.clientY,
      });
      setHoveredSlotIdx(findSlotIndexAtPoint(moveEvent.clientX, moveEvent.clientY));
    };

    const finish = (upEvent, cancelled = false) => {
      pointerCleanupRef.current?.();
      pointerCleanupRef.current = null;
      setPointerDrag(null);
      setHoveredSlotIdx(null);

      if (cancelled || !hasDragged) return;

      const targetSlot = findSlotIndexAtPoint(upEvent.clientX, upEvent.clientY);
      const curr = [...slotsRef.current];

      if (targetSlot !== null && targetSlot >= 0 && targetSlot < 4) {
        if (source === 'slot' && fromSlotIdx !== null) {
          if (targetSlot !== fromSlotIdx) {
            const temp = curr[targetSlot];
            curr[targetSlot] = curr[fromSlotIdx];
            curr[fromSlotIdx] = temp;
            playCardDrop();
            commitSlots(curr);
          }
        } else if (source === 'collection') {
          const existingIdx = curr.indexOf(charId);
          if (existingIdx === targetSlot) return;
          if (existingIdx !== -1) {
            const temp = curr[targetSlot];
            curr[targetSlot] = charId;
            curr[existingIdx] = temp;
          } else {
            curr[targetSlot] = charId;
          }
          playCardDrop();
          commitSlots(curr);
        }
      } else if (source === 'slot' && fromSlotIdx !== null) {
        // Seret keluar dari slot untuk melepas karakter
        curr[fromSlotIdx] = null;
        playCardSelect();
        commitSlots(curr);
      }
    };

    const onUp = (ev) => finish(ev, false);
    const onCancel = (ev) => finish(ev, true);
    window.addEventListener('pointermove', onMoveHandler);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);

    function onMoveHandler(ev) {
      handleMove(ev);
    }

    pointerCleanupRef.current = () => {
      window.removeEventListener('pointermove', onMoveHandler);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  };

  const handleToggleCollectionChar = (charId) => {
    if (selectionLocked || !ownedCharacters.includes(charId)) return;
    playCardSelect();
    const curr = [...slots];
    const existingIdx = curr.indexOf(charId);
    if (existingIdx !== -1) {
      curr[existingIdx] = null;
      commitSlots(curr);
      return;
    }
    const emptyIdx = curr.indexOf(null);
    if (emptyIdx !== -1) {
      curr[emptyIdx] = charId;
      commitSlots(curr);
    }
  };

  const handleUnequipSlot = (slotIdx) => {
    if (selectionLocked) return;
    if (!slots[slotIdx]) return;
    playCardSelect();
    const next = [...slots];
    next[slotIdx] = null;
    commitSlots(next);
  };

  const handleSelectPreset = (idx) => {
    if (selectionLocked) return;
    playCardSelect();
    setActivePresetIdx(idx);
    const preset = teamPresets[idx];
    if (preset && Array.isArray(preset.ids) && preset.ids.length > 0) {
      commitSlots(buildFixedSlots(preset.ids));
      setPresetFeedback(`Preset "${preset.name}" diterapkan.`);
    } else {
      setPresetFeedback(`Preset ${idx + 1} kosong — atur 4 slot lalu tekan Simpan.`);
    }
  };

  const handleSaveCurrentToPreset = () => {
    const compact = slots.filter(Boolean);
    if (compact.length === 0) return;
    playCardDrop();
    const currentPreset = teamPresets[activePresetIdx];
    onSavePreset?.(activePresetIdx, {
      name: currentPreset?.name || `Preset ${activePresetIdx + 1}`,
      ids: compact,
    });
    setPresetFeedback(
      `Tim (${compact.length}/4) disimpan ke "${currentPreset?.name || `Preset ${activePresetIdx + 1}`}".`
    );
  };

  const handleConfirmRename = (idx) => {
    const clean = renameInput.trim();
    if (clean) {
      playCardSelect();
      onSavePreset?.(idx, { name: clean });
    }
    setRenamingPresetIdx(null);
    setRenameInput('');
  };

  const draggingChar = pointerDrag?.charId ? getCharacterById(pointerDrag.charId) : null;
  const draggingVisuals = draggingChar
    ? resolveCharacterVisuals(draggingChar, equippedSkins)
    : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden">
      {/* STICKY TOP CONTROL PANEL: Team Presets + 4 Formation Slots + Faction Filter */}
      <div className="shrink-0 space-y-2 rounded-xl border border-white/10 bg-[#111827] p-2.5 sm:p-3.5">
        {/* Row 1: Team Presets (3 Slots) + Optional Header Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-0.5 hidden font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:inline">
              Preset:
            </span>
            {[0, 1, 2].map((idx) => {
              const preset = teamPresets[idx] || {
                id: `preset_${idx + 1}`,
                name: `Preset ${idx + 1}`,
                ids: [],
              };
              const isSelected = activePresetIdx === idx;
              const isRenaming = renamingPresetIdx === idx;

              if (isRenaming) {
                return (
                  <form
                    key={preset.id}
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleConfirmRename(idx);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-cyan-400 bg-[#0A0E17] px-1.5 py-0.5"
                  >
                    <input
                      type="text"
                      maxLength={18}
                      autoFocus
                      value={renameInput}
                      onChange={(e) => setRenameInput(e.target.value)}
                      className="w-20 bg-transparent font-mono text-[10.5px] text-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="cursor-pointer text-emerald-400 hover:text-emerald-300"
                      aria-label="Simpan Nama Preset"
                    >
                      <Check className="h-3 w-3" />
                    </button>
                  </form>
                );
              }

              return (
                <div
                  key={preset.id}
                  className={`inline-flex items-center rounded-md border transition ${
                    isSelected
                      ? 'border-amber-400/70 bg-amber-500/15 text-amber-200'
                      : 'border-white/10 bg-[#0A0E17] text-slate-300 hover:border-white/25'
                  }`}
                >
                  <button
                    type="button"
                    disabled={selectionLocked}
                    onClick={() => handleSelectPreset(idx)}
                    className="cursor-pointer px-2 py-1 font-mono text-[10.5px] font-bold"
                  >
                    {preset.name}
                    <span className="ml-1 text-[9px] text-slate-400">
                      ({preset.ids?.length || 0}/4)
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={selectionLocked}
                    onClick={() => {
                      setActivePresetIdx(idx);
                      setRenamingPresetIdx(idx);
                      setRenameInput(preset.name);
                    }}
                    title="Ubah Nama Preset"
                    className="cursor-pointer border-l border-white/10 px-1.5 py-1 text-slate-400 hover:text-white"
                  >
                    <Edit3 className="h-2.5 w-2.5" />
                  </button>
                </div>
              );
            })}

            <button
              type="button"
              disabled={selectionLocked || slots.filter(Boolean).length === 0}
              onClick={handleSaveCurrentToPreset}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-1 font-mono text-[10.5px] font-bold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-45"
            >
              <Save className="h-3 w-3" />
              <span>Simpan ke Preset</span>
            </button>
          </div>

          {headerActions}
        </div>

        {presetFeedback && (
          <p className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-300">
            <BookmarkCheck className="h-3 w-3" />
            {presetFeedback}
          </p>
        )}

        {/* Row 2: 4 Formation Slots (Sticky + Pointer Drag & Drop) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between font-mono text-[9.5px] text-slate-400">
            <span>
              FORMASI AKTIF ({slots.filter(Boolean).length}/4) • Seret kartu masuk / antar slot untuk tukar posisi
            </span>
            {pointerDrag?.isDragging &&
              pointerDrag.source === 'slot' &&
              hoveredSlotIdx === null && (
                <span className="font-bold text-rose-300">
                  Lepas di luar slot untuk mengeluarkan
                </span>
              )}
          </div>

          <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
            {slots.map((charId, slotIdx) => {
              const char = charId ? getCharacterById(charId) : null;
              const visuals = char ? resolveCharacterVisuals(char, equippedSkins) : null;
              const el = char ? ELEMENTS[char.element] : null;
              const isDropHighlight =
                pointerDrag?.isDragging && hoveredSlotIdx === slotIdx;

              return (
                <div
                  key={`formation-slot-${slotIdx}`}
                  data-roster-drop-slot={slotIdx}
                  onPointerDown={
                    char && !selectionLocked
                      ? (e) => startPointerDrag(e, { source: 'slot', charId, fromSlotIdx: slotIdx })
                      : undefined
                  }
                  className={`relative flex items-center gap-1.5 rounded-lg border p-1.5 transition sm:p-2 ${
                    char ? 'touch-none select-none' : ''
                  } ${
                    isDropHighlight
                      ? 'border-cyan-300 bg-cyan-950/45 ring-2 ring-cyan-400/55 scale-[1.01]'
                      : char
                        ? selectionLocked
                          ? 'border-emerald-400/50 bg-[#0A0E17]'
                          : 'cursor-grab border-amber-400/55 bg-[#0A0E17] hover:border-amber-300 active:cursor-grabbing'
                        : 'border-dashed border-white/15 bg-[#0A0E17]/60'
                  }`}
                >
                  {char && visuals ? (
                    <>
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded border border-white/15 sm:h-12 sm:w-12">
                        <CharacterArt
                          src={visuals.portrait}
                          fallbackSrc={visuals.fallbackPortrait}
                          alt={char.name}
                          name={char.name}
                          ambientColor={char.ambientColor}
                        />
                        {visuals.isAltSkin && (
                          <span className="absolute bottom-0 left-0 rounded-tr bg-rose-500/90 px-1 font-mono text-[6.5px] font-black text-white">
                            SKIN
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="font-mono text-[8.5px] font-bold text-amber-300">
                            #{slotIdx + 1}
                          </span>
                          <span
                            className={`hidden rounded border px-1 font-mono text-[7px] font-bold sm:inline ${el.badgeClass}`}
                          >
                            {char.element}
                          </span>
                        </div>
                        <p className="truncate font-display text-[10.5px] font-bold text-white sm:text-xs">
                          {char.name}
                        </p>
                      </div>
                      {!selectionLocked && (
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUnequipSlot(slotIdx);
                          }}
                          title="Keluarkan dari Slot"
                          className="shrink-0 cursor-pointer rounded border border-white/10 bg-[#111827] p-0.5 text-slate-400 hover:border-rose-500/40 hover:text-rose-300 sm:p-1"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="flex h-10 w-full flex-col items-center justify-center text-center sm:h-12">
                      <span className="font-mono text-[9px] font-bold text-slate-500">
                        SLOT #{slotIdx + 1}
                      </span>
                      <span className="hidden font-mono text-[8px] text-slate-600 sm:inline">
                        {isDropHighlight ? 'Lepas di sini' : 'Seret / Ketuk'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Row 3: Faction / Series Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
          <div className="flex flex-wrap gap-1.5">
            {CHARACTER_FACTIONS.map((fac) => {
              const active = factionFilter === fac.id;
              return (
                <button
                  key={fac.id}
                  type="button"
                  onClick={() => {
                    playCardSelect();
                    setFactionFilter(fac.id);
                  }}
                  className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[10px] font-bold transition sm:text-[11px] ${
                    active
                      ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                      : 'border-white/10 bg-[#0A0E17] text-slate-400 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {fac.label}
                </button>
              );
            })}
          </div>
          <span className="font-mono text-[10px] text-slate-400">
            {visibleRoster.length} Karakter
          </span>
        </div>
      </div>

      {/* SCROLLABLE COLLECTION GRID */}
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        <div
          className={`grid gap-2 pb-2 sm:gap-3 ${
            compactCards
              ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
              : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
          }`}
        >
          {visibleRoster.map((char) => {
            const isOwned = ownedCharacters.includes(char.id);
            const assignedSlotIdx = slots.indexOf(char.id);
            const isEquippedInTeam = assignedSlotIdx !== -1;
            const el = ELEMENTS[char.element];
            const charSkins = getSkinsForCharacter(char.id);
            const hasSkins = charSkins.length > 0;
            const visuals = resolveCharacterVisuals(char, isOwned ? equippedSkins : {});
            const obtainLabel = getCharacterObtainLabel(char);

            return (
              <div
                key={char.id}
                onMouseEnter={() => {
                  if (isOwned && !selectionLocked) playCardHover();
                }}
                onPointerDown={
                  isOwned && !selectionLocked
                    ? (e) => {
                        if (e.pointerType === 'mouse') {
                          startPointerDrag(e, { source: 'collection', charId: char.id });
                        }
                      }
                    : undefined
                }
                onClick={() => handleToggleCollectionChar(char.id)}
                className={`relative flex flex-col justify-between rounded-xl border p-2.5 text-left transition ${
                  isEquippedInTeam
                    ? 'cursor-pointer border-amber-400 bg-[#171F31]'
                    : !isOwned
                      ? 'cursor-not-allowed border-white/5 bg-[#0A0E17]/75 opacity-75'
                      : selectionLocked
                        ? 'cursor-not-allowed border-white/10 bg-[#111827] opacity-55'
                        : 'cursor-pointer border-white/10 bg-[#111827] hover:border-cyan-400/50'
                }`}
              >
                <div className="space-y-2">
                  {/* Top Bar: Element / Origin / Skin Wardrobe / Drag Handle */}
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex min-w-0 items-center gap-1">
                      <span
                        className={`shrink-0 rounded border px-1 py-0 font-mono text-[8.5px] font-bold ${el.badgeClass}`}
                      >
                        {char.element}
                      </span>
                      {char.pool === 'limited' && (
                        <span className="truncate rounded border border-amber-400/35 bg-amber-500/10 px-1 py-0 font-mono text-[8px] font-bold text-amber-300">
                          S-LTD
                        </span>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {hasSkins && (
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            playCardSelect();
                            setSkinPickerChar(char);
                          }}
                          title="Pilih / Ganti Skin"
                          className={`inline-flex cursor-pointer items-center gap-0.5 rounded border px-1.5 py-0.5 font-mono text-[8.5px] font-bold transition ${
                            visuals.isAltSkin
                              ? 'border-rose-400/60 bg-rose-500/20 text-rose-200'
                              : 'border-white/15 bg-[#0A0E17] text-slate-300 hover:border-cyan-400/60 hover:text-cyan-200'
                          }`}
                        >
                          <Shirt className="h-3 w-3" />
                          <span className="hidden sm:inline">Skin</span>
                        </button>
                      )}
                      {isOwned && !selectionLocked && (
                        <span
                          onPointerDown={(e) =>
                            startPointerDrag(e, { source: 'collection', charId: char.id })
                          }
                          onClick={(e) => e.stopPropagation()}
                          title="Seret ke Formasi"
                          className="touch-none inline-flex cursor-grab items-center rounded border border-white/10 bg-[#0A0E17] p-0.5 text-slate-400 hover:border-cyan-400/50 hover:text-cyan-200 active:cursor-grabbing"
                        >
                          <GripVertical className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 1:1 Portrait */}
                  <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-white/10 bg-[#0A0E17]">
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
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />

                    {isEquippedInTeam && (
                      <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-0.5 rounded bg-amber-400 px-1.5 py-0.5 font-mono text-[8px] font-black text-slate-950">
                        <CheckCircle2 className="h-2.5 w-2.5" /> SLOT #{assignedSlotIdx + 1}
                      </span>
                    )}

                    {visuals.isAltSkin && isOwned && (
                      <span className="absolute right-1.5 top-1.5 rounded bg-rose-500/90 px-1.5 py-0.5 font-mono text-[7.5px] font-black text-white">
                        ALT SKIN
                      </span>
                    )}

                    {!isOwned && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/60 p-1.5 text-center">
                        <span className="inline-flex items-center gap-1 rounded border border-amber-400/50 bg-[#0A0E17]/95 px-2 py-0.5 font-mono text-[8.5px] font-bold text-amber-300">
                          <Lock className="h-2.5 w-2.5" /> TERKUNCI
                        </span>
                        <span className="font-mono text-[8px] text-slate-200">
                          {obtainLabel}
                        </span>
                      </div>
                    )}

                    <div className="pointer-events-none absolute inset-x-2 bottom-1.5">
                      <p className="truncate font-display text-xs font-bold text-white sm:text-sm">
                        {char.name}
                      </p>
                      <p className="truncate font-mono text-[8.5px] text-slate-300">
                        {visuals.skin ? visuals.skin.name : char.title}
                      </p>
                    </div>
                  </div>

                  {/* Stats Strip */}
                  <div className="grid grid-cols-3 gap-1 rounded border border-white/10 bg-[#0A0E17] p-1 text-center font-mono text-[9.5px]">
                    <div>
                      <span className="block text-[7.5px] text-slate-500">HP</span>
                      <span className="font-bold text-emerald-300">{char.maxHp}</span>
                    </div>
                    <div>
                      <span className="block text-[7.5px] text-slate-500">ATK</span>
                      <span className="font-bold text-amber-300">{char.baseAtk}</span>
                    </div>
                    <div>
                      <span className="block text-[7.5px] text-slate-500">SPD</span>
                      <span className="font-bold text-cyan-300">{char.speed}</span>
                    </div>
                  </div>

                  {!compactCards && (
                    <div className="space-y-1 text-[10px] leading-snug text-slate-300">
                      <p className="line-clamp-2">
                        <span className="font-mono font-bold text-cyan-300">PASIF:</span>{' '}
                        {char.passiveDesc}
                      </p>
                      <p className="line-clamp-2">
                        <span className="font-mono font-bold text-amber-300">ULT:</span>{' '}
                        {char.ultimate.name}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating Drag Ghost */}
      {pointerDrag?.isDragging && draggingChar && draggingVisuals && (
        <div
          className="pointer-events-none fixed left-0 top-0 z-[70] flex w-36 items-center gap-2 rounded-lg border-2 border-cyan-400 bg-[#0A0E17]/95 p-1.5 shadow-2xl"
          style={{
            transform: `translate3d(${pointerDrag.x - 72}px, ${pointerDrag.y - 28}px, 0)`,
          }}
        >
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded border border-white/15">
            <CharacterArt
              src={draggingVisuals.portrait}
              fallbackSrc={draggingVisuals.fallbackPortrait}
              alt={draggingChar.name}
              name={draggingChar.name}
              ambientColor={draggingChar.ambientColor}
            />
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-xs font-bold text-white">
              {draggingChar.name}
            </p>
            <p className="font-mono text-[8.5px] text-cyan-300">
              {hoveredSlotIdx !== null ? `Masuk Slot #${hoveredSlotIdx + 1}` : 'Seret ke Slot'}
            </p>
          </div>
        </div>
      )}

      {/* Quick Inline Skin Selector Modal */}
      {skinPickerChar && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-xs"
          onClick={() => setSkinPickerChar(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-xl border border-white/15 bg-[#0A0E17] shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-white/10 bg-[#111827] px-4 py-3">
              <div className="flex items-center gap-2">
                <Shirt className="h-4 w-4 text-cyan-300" />
                <div>
                  <p className="font-mono text-[9.5px] font-bold uppercase tracking-widest text-cyan-400">
                    // WARDROBE SKIN SELECTOR
                  </p>
                  <h3 className="font-display text-base font-bold text-white">
                    {skinPickerChar.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSkinPickerChar(null)}
                className="cursor-pointer rounded-lg border border-white/10 bg-[#0A0E17] p-1.5 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="max-h-[65dvh] space-y-2.5 overflow-y-auto p-4">
              {/* Option 1: Default Visual */}
              {(() => {
                const isDefaultActive = !equippedSkins[skinPickerChar.id];
                return (
                  <div
                    className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 ${
                      isDefaultActive
                        ? 'border-cyan-400 bg-[#152033]'
                        : 'border-white/10 bg-[#111827]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-white/10">
                        <CharacterArt
                          src={skinPickerChar.portrait}
                          alt={skinPickerChar.name}
                          name={skinPickerChar.name}
                          ambientColor={skinPickerChar.ambientColor}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-white">
                          Default Appearance
                        </p>
                        <p className="truncate font-mono text-[10px] text-slate-400">
                          {skinPickerChar.title}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isDefaultActive}
                      onClick={() => {
                        playCardSelect();
                        onSelectSkin?.(skinPickerChar.id, null);
                      }}
                      className={`shrink-0 rounded-lg px-3 py-1.5 font-display text-xs font-extrabold uppercase ${
                        isDefaultActive
                          ? 'bg-cyan-500/20 text-cyan-200 cursor-default'
                          : 'cursor-pointer bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                      }`}
                    >
                      {isDefaultActive ? 'Dipakai' : 'Pasang'}
                    </button>
                  </div>
                );
              })()}

              {/* Alt Skins for this Character */}
              {getSkinsForCharacter(skinPickerChar.id).map((skin) => {
                const isSkinOwned = ownedSkins.includes(skin.id);
                const isSkinActive = equippedSkins[skinPickerChar.id] === skin.id;
                return (
                  <div
                    key={skin.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 ${
                      isSkinActive
                        ? 'border-amber-400 bg-[#1B1D2C]'
                        : 'border-white/10 bg-[#111827]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-amber-400/35">
                        <CharacterArt
                          src={skin.portraitUrl}
                          fallbackSrc={skinPickerChar.portrait}
                          alt={skin.name}
                          name={skinPickerChar.name}
                          ambientColor={skinPickerChar.ambientColor}
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="inline-block rounded bg-rose-500/20 px-1.5 py-0 font-mono text-[8px] font-bold text-rose-200">
                          {skin.edition}
                        </span>
                        <p className="truncate font-display text-sm font-bold text-white">
                          {skin.name}
                        </p>
                      </div>
                    </div>

                    {isSkinOwned ? (
                      <button
                        type="button"
                        disabled={isSkinActive}
                        onClick={() => {
                          playCardDrop();
                          onSelectSkin?.(skinPickerChar.id, skin.id);
                        }}
                        className={`shrink-0 rounded-lg px-3 py-1.5 font-display text-xs font-extrabold uppercase ${
                          isSkinActive
                            ? 'bg-amber-400/25 text-amber-200 cursor-default'
                            : 'cursor-pointer bg-amber-400 text-slate-950 hover:bg-amber-300'
                        }`}
                      >
                        {isSkinActive ? 'Dipakai' : 'Pasang'}
                      </button>
                    ) : onGoToShop ? (
                      <button
                        type="button"
                        onClick={() => {
                          playCardSelect();
                          setSkinPickerChar(null);
                          onGoToShop();
                        }}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1.5 font-mono text-[10px] font-bold text-amber-200 hover:bg-amber-500/25"
                      >
                        <Sparkles className="h-3 w-3" />
                        Ke Shop
                      </button>
                    ) : (
                      <span className="shrink-0 rounded border border-white/10 bg-[#0A0E17] px-2 py-1 font-mono text-[9.5px] text-slate-400">
                        Belum Dimiliki
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
