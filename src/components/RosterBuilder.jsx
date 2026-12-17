import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookmarkCheck,
  Check,
  Edit3,
  GripVertical,
  Lock,
  Save,
  Shirt,
  Sparkles,
  Trash2,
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
import { playSfx } from '../lib/sfx.js';
import {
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
  validationWarning = '',
  headerActions = null,
}) {
  const [slots, setSlots] = useState(() => buildFixedSlots(selectedIds));
  const [factionFilter, setFactionFilter] = useState('all');
  const [activePresetIdx, setActivePresetIdx] = useState(0);
  const [renamingPresetIdx, setRenamingPresetIdx] = useState(null);
  const [renameInput, setRenameInput] = useState('');
  const [presetFeedback, setPresetFeedback] = useState('');

  const [skinPickerChar, setSkinPickerChar] = useState(null);

  const [pointerDrag, setPointerDrag] = useState(null);
  const [hoveredSlotIdx, setHoveredSlotIdx] = useState(null);
  const pointerCleanupRef = useRef(null);
  const suppressNextClickRef = useRef(false);
  const slotsRef = useRef(slots);
  slotsRef.current = slots;

  const clearBrowserSelection = () => {
    try {
      window.getSelection()?.removeAllRanges();
    } catch {
      // ignore if unsupported
    }
  };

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

  const startPointerDrag = (
    e,
    { source, charId, fromSlotIdx = null, touchMode = 'instant' }
  ) => {
    if (selectionLocked || !charId || (e.pointerType === 'mouse' && e.button !== 0)) {
      return;
    }
    e.stopPropagation();
    clearBrowserSelection();

    const isInstantTouch = e.pointerType === 'mouse' || touchMode === 'instant';
    if (isInstantTouch) {
      e.preventDefault();
    }

    pointerCleanupRef.current?.();

    const pointerId = e.pointerId;
    const startX = e.clientX;
    const startY = e.clientY;
    let hasDragged = false;
    let scrollCancelledHold = false;
    let holdTimer = null;

    const activateDrag = (x, y) => {
      if (hasDragged) return;
      hasDragged = true;
      suppressNextClickRef.current = true;
      document.body.classList.add('roster-no-select');
      clearBrowserSelection();
      playSfx('card_pick');
      setPointerDrag({
        isDragging: true,
        source,
        charId,
        fromSlotIdx,
        x,
        y,
      });
      setHoveredSlotIdx(findSlotIndexAtPoint(x, y));
    };

    if (!isInstantTouch && touchMode === 'hold') {
      holdTimer = window.setTimeout(() => {
        if (!scrollCancelledHold) {
          activateDrag(startX, startY);
        }
      }, 180);
    }

    const handleMove = (moveEvent) => {
      if (pointerId != null && moveEvent.pointerId !== pointerId) return;
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      const dist = Math.hypot(dx, dy);

      if (!hasDragged) {
        if (!isInstantTouch && touchMode === 'hold') {
          if (dist >= 6) {
            // Finger moved before hold timer elapsed -> let normal list scroll happen
            scrollCancelledHold = true;
            if (holdTimer) {
              window.clearTimeout(holdTimer);
              holdTimer = null;
            }
          }
          return;
        }
        if (dist < 6) return;
        activateDrag(moveEvent.clientX, moveEvent.clientY);
        return;
      }

      clearBrowserSelection();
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

    const blockTouchScrollWhileDragging = (touchEv) => {
      if (hasDragged) {
        touchEv.preventDefault();
      }
    };

    const finish = (upEvent, cancelled = false) => {
      if (pointerId != null && upEvent.pointerId != null && upEvent.pointerId !== pointerId) {
        return;
      }
      if (holdTimer) {
        window.clearTimeout(holdTimer);
        holdTimer = null;
      }
      pointerCleanupRef.current?.();
      pointerCleanupRef.current = null;
      setPointerDrag(null);
      setHoveredSlotIdx(null);

      if (hasDragged) {
        suppressNextClickRef.current = true;
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 60);
      }

      if (cancelled || !hasDragged) return;

      const targetSlot = findSlotIndexAtPoint(upEvent.clientX, upEvent.clientY);
      const curr = [...slotsRef.current];

      if (targetSlot !== null && targetSlot >= 0 && targetSlot < 4) {
        if (source === 'slot' && fromSlotIdx !== null) {
          if (targetSlot !== fromSlotIdx) {
            const temp = curr[targetSlot];
            curr[targetSlot] = curr[fromSlotIdx];
            curr[fromSlotIdx] = temp;
            playSfx('card_drop');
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
          playSfx('card_drop');
          commitSlots(curr);
        }
      } else if (source === 'slot' && fromSlotIdx !== null) {
        curr[fromSlotIdx] = null;
        playCardSelect();
        commitSlots(curr);
      }
    };

    const preventNativeSelect = (selEv) => {
      selEv.preventDefault();
    };

    const onUp = (ev) => finish(ev, false);
    const onCancel = (ev) => finish(ev, true);
    window.addEventListener('pointermove', onMoveHandler);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('selectstart', preventNativeSelect);
    window.addEventListener('touchmove', blockTouchScrollWhileDragging, { passive: false });

    function onMoveHandler(ev) {
      handleMove(ev);
    }

    pointerCleanupRef.current = () => {
      if (holdTimer) {
        window.clearTimeout(holdTimer);
        holdTimer = null;
      }
      document.body.classList.remove('roster-no-select');
      window.removeEventListener('pointermove', onMoveHandler);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('selectstart', preventNativeSelect);
      window.removeEventListener('touchmove', blockTouchScrollWhileDragging);
    };
  };

  const handleToggleCollectionChar = (charId) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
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

  const handleClearAllSlots = () => {
    if (selectionLocked) return;
    if (slots.filter(Boolean).length === 0) return;
    playCardSelect();
    commitSlots([null, null, null, null]);
    setPresetFeedback('Seluruh slot tim dikosongkan.');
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
    playSfx('card_drop');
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
    <div
      onDragStart={(e) => e.preventDefault()}
      className="roster-no-select select-none flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden"
    >
      {/* STICKY TOP CONTROL PANEL: Team Presets + 4 Formation Slots + Faction Filter */}
      <section className="shrink-0 space-y-2.5 rounded-[4px] bg-[var(--bg-surface)] p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 hidden text-[13px] font-medium text-[var(--text-secondary)] sm:inline">
              Preset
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
                    className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--bg-canvas)] px-2 py-0.5 ring-1 ring-[var(--accent-astral)]"
                  >
                    <input
                      type="text"
                      maxLength={18}
                      autoFocus
                      value={renameInput}
                      onChange={(e) => setRenameInput(e.target.value)}
                      className="w-24 bg-transparent text-[12px] text-[var(--text-primary)] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="cursor-pointer text-[var(--accent-sage)] hover:text-[var(--text-primary)]"
                      aria-label="Simpan Nama Preset"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </form>
                );
              }

              return (
                <div
                  key={preset.id}
                  className={`inline-flex items-center rounded-[4px] transition ${
                    isSelected
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-[var(--accent-astral)]/60'
                      : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <button
                    type="button"
                    disabled={selectionLocked}
                    onClick={() => handleSelectPreset(idx)}
                    className="cursor-pointer px-2.5 py-1.5 text-[12px] font-semibold tabular-nums active:scale-[0.97]"
                  >
                    {preset.name}
                    <span className="ml-1.5 text-[11px] opacity-65">
                      {preset.ids?.length || 0}/4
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
                    className="cursor-pointer px-1.5 py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <Edit3 className="h-3 w-3" />
                  </button>
                </div>
              );
            })}

            <button
              type="button"
              disabled={selectionLocked || slots.filter(Boolean).length === 0}
              onClick={handleSaveCurrentToPreset}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] bg-[var(--accent-astral)]/15 px-2.5 py-1.5 text-[12px] font-semibold text-[var(--accent-astral)] transition hover:bg-[var(--accent-astral)] hover:text-white disabled:opacity-45 active:scale-[0.97]"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Simpan</span>
            </button>
          </div>

          {headerActions}
        </div>

        {presetFeedback && (
          <p className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent-sage)]">
            <BookmarkCheck className="h-3.5 w-3.5" />
            {presetFeedback}
          </p>
        )}

        {validationWarning && (
          <div className="rounded-[2px] bg-[var(--accent-coral)]/12 px-3 py-2 text-[12.5px] font-medium text-[var(--accent-coral)]">
            {validationWarning}
          </div>
        )}

        {/* 4 Formation Slots */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-medium text-[var(--text-secondary)]">
            <div className="flex items-center gap-2.5">
              <span className="tabular-nums">
                Formasi Aktif · {slots.filter(Boolean).length}/4
              </span>
              {!selectionLocked && (
                <button
                  type="button"
                  disabled={slots.filter(Boolean).length === 0}
                  onClick={handleClearAllSlots}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11.5px] font-semibold text-[var(--accent-coral)] transition hover:bg-[var(--accent-coral)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 active:scale-[0.97]"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Kosongkan Tim</span>
                </button>
              )}
            </div>
            {pointerDrag?.isDragging &&
            pointerDrag.source === 'slot' &&
            hoveredSlotIdx === null ? (
              <span className="font-semibold text-[var(--accent-coral)]">
                Lepas di luar slot untuk keluarkan
              </span>
            ) : (
              <span className="hidden opacity-80 sm:inline">
                Seret atau ketuk untuk atur posisi tim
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
                      ? (e) =>
                          startPointerDrag(e, {
                            source: 'slot',
                            charId,
                            fromSlotIdx: slotIdx,
                            touchMode: 'instant',
                          })
                      : undefined
                  }
                  onDragStart={(e) => e.preventDefault()}
                  onContextMenu={(e) => {
                    if (char && !selectionLocked) e.preventDefault();
                  }}
                  className={`relative flex items-center gap-1.5 rounded-[4px] p-1.5 transition sm:p-2 ${
                    char ? 'touch-none select-none' : ''
                  } ${
                    isDropHighlight
                      ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-astral)]'
                      : char
                        ? selectionLocked
                          ? 'bg-[var(--bg-canvas)] ring-1 ring-[var(--accent-sage)]/50'
                          : 'cursor-grab bg-[var(--bg-canvas)] hover:bg-[var(--bg-elevated)] active:cursor-grabbing'
                        : 'border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60'
                  }`}
                >
                  {char && visuals ? (
                    <>
                      <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-[3px] sm:h-11 sm:w-11">
                        <CharacterArt
                          src={visuals.portrait}
                          fallbackSrc={visuals.fallbackPortrait}
                          alt={char.name}
                          name={char.name}
                          ambientColor={char.ambientColor}
                        />
                        {visuals.isAltSkin && (
                          <span className="absolute bottom-0 right-0 rounded-tl-[2px] bg-[#C8A97E] px-1 text-[8px] font-bold text-[#111317]">
                            Alt
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] font-bold tabular-nums text-[var(--accent-gold)]">
                            0{slotIdx + 1}
                          </span>
                          <span
                            className={`hidden rounded-[2px] px-1 text-[8.5px] font-bold sm:inline ${el.badgeClass}`}
                          >
                            {char.element}
                          </span>
                        </div>
                        <p className="truncate font-display text-[12px] font-bold text-[var(--text-primary)] sm:text-[13px]">
                          {char.name.split(' ')[0]}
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
                          className="shrink-0 cursor-pointer rounded-[3px] bg-[var(--bg-surface)] p-1 text-[var(--text-secondary)] hover:text-[var(--accent-coral)]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="flex h-9 w-full flex-col items-center justify-center text-center sm:h-11">
                      <span className="text-[11px] font-semibold tabular-nums text-[var(--text-secondary)]/70">
                        Slot 0{slotIdx + 1}
                      </span>
                      <span className="hidden text-[10px] text-[var(--text-secondary)]/55 sm:inline">
                        {isDropHighlight ? 'Lepas di sini' : 'Kosong'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Faction Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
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
                  className={`cursor-pointer rounded-[4px] px-3 py-1 text-[12px] font-semibold transition active:scale-[0.97] ${
                    active
                      ? 'bg-[var(--cta-bg)] text-[var(--cta-text)]'
                      : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {fac.label}
                </button>
              );
            })}
          </div>
          <span className="text-[12px] font-medium tabular-nums text-[var(--text-secondary)]">
            {visibleRoster.length} Karakter
          </span>
        </div>
      </section>

      {/* SCROLLABLE COLLECTION GRID */}
      <div
        className={`roster-no-select select-none min-h-0 flex-1 pr-0.5 ${
          pointerDrag?.isDragging ? 'overflow-hidden touch-none' : 'overflow-y-auto'
        }`}
      >
        <div
          className={`grid gap-2.5 pb-2 sm:gap-3 ${
            compactCards
              ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
              : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
          }`}
        >
          {visibleRoster.map((char, idx) => {
            const isOwned = ownedCharacters.includes(char.id);
            const assignedSlotIdx = slots.indexOf(char.id);
            const isEquippedInTeam = assignedSlotIdx !== -1;
            const el = ELEMENTS[char.element];
            const charSkins = getSkinsForCharacter(char.id);
            const hasSkins = charSkins.length > 0;
            const visuals = resolveCharacterVisuals(char, isOwned ? equippedSkins : {});
            const obtainLabel = getCharacterObtainLabel(char);
            const isLimited = char.pool === 'limited';

            return (
              <div
                key={char.id}
                style={{ '--stagger-i': idx }}
                onMouseEnter={() => {
                  if (isOwned && !selectionLocked) playCardHover();
                }}
                onPointerDown={
                  isOwned && !selectionLocked
                    ? (e) => {
                        startPointerDrag(e, {
                          source: 'collection',
                          charId: char.id,
                          touchMode: e.pointerType === 'mouse' ? 'instant' : 'hold',
                        });
                      }
                    : undefined
                }
                onDragStart={(e) => e.preventDefault()}
                onContextMenu={(e) => {
                  if (isOwned && !selectionLocked) e.preventDefault();
                }}
                onClick={() => handleToggleCollectionChar(char.id)}
                className={`animate-stagger-item roster-no-select select-none relative flex flex-col justify-between rounded-[4px] p-2.5 text-left transition ${
                  isEquippedInTeam
                    ? 'cursor-pointer bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-astral)]'
                    : !isOwned
                      ? 'cursor-not-allowed bg-[var(--bg-canvas)] opacity-75'
                      : selectionLocked
                        ? 'cursor-not-allowed bg-[var(--bg-surface)] opacity-55'
                        : 'cursor-pointer bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <div className="space-y-2">
                  {/* Top Action Bar */}
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span
                        className={`shrink-0 rounded-[3px] px-1.5 py-0.5 text-[10px] font-bold leading-none ${el.badgeClass}`}
                      >
                        {char.element}
                      </span>
                      <span
                        className={`truncate text-[11px] font-semibold ${
                          isLimited
                            ? 'text-[var(--accent-gold)]'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {isLimited ? 'S-Limited' : 'S-Standard'}
                      </span>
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
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-[3px] px-1.5 py-0.5 text-[11px] font-semibold transition active:scale-[0.97] ${
                            visuals.isAltSkin
                              ? 'bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]'
                              : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <Shirt className="h-3 w-3" />
                          <span className="hidden sm:inline">Skin</span>
                        </button>
                      )}
                      {isOwned && !selectionLocked && (
                        <span
                          onPointerDown={(e) =>
                            startPointerDrag(e, {
                              source: 'collection',
                              charId: char.id,
                              touchMode: 'instant',
                            })
                          }
                          onDragStart={(e) => e.preventDefault()}
                          onClick={(e) => e.stopPropagation()}
                          title="Seret ke Formasi"
                          className="touch-none select-none inline-flex cursor-grab items-center rounded-[3px] bg-[var(--bg-canvas)] p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:cursor-grabbing"
                        >
                          <GripVertical className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 1:1 Portrait */}
                  <div className="relative aspect-square w-full overflow-hidden rounded-[3px] bg-[#111317]">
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

                    {isEquippedInTeam && (
                      <span className="absolute left-1.5 top-1.5 rounded-[3px] bg-[#0184FF] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
                        Slot 0{assignedSlotIdx + 1}
                      </span>
                    )}

                    {visuals.isAltSkin && isOwned && (
                      <span className="absolute right-1.5 top-1.5 rounded-[3px] bg-[#C8A97E] px-1.5 py-0.5 text-[10px] font-bold text-[#111317]">
                        Alt
                      </span>
                    )}

                    {!isOwned && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-[#111317]/75 p-2 text-center">
                        <span className="inline-flex items-center gap-1 rounded-[3px] bg-[#181B21] px-2 py-0.5 text-[11px] font-bold text-[#C8A97E]">
                          <Lock className="h-3 w-3" /> Terkunci
                        </span>
                        <span className="text-[11px] text-[#ECEEF2]">
                          {obtainLabel}
                        </span>
                      </div>
                    )}

                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 px-2 py-1.5"
                      style={{
                        background:
                          'linear-gradient(180deg, transparent 0%, rgba(12,14,18,0.92) 100%)',
                      }}
                    >
                      <p className="truncate font-display text-[14px] font-bold text-white">
                        {char.name}
                      </p>
                      <p className="truncate text-[11px] text-white/70">
                        {visuals.skin ? visuals.skin.name : char.title}
                      </p>
                    </div>
                  </div>

                  {/* Stats Strip */}
                  <div className="grid grid-cols-3 gap-1 rounded-[3px] bg-[var(--bg-canvas)] p-1.5 text-center text-[12px] tabular-nums">
                    <div>
                      <span className="block text-[10px] text-[var(--text-secondary)]">HP</span>
                      <span className="font-bold text-[var(--accent-sage)]">{char.maxHp}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[var(--text-secondary)]">ATK</span>
                      <span className="font-bold text-[var(--accent-gold)]">{char.baseAtk}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-[var(--text-secondary)]">SPD</span>
                      <span className="font-bold text-[var(--accent-astral)]">{char.speed}</span>
                    </div>
                  </div>

                  {!compactCards && (
                    <div className="space-y-1 text-[12px] leading-snug text-[var(--text-secondary)]">
                      <p className="line-clamp-2">
                        <span className="font-semibold text-[var(--accent-astral)]">
                          Pasif:{' '}
                        </span>
                        {char.passiveDesc}
                      </p>
                      <p className="line-clamp-1">
                        <span className="font-semibold text-[var(--accent-gold)]">
                          Ult:{' '}
                        </span>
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

      {/* Floating Drag Ghost (Portal ke document.body agar tidak terpotong overflow-y-auto) */}
      {pointerDrag?.isDragging &&
        draggingChar &&
        draggingVisuals &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="roster-no-select select-none pointer-events-none fixed left-0 top-0 z-50 flex w-44 items-center gap-2.5 rounded-[4px] bg-[var(--bg-surface)] p-2 text-[var(--text-primary)] shadow-2xl ring-1 ring-[var(--accent-astral)] will-change-transform"
            style={{
              transform: `translate3d(${pointerDrag.x - 88}px, ${pointerDrag.y - 28}px, 0)`,
            }}
          >
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-[3px]">
              <CharacterArt
                src={draggingVisuals.portrait}
                fallbackSrc={draggingVisuals.fallbackPortrait}
                alt={draggingChar.name}
                name={draggingChar.name}
                ambientColor={draggingChar.ambientColor}
              />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-[13px] font-bold text-[var(--text-primary)]">
                {draggingChar.name}
              </p>
              <p className="text-[11px] font-medium text-[var(--accent-astral)]">
                {hoveredSlotIdx !== null ? `Masuk Slot 0${hoveredSlotIdx + 1}` : 'Seret ke Slot'}
              </p>
            </div>
          </div>,
          document.body
        )}

      {/* Quick Inline Skin Selector Modal */}
      {skinPickerChar && (
        <div
          className="animate-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop-scrim)] px-4 backdrop-blur-xs"
          onClick={() => setSkinPickerChar(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-enter w-full max-w-md overflow-hidden rounded-[4px] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <Shirt className="h-4 w-4 text-[var(--accent-astral)]" />
                <div>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    Wardrobe Skin
                  </p>
                  <h3 className="font-display text-[16px] font-bold text-[var(--text-primary)]">
                    {skinPickerChar.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSkinPickerChar(null)}
                className="cursor-pointer rounded-[4px] bg-[var(--bg-canvas)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-[0.97]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="max-h-[65dvh] space-y-2.5 overflow-y-auto bg-[var(--bg-canvas)] p-4">
              {(() => {
                const isDefaultActive = !equippedSkins[skinPickerChar.id];
                return (
                  <div
                    className={`flex items-center justify-between gap-3 rounded-[4px] p-2.5 ${
                      isDefaultActive
                        ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-astral)]'
                        : 'bg-[var(--bg-surface)]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-[3px]">
                        <CharacterArt
                          src={skinPickerChar.portrait}
                          alt={skinPickerChar.name}
                          name={skinPickerChar.name}
                          ambientColor={skinPickerChar.ambientColor}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-display text-[14px] font-bold text-[var(--text-primary)]">
                          Default Appearance
                        </p>
                        <p className="truncate text-[12px] text-[var(--text-secondary)]">
                          {skinPickerChar.title}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isDefaultActive}
                      onClick={() => {
                        playSfx('equip_success');
                        onSelectSkin?.(skinPickerChar.id, null);
                      }}
                      className={`shrink-0 rounded-[4px] px-3 py-1.5 font-display text-[12px] font-bold active:scale-[0.97] ${
                        isDefaultActive
                          ? 'cursor-default bg-[var(--bg-surface)] text-[var(--accent-astral)]'
                          : 'cursor-pointer bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90'
                      }`}
                    >
                      {isDefaultActive ? 'Dipakai' : 'Pasang'}
                    </button>
                  </div>
                );
              })()}

              {getSkinsForCharacter(skinPickerChar.id).map((skin) => {
                const isSkinOwned = ownedSkins.includes(skin.id);
                const isSkinActive = equippedSkins[skinPickerChar.id] === skin.id;
                return (
                  <div
                    key={skin.id}
                    className={`flex items-center justify-between gap-3 rounded-[4px] p-2.5 ${
                      isSkinActive
                        ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-gold)]'
                        : 'bg-[var(--bg-surface)]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-[3px]">
                        <CharacterArt
                          src={skin.portraitUrl}
                          fallbackSrc={skinPickerChar.portrait}
                          alt={skin.name}
                          name={skinPickerChar.name}
                          ambientColor={skinPickerChar.ambientColor}
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="inline-block rounded-[3px] bg-[var(--accent-gold)]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-gold)]">
                          {skin.edition}
                        </span>
                        <p className="truncate font-display text-[14px] font-bold text-[var(--text-primary)]">
                          {skin.name}
                        </p>
                      </div>
                    </div>

                    {isSkinOwned ? (
                      <button
                        type="button"
                        disabled={isSkinActive}
                        onClick={() => {
                          playSfx('equip_success');
                          onSelectSkin?.(skinPickerChar.id, skin.id);
                        }}
                        className={`shrink-0 rounded-[4px] px-3 py-1.5 font-display text-[12px] font-bold active:scale-[0.97] ${
                          isSkinActive
                            ? 'cursor-default bg-[var(--bg-surface)] text-[var(--accent-gold)]'
                            : 'cursor-pointer bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90'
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
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[4px] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--accent-gold)] hover:bg-[var(--accent-gold)] hover:text-[#111317] active:scale-[0.97]"
                      >
                        <Sparkles className="h-3 w-3" />
                        Ke Shop
                      </button>
                    ) : (
                      <span className="shrink-0 rounded-[4px] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-secondary)]">
                        Terkunci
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
