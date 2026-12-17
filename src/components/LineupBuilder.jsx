import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookmarkCheck,
  Check,
  Compass,
  Edit3,
  Info,
  Plus,
  Save,
  Shirt,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  CHARACTERS,
  CHARACTER_CLASSES,
  CHARACTER_FACTIONS,
  ELEMENTS,
  getCharacterById,
  getCharacterFaction,
} from '../data/characters.js';
import { getSkinsForCharacter, resolveCharacterVisuals } from '../data/skins.js';
import { playSfx } from '../lib/sfx.js';
import { playCardSelect } from '../utils/soundFx.js';
import CharacterArt from './CharacterArt.jsx';
import CharacterDetailModal from './CharacterDetailModal.jsx';
import RecommendedLineupsModal from './RecommendedLineupsModal.jsx';
import CharacterCard from './shared/CharacterCard.jsx';
import ClassBadge from './shared/ClassBadge.jsx';
import ModalShell from './shared/ModalShell.jsx';

function buildFixedSlots(selectedIds = [], size = 4) {
  const slots = Array.from({ length: size }, () => null);
  const unique = Array.from(new Set((selectedIds || []).filter(Boolean))).slice(0, size);
  unique.forEach((id, idx) => {
    slots[idx] = id;
  });
  return slots;
}

export default function LineupBuilder({
  selectedIds = [],
  lineup5v5Ids = [],
  ownedCharacters = [],
  equippedSkins = {},
  ownedSkins = [],
  teamPresets = [],
  selectionLocked = false,
  onChangeSelectedIds,
  onChangeLineup5v5Ids,
  onSelectSkin,
  onSavePreset,
  onGoToShop,
  validationWarning = '',
  headerActions = null,
}) {
  const supports5v5 = typeof onChangeLineup5v5Ids === 'function';
  const [lineupMode, setLineupMode] = useState('4v4'); // '4v4' | '5v5'
  const effectiveMode = selectionLocked || !supports5v5 ? '4v4' : lineupMode;
  const slotCount = effectiveMode === '5v5' ? 5 : 4;

  const [slots4, setSlots4] = useState(() => buildFixedSlots(selectedIds, 4));
  const [slots5, setSlots5] = useState(() =>
    buildFixedSlots(
      Array.isArray(lineup5v5Ids) && lineup5v5Ids.length > 0
        ? lineup5v5Ids
        : (selectedIds || []).slice(0, 4),
      5
    )
  );
  const slots = effectiveMode === '5v5' ? slots5 : slots4;

  const [factionFilter, setFactionFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [activePresetIdx, setActivePresetIdx] = useState(0);
  const [renamingPresetIdx, setRenamingPresetIdx] = useState(null);
  const [renameInput, setRenameInput] = useState('');
  const [presetFeedback, setPresetFeedback] = useState('');

  const [skinPickerChar, setSkinPickerChar] = useState(null);
  const [detailChar, setDetailChar] = useState(null);
  const [showRecommendedModal, setShowRecommendedModal] = useState(false);

  const [pointerDrag, setPointerDrag] = useState(null);
  const [hoveredSlotIdx, setHoveredSlotIdx] = useState(null);
  const pointerCleanupRef = useRef(null);
  const suppressNextClickRef = useRef(false);
  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  const effectiveModeRef = useRef(effectiveMode);
  effectiveModeRef.current = effectiveMode;

  const clearBrowserSelection = () => {
    try {
      window.getSelection()?.removeAllRanges();
    } catch {
      // ignore if unsupported
    }
  };

  useEffect(() => {
    const incoming = (selectedIds || []).filter(Boolean);
    const currentCompact = slots4.filter(Boolean);
    const same =
      incoming.length === currentCompact.length &&
      incoming.every((id, i) => id === currentCompact[i]);
    if (!same) {
      setSlots4(buildFixedSlots(incoming, 4));
    }
  }, [selectedIds]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!Array.isArray(lineup5v5Ids)) return;
    const incoming = lineup5v5Ids.filter(Boolean);
    const currentCompact = slots5.filter(Boolean);
    const same =
      incoming.length === currentCompact.length &&
      incoming.every((id, i) => id === currentCompact[i]);
    if (!same) {
      setSlots5(buildFixedSlots(incoming, 5));
    }
  }, [lineup5v5Ids]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      pointerCleanupRef.current?.();
    };
  }, []);

  const commitSlots = (nextSlots, targetMode = effectiveModeRef.current) => {
    if (targetMode === '5v5') {
      setSlots5(nextSlots);
      onChangeLineup5v5Ids?.(nextSlots.filter(Boolean));
    } else {
      setSlots4(nextSlots);
      onChangeSelectedIds?.(nextSlots.filter(Boolean));
    }
  };

  const visibleLineup = CHARACTERS.filter((char) => {
    const unlockedOrActive =
      char.isAvailable !== false || ownedCharacters.includes(char.id);
    if (!unlockedOrActive) return false;
    if (factionFilter !== 'all' && getCharacterFaction(char) !== factionFilter) {
      return false;
    }
    if (classFilter !== 'all' && char.roleClass !== classFilter) {
      return false;
    }
    return true;
  });

  const findSlotIndexAtPoint = (clientX, clientY) => {
    const els = document.querySelectorAll('[data-lineup-drop-slot]');
    for (const el of els) {
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        const idx = Number(el.getAttribute('data-lineup-drop-slot'));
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
      const maxSlots = effectiveModeRef.current === '5v5' ? 5 : 4;

      if (targetSlot !== null && targetSlot >= 0 && targetSlot < maxSlots) {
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
    commitSlots(Array.from({ length: slotCount }, () => null));
    setPresetFeedback('Seluruh slot Lineup dikosongkan.');
  };

  const handleSelectPreset = (idx) => {
    if (selectionLocked || effectiveMode === '5v5') return;
    playCardSelect();
    setActivePresetIdx(idx);
    const preset = teamPresets[idx];
    if (preset && Array.isArray(preset.ids) && preset.ids.length > 0) {
      commitSlots(buildFixedSlots(preset.ids, 4), '4v4');
      setPresetFeedback(`Preset "${preset.name}" diterapkan.`);
    } else {
      setPresetFeedback(`Preset ${idx + 1} kosong — atur slot lalu tekan Simpan.`);
    }
  };

  const handleSaveCurrentToPreset = () => {
    if (effectiveMode === '5v5') return;
    const compact = slots.filter(Boolean);
    if (compact.length === 0) return;
    playSfx('card_drop');
    const currentPreset = teamPresets[activePresetIdx];
    onSavePreset?.(activePresetIdx, {
      name: currentPreset?.name || `Preset ${activePresetIdx + 1}`,
      ids: compact,
    });
    setPresetFeedback(
      `Lineup (${compact.length}/4) disimpan ke "${currentPreset?.name || `Preset ${activePresetIdx + 1}`}".`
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

  const handleApplyRecommended = (ownedIds, recommendation) => {
    if (selectionLocked || !Array.isArray(ownedIds) || ownedIds.length === 0) return;
    commitSlots(buildFixedSlots(ownedIds, slotCount));
    setPresetFeedback(
      `Rekomendasi "${recommendation.name}" diterapkan (${ownedIds.length}/${slotCount} unit dimiliki).`
    );
  };

  const draggingChar = pointerDrag?.charId ? getCharacterById(pointerDrag.charId) : null;
  const draggingVisuals = draggingChar
    ? resolveCharacterVisuals(draggingChar, equippedSkins)
    : null;

  return (
    <div
      onDragStart={(e) => e.preventDefault()}
      className="roster-no-select select-none flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden md:flex-row [@media(max-height:500px)]:gap-2"
    >
      {/* ================================================================
          LEFT SIDE (~42% Desktop/Landscape / Top Strip Portrait): 4 Slanted Vertical Formation Panels
         ================================================================ */}
      <section className="flex shrink-0 flex-col gap-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 sm:p-3 md:min-h-0 md:w-[42%] [@media(max-height:500px)]:gap-1.5 [@media(max-height:500px)]:p-2">
        {/* Mode Toggle: 4v4 (Duel) vs 5v5 (Rush Break) */}
        {supports5v5 && !selectionLocked && (
          <div className="grid grid-cols-2 gap-1 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
            <button
              type="button"
              onClick={() => {
                playSfx('tab_switch');
                setLineupMode('4v4');
                setPresetFeedback('');
              }}
              className={`cursor-pointer rounded-[2px] py-1.5 font-display text-[11.5px] font-bold transition ${
                effectiveMode === '4v4'
                  ? 'bg-[#0184FF] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              4v4 (Card Duel)
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('tab_switch');
                setLineupMode('5v5');
                setPresetFeedback('');
              }}
              className={`cursor-pointer rounded-[2px] py-1.5 font-display text-[11.5px] font-bold transition ${
                effectiveMode === '5v5'
                  ? 'bg-[#C8A97E] text-[#111317]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              5v5 (Rush Break)
            </button>
          </div>
        )}

        {/* Presets (4v4) & Header Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {effectiveMode === '5v5' ? (
            <span className="rounded-[2px] bg-[#C8A97E]/15 px-2.5 py-1 text-[11px] font-semibold text-[#C8A97E]">
              2 Depan · 3 Belakang · Tersimpan Otomatis
            </span>
          ) : (
          <div className="flex flex-wrap items-center gap-1.5">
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
                    className="inline-flex items-center gap-1 rounded-[2px] bg-[var(--bg-canvas)] px-2 py-0.5 ring-1 ring-[var(--accent-astral)]"
                  >
                    <input
                      type="text"
                      maxLength={18}
                      autoFocus
                      value={renameInput}
                      onChange={(e) => setRenameInput(e.target.value)}
                      className="w-20 bg-transparent text-[11.5px] text-[var(--text-primary)] focus:outline-none"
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
                  className={`inline-flex items-center rounded-[2px] transition ${
                    isSelected
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-[var(--accent-astral)]/60'
                      : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <button
                    type="button"
                    disabled={selectionLocked}
                    onClick={() => handleSelectPreset(idx)}
                    className="cursor-pointer px-2 py-1 text-[11.5px] font-semibold tabular-nums active:scale-[0.97]"
                  >
                    {preset.name}
                    <span className="ml-1 text-[10.5px] opacity-65">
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
                    className="cursor-pointer px-1 py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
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
              className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] bg-[var(--accent-astral)]/15 px-2.5 py-1 text-[11.5px] font-semibold text-[var(--accent-astral)] transition hover:bg-[var(--accent-astral)] hover:text-white disabled:opacity-45 active:scale-[0.97]"
            >
              <Save className="h-3 w-3" />
              <span>Simpan</span>
            </button>
          </div>
          )}

          {headerActions}
        </div>

        {/* Status / Validation Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--text-secondary)]">
          <span className="font-semibold tabular-nums text-[var(--text-primary)]">
            Formasi Aktif ({effectiveMode}) · {slots.filter(Boolean).length}/{slotCount}
          </span>
          {pointerDrag?.isDragging &&
          pointerDrag.source === 'slot' &&
          hoveredSlotIdx === null ? (
            <span className="font-semibold text-[var(--accent-coral)]">
              Lepas di luar slot untuk keluarkan
            </span>
          ) : (
            <span className="text-[11.5px]">
              Seret atau ketuk karakter
            </span>
          )}
        </div>

        {presetFeedback && (
          <p className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent-sage)]">
            <BookmarkCheck className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{presetFeedback}</span>
          </p>
        )}

        {validationWarning && (
          <div className="rounded-[2px] bg-[var(--accent-coral)]/12 px-3 py-1.5 text-[12px] font-medium text-[var(--accent-coral)]">
            {validationWarning}
          </div>
        )}

        {/* 4v4 Slanted Formation OR 5v5 Partitioned Formation (2 Depan + 3 Belakang) */}
        {effectiveMode === '5v5' ? (
          <div className="flex min-h-0 flex-1 flex-col gap-2 [@media(max-height:500px)]:gap-1">
            {/* Baris Depan (2 Slot) */}
            <div className="flex min-h-0 flex-1 flex-col gap-1">
              <div className="flex items-center justify-between text-[10.5px] font-bold text-[#0184FF]">
                <span>Baris Depan (2 Slot)</span>
                <span className="font-normal text-[var(--text-secondary)]">Tahan serangan awal</span>
              </div>
              <div className="grid h-[106px] grid-cols-2 gap-1.5 sm:h-[118px] md:min-h-0 md:flex-1 [@media(max-height:500px)]:h-[74px]">
                {[0, 1].map((slotIdx) => {
                  const charId = slots[slotIdx];
                  const char = charId ? getCharacterById(charId) : null;
                  const visuals = char ? resolveCharacterVisuals(char, equippedSkins) : null;
                  const el = char ? ELEMENTS[char.element] || ELEMENTS.PUR : null;
                  const isDropHighlight = pointerDrag?.isDragging && hoveredSlotIdx === slotIdx;

                  return (
                    <div
                      key={`lineup5-front-${slotIdx}`}
                      data-lineup-drop-slot={slotIdx}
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
                      className={`group relative flex h-full flex-col overflow-hidden rounded-[2px] border border-l-2 border-l-[#0184FF] transition ${
                        char ? 'touch-none select-none' : ''
                      } ${
                        isDropHighlight
                          ? 'border-[#0184FF] bg-[var(--bg-elevated)] ring-1 ring-[#0184FF]'
                          : char
                            ? 'cursor-grab border-[var(--border-subtle)] bg-[#111317] hover:border-[#0184FF] active:cursor-grabbing'
                            : 'border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70'
                      }`}
                    >
                      {char && visuals ? (
                        <>
                          <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#111317]">
                            <CharacterArt
                              src={visuals.portrait}
                              fallbackSrc={visuals.fallbackPortrait}
                              alt={char.name}
                              name={char.name}
                              ambientColor={char.ambientColor}
                              className="h-full w-full object-cover object-top"
                            />
                            <div
                              className="absolute inset-0"
                              style={{
                                background:
                                  'linear-gradient(180deg, rgba(12,14,18,0.45) 0%, transparent 40%, rgba(12,14,18,0.9) 100%)',
                              }}
                            />
                          </div>
                          <div className="relative z-10 flex items-start justify-between p-1.5">
                            <span className="rounded-[2px] bg-[#0184FF] px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums text-white">
                              D{slotIdx + 1}
                            </span>
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  playCardSelect();
                                  setDetailChar(char);
                                }}
                                aria-label={`Detail ${char.name}`}
                                className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-[2px] bg-[#111317]/85 text-[#ECEEF2] hover:bg-[#0184FF]"
                              >
                                <Info className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleUnequipSlot(slotIdx);
                                }}
                                aria-label={`Keluarkan ${char.name}`}
                                className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-[2px] bg-[#111317]/85 text-[#ECEEF2] hover:bg-[#C76D6D]"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                          <div className="relative z-10 mt-auto flex items-end justify-between gap-1 p-1.5">
                            <p className="truncate font-display text-[12px] font-bold text-white">
                              {char.name.split(' ')[0]}
                            </p>
                            <span className={`rounded-[2px] px-1 py-0 text-[8px] font-bold ${el.badgeClass}`}>
                              {char.element}
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-0.5 text-[10.5px] text-[var(--text-secondary)]">
                          <Plus className="h-3.5 w-3.5" />
                          <span>Depan 0{slotIdx + 1}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Baris Belakang (3 Slot) */}
            <div className="flex min-h-0 flex-1 flex-col gap-1">
              <div className="flex items-center justify-between text-[10.5px] font-bold text-[#C8A97E]">
                <span>Baris Belakang (3 Slot)</span>
                <span className="font-normal text-[var(--text-secondary)]">Terlindung · Backline</span>
              </div>
              <div className="grid h-[106px] grid-cols-3 gap-1.5 sm:h-[118px] md:min-h-0 md:flex-1 [@media(max-height:500px)]:h-[74px]">
                {[2, 3, 4].map((slotIdx) => {
                  const charId = slots[slotIdx];
                  const char = charId ? getCharacterById(charId) : null;
                  const visuals = char ? resolveCharacterVisuals(char, equippedSkins) : null;
                  const isDropHighlight = pointerDrag?.isDragging && hoveredSlotIdx === slotIdx;

                  return (
                    <div
                      key={`lineup5-back-${slotIdx}`}
                      data-lineup-drop-slot={slotIdx}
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
                      className={`group relative flex h-full flex-col overflow-hidden rounded-[2px] border border-l-2 border-l-[#C8A97E] transition ${
                        char ? 'touch-none select-none' : ''
                      } ${
                        isDropHighlight
                          ? 'border-[#C8A97E] bg-[var(--bg-elevated)] ring-1 ring-[#C8A97E]'
                          : char
                            ? 'cursor-grab border-[var(--border-subtle)] bg-[#111317] hover:border-[#C8A97E] active:cursor-grabbing'
                            : 'border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70'
                      }`}
                    >
                      {char && visuals ? (
                        <>
                          <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#111317]">
                            <CharacterArt
                              src={visuals.portrait}
                              fallbackSrc={visuals.fallbackPortrait}
                              alt={char.name}
                              name={char.name}
                              ambientColor={char.ambientColor}
                              className="h-full w-full object-cover object-top"
                            />
                            <div
                              className="absolute inset-0"
                              style={{
                                background:
                                  'linear-gradient(180deg, rgba(12,14,18,0.45) 0%, transparent 40%, rgba(12,14,18,0.9) 100%)',
                              }}
                            />
                          </div>
                          <div className="relative z-10 flex items-start justify-between p-1">
                            <span className="rounded-[2px] bg-[#C8A97E] px-1 py-0.5 text-[9px] font-bold tabular-nums text-[#111317]">
                              B{slotIdx - 1}
                            </span>
                            <div className="flex gap-0.5">
                              <button
                                type="button"
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  playCardSelect();
                                  setDetailChar(char);
                                }}
                                aria-label={`Detail ${char.name}`}
                                className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-[2px] bg-[#111317]/85 text-[#ECEEF2] hover:bg-[#0184FF]"
                              >
                                <Info className="h-2.5 w-2.5" />
                              </button>
                              <button
                                type="button"
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleUnequipSlot(slotIdx);
                                }}
                                aria-label={`Keluarkan ${char.name}`}
                                className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-[2px] bg-[#111317]/85 text-[#ECEEF2] hover:bg-[#C76D6D]"
                              >
                                <X className="h-2.5 w-2.5" />
                              </button>
                            </div>
                          </div>
                          <div className="relative z-10 mt-auto p-1.5">
                            <p className="truncate font-display text-[11.5px] font-bold text-white">
                              {char.name.split(' ')[0]}
                            </p>
                          </div>
                        </>
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-0.5 text-[10px] text-[var(--text-secondary)]">
                          <Plus className="h-3.5 w-3.5" />
                          <span>Belakang 0{slotIdx - 1}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
        <div className="grid h-[126px] grid-cols-4 gap-1.5 sm:h-[146px] sm:gap-2 md:min-h-0 md:flex-1 md:px-1 [@media(max-height:500px)]:h-auto [@media(max-height:500px)]:min-h-[120px]">
          {slots.map((charId, slotIdx) => {
            const char = charId ? getCharacterById(charId) : null;
            const visuals = char ? resolveCharacterVisuals(char, equippedSkins) : null;
            const el = char ? ELEMENTS[char.element] : null;
            const isDropHighlight =
              pointerDrag?.isDragging && hoveredSlotIdx === slotIdx;

            return (
              <div
                key={`lineup-slot-${slotIdx}`}
                data-lineup-drop-slot={slotIdx}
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
                className={`clip-lineup-slant group relative flex h-full flex-col overflow-hidden rounded-[2px] border transition ${
                  char ? 'touch-none select-none' : ''
                } ${
                  isDropHighlight
                    ? 'border-[#0184FF] bg-[var(--bg-elevated)] ring-1 ring-[#0184FF]'
                    : char
                      ? selectionLocked
                        ? 'border-[var(--accent-sage)]/55 bg-[#111317]'
                        : 'cursor-grab border-[var(--border-subtle)] bg-[#111317] hover:border-[#0184FF] active:cursor-grabbing'
                      : 'border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 hover:border-[#C8A97E]/55'
                }`}
              >
                {char && visuals ? (
                  <>
                    {/* Background Full-Height Portrait (zero scale/stretch; crisp brightness hover) */}
                    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#111317]">
                      <CharacterArt
                        src={visuals.portrait}
                        fallbackSrc={visuals.fallbackPortrait}
                        alt={char.name}
                        name={char.name}
                        ambientColor={char.ambientColor}
                        className="h-full w-full object-cover object-top transition duration-200 group-hover:brightness-110"
                      />
                      <div
                        className="absolute inset-0 transition-opacity duration-200 group-hover:opacity-80"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(12,14,18,0.48) 0%, transparent 32%, transparent 48%, rgba(12,14,18,0.92) 100%)',
                        }}
                      />
                    </div>

                    {/* Top Bar: Slot index + Detail & Unequip (×) */}
                    <div className="relative z-10 flex items-start justify-between gap-1 p-1.5 lg:pl-3.5">
                      <div className="flex flex-col items-start gap-0.5">
                        <span className="rounded-[2px] bg-[#111317]/85 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[#C8A97E]">
                          0{slotIdx + 1}
                        </span>
                        {visuals.isAltSkin && (
                          <span className="rounded-[2px] bg-[#C8A97E] px-1 py-0.5 text-[8.5px] font-bold leading-none text-[#111317]">
                            Alt
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col gap-1 sm:flex-row">
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            playCardSelect();
                            setDetailChar(char);
                          }}
                          title={`Detail ${char.name}`}
                          aria-label={`Detail ${char.name}`}
                          className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-[2px] bg-[#111317]/85 text-[#ECEEF2] transition hover:bg-[#0184FF] hover:text-white active:scale-[0.95] sm:h-6 sm:w-6"
                        >
                          <Info className="h-3 w-3" />
                        </button>
                        {!selectionLocked && (
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUnequipSlot(slotIdx);
                            }}
                            title="Kosongkan Slot"
                            aria-label={`Keluarkan ${char.name}`}
                            className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-[2px] bg-[#111317]/85 text-[#ECEEF2] transition hover:bg-[#C76D6D] hover:text-white active:scale-[0.95] sm:h-6 sm:w-6"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Bottom Identity: Class Badge + Name */}
                    <div className="relative z-10 mt-auto space-y-1 p-1.5 sm:p-2 lg:pr-3.5">
                      <div className="flex flex-wrap items-center gap-1">
                        <ClassBadge character={char} size="xs" />
                        <span
                          className={`hidden rounded-[2px] px-1 py-0.5 text-[8.5px] font-bold leading-none sm:inline ${el.badgeClass}`}
                        >
                          {char.element}
                        </span>
                      </div>
                      <p className="truncate font-display text-[12px] font-bold leading-tight text-white sm:text-[14px]">
                        {char.name.split(' ')[0]}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-center">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                      <Plus className="h-3.5 w-3.5" />
                    </span>
                    <span className="font-display text-[11px] font-bold tabular-nums text-[var(--text-secondary)]">
                      Slot 0{slotIdx + 1}
                    </span>
                    <span className="hidden text-[10px] text-[var(--text-secondary)]/70 sm:inline">
                      {isDropHighlight ? 'Lepas di sini' : 'Kosong'}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        )}
      </section>

      {/* ================================================================
          RIGHT SIDE (~58% Desktop/Landscape): Class/Faction Filters, Actions & 3-Col Grid
         ================================================================ */}
      <section className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 sm:p-3 md:w-[58%] [@media(max-height:500px)]:gap-1.5 [@media(max-height:500px)]:p-2">
        {/* Right Top Controls */}
        <div className="shrink-0 space-y-2 border-b border-[var(--border-subtle)] pb-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Class Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1 rounded-[2px] bg-[var(--bg-canvas)] p-0.5">
              {CHARACTER_CLASSES.map((cls) => {
                const active = classFilter === cls.id;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => {
                      playCardSelect();
                      setClassFilter(cls.id);
                    }}
                    className={`cursor-pointer rounded-[2px] px-2.5 py-1 text-[11.5px] font-semibold transition active:scale-[0.97] ${
                      active
                        ? 'bg-[#0184FF] text-white'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {cls.label}
                  </button>
                );
              })}
            </div>

            {/* Action Controls: Rekomendasi Lineup + Clear All */}
            {!selectionLocked && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playSfx('modal_open');
                    setShowRecommendedModal(true);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] bg-[var(--accent-gold)]/15 px-2.5 py-1 text-[11.5px] font-semibold text-[var(--accent-gold)] transition hover:bg-[var(--accent-gold)] hover:text-[#111317] active:scale-[0.97]"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>Rekomendasi</span>
                </button>

                <button
                  type="button"
                  disabled={slots.filter(Boolean).length === 0}
                  onClick={handleClearAllSlots}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--accent-coral)] transition hover:bg-[var(--accent-coral)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 active:scale-[0.97]"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Clear All</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Faction Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1">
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
                    className={`cursor-pointer rounded-[2px] px-2.5 py-1 text-[11px] font-semibold transition active:scale-[0.97] ${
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

            <span className="text-[11.5px] font-medium tabular-nums text-[var(--text-secondary)]">
              {visibleLineup.length} Karakter
            </span>
          </div>
        </div>

        {/* Scrollable 3-Column Square Character Grid */}
        <div
          className={`roster-no-select select-none min-h-0 flex-1 pr-1 ${
            pointerDrag?.isDragging ? 'overflow-hidden touch-none' : 'overflow-y-auto'
          }`}
        >
          <div className="grid grid-cols-2 gap-2.5 pb-1 sm:grid-cols-3">
            {visibleLineup.map((char, idx) => {
              const isOwned = ownedCharacters.includes(char.id);
              const assignedSlotIdx = slots.indexOf(char.id);
              return (
                <CharacterCard
                  key={char.id}
                  char={char}
                  index={idx}
                  isOwned={isOwned}
                  assignedSlotIdx={assignedSlotIdx}
                  equippedSkins={equippedSkins}
                  selectionLocked={selectionLocked}
                  showStatsStrip={false}
                  onStartPointerDrag={startPointerDrag}
                  onToggleSelect={handleToggleCollectionChar}
                  onOpenDetail={(c) => setDetailChar(c)}
                  onOpenSkinPicker={(c) => setSkinPickerChar(c)}
                />
              );
            })}
          </div>

          {visibleLineup.length === 0 && (
            <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-8 text-center text-[13px] text-[var(--text-secondary)]">
              Tidak ada karakter yang cocok dengan filter Class / Fraksi ini.
            </div>
          )}
        </div>
      </section>

      {/* Floating Drag Ghost (Portal ke document.body agar tidak terpotong overflow-y-auto) */}
      {pointerDrag?.isDragging &&
        draggingChar &&
        draggingVisuals &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="roster-no-select select-none pointer-events-none fixed left-0 top-0 z-50 flex w-44 items-center gap-2.5 rounded-[2px] bg-[var(--bg-surface)] p-2 text-[var(--text-primary)] shadow-2xl ring-1 ring-[var(--accent-astral)] will-change-transform"
            style={{
              transform: `translate3d(${pointerDrag.x - 88}px, ${pointerDrag.y - 28}px, 0)`,
            }}
          >
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-[2px]">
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

      {/* Character Detail Modal */}
      <CharacterDetailModal
        character={detailChar}
        isOwned={detailChar ? ownedCharacters.includes(detailChar.id) : false}
        isEquippedInLineup={detailChar ? slots.includes(detailChar.id) : false}
        equippedSkins={equippedSkins}
        ownedSkins={ownedSkins}
        onSelectSkin={onSelectSkin}
        onToggleEquipLineup={(charId) => handleToggleCollectionChar(charId)}
        onGoToShop={onGoToShop}
        onClose={() => setDetailChar(null)}
      />

      {/* Recommended Lineups Modal */}
      <RecommendedLineupsModal
        isOpen={showRecommendedModal}
        ownedCharacters={ownedCharacters}
        equippedSkins={equippedSkins}
        onApplyLineup={handleApplyRecommended}
        onOpenDetail={(char) => {
          setShowRecommendedModal(false);
          setDetailChar(char);
        }}
        onClose={() => setShowRecommendedModal(false)}
      />

      {/* Quick Inline Skin Selector Modal (via ModalShell agar bebas terpotong) */}
      <ModalShell
        isOpen={Boolean(skinPickerChar)}
        onClose={() => setSkinPickerChar(null)}
        title={skinPickerChar?.name || 'Wardrobe Skin'}
        subtitle="Wardrobe Skin"
        icon={Shirt}
        maxWidthClass="max-w-md"
      >
        {skinPickerChar && (
          <div className="space-y-2.5">
            {(() => {
              const isDefaultActive = !equippedSkins[skinPickerChar.id];
              return (
                <div
                  className={`flex items-center justify-between gap-3 rounded-[2px] p-2.5 ${
                    isDefaultActive
                      ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-astral)]'
                      : 'bg-[var(--bg-surface)]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-[2px]">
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
                    className={`shrink-0 rounded-[2px] px-3 py-1.5 font-display text-[12px] font-bold active:scale-[0.97] ${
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
                  className={`flex items-center justify-between gap-3 rounded-[2px] p-2.5 ${
                    isSkinActive
                      ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-gold)]'
                      : 'bg-[var(--bg-surface)]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-[2px]">
                      <CharacterArt
                        src={skin.portraitUrl}
                        fallbackSrc={skinPickerChar.portrait}
                        alt={skin.name}
                        name={skinPickerChar.name}
                        ambientColor={skinPickerChar.ambientColor}
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="inline-block rounded-[2px] bg-[var(--accent-gold)]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-gold)]">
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
                      className={`shrink-0 rounded-[2px] px-3 py-1.5 font-display text-[12px] font-bold active:scale-[0.97] ${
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
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[2px] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--accent-gold)] hover:bg-[var(--accent-gold)] hover:text-[#111317] active:scale-[0.97]"
                    >
                      <Sparkles className="h-3 w-3" />
                      Ke Shop
                    </button>
                  ) : (
                    <span className="shrink-0 rounded-[2px] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-secondary)]">
                      Terkunci
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </ModalShell>
    </div>
  );
}
