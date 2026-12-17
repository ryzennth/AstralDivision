import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Clock,
  Gift,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { getCharacterById } from '../data/characters.js';
import {
  EVENT_QUESTS_CONFIG,
  EVENT_TITLE,
  areAllEventQuestsComplete,
  getEventCountdown,
} from '../engine/gachaEngine.js';
import { playCardDrop, playCardSelect, playMenuHover } from '../utils/soundFx.js';
import { useBodyScrollLock } from '../utils/useBodyScrollLock.js';
import CharacterArt from './CharacterArt.jsx';

export function EventQuestPanel({
  eventQuests,
  ownedCharacters = [],
  feedbackMessage = '',
  onClaimMahoraga,
}) {
  const [countdown, setCountdown] = useState(() => getEventCountdown());

  useEffect(() => {
    const id = setInterval(() => setCountdown(getEventCountdown()), 60000);
    return () => clearInterval(id);
  }, []);

  const mahoraga = getCharacterById('mahoraga');
  const allComplete = areAllEventQuestsComplete(eventQuests);
  const claimed = Boolean(eventQuests?.mahoragaClaimed);
  const completedCount = EVENT_QUESTS_CONFIG.filter(
    (q) => (eventQuests?.[q.key] || 0) >= q.target
  ).length;
  const alreadyOwned = ownedCharacters.includes('mahoraga');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] bg-[var(--bg-surface)] px-4 py-3.5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--accent-gold)]">
            <Sparkles className="h-3.5 w-3.5" /> Event Kolaborasi · {EVENT_TITLE}
          </span>
          <h3 className="mt-0.5 font-display text-[16px] font-bold tabular-nums text-[var(--text-primary)]">
            Misi Klaim Mahoraga Gratis ({completedCount}/{EVENT_QUESTS_CONFIG.length})
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[var(--accent-astral)]/12 px-2.5 py-1 text-[13px] font-semibold tabular-nums text-[var(--accent-astral)]">
          <Clock className="h-3.5 w-3.5" />
          {countdown.ended
            ? 'Event Berakhir'
            : `${countdown.days} Hari ${countdown.hours} Jam`}
        </span>
      </div>

      {mahoraga && (
        <div className="flex flex-col gap-3 rounded-[4px] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[4px] bg-[#111317]">
            <CharacterArt
              src={mahoraga.portrait}
              alt={mahoraga.name}
              name={mahoraga.name}
              ambientColor={mahoraga.ambientColor}
            />
            <span className="absolute left-1 top-1 rounded-[3px] bg-[#C8A97E] px-1.5 py-0.5 text-[10px] font-bold text-[#111317]">
              S-Limited
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-medium text-[var(--accent-gold)]">
              Grand Reward · Outer Rift
            </p>
            <h4 className="font-display text-[18px] font-bold text-[var(--text-primary)]">
              {mahoraga.name} — {mahoraga.title}
            </h4>
            <p className="mt-0.5 text-[13px] tabular-nums text-[var(--text-secondary)]">
              {mahoraga.maxHp} HP · {mahoraga.baseAtk} ATK · {mahoraga.speed} SPD.{' '}
              <span className="font-semibold text-[var(--accent-gold)]">{mahoraga.ultimate.name}:</span>{' '}
              {mahoraga.ultimate.desc}
            </p>
          </div>
          <div className="shrink-0">
            {claimed ? (
              <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[var(--accent-sage)]/15 px-3.5 py-2 font-display text-[13px] font-bold text-[var(--accent-sage)]">
                <CheckCircle2 className="h-4 w-4" />
                Sudah Diklaim
              </span>
            ) : (
              <button
                type="button"
                disabled={!allComplete}
                onMouseEnter={() => {
                  if (allComplete) playMenuHover();
                }}
                onClick={() => {
                  if (allComplete) {
                    playCardDrop();
                    onClaimMahoraga?.();
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-[4px] px-4 py-2.5 font-display text-[13px] font-bold tabular-nums transition active:scale-[0.97] ${
                  allComplete
                    ? 'cursor-pointer bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90'
                    : 'cursor-not-allowed bg-[var(--bg-canvas)] text-[var(--text-secondary)] opacity-60'
                }`}
              >
                <Gift className="h-4 w-4" />
                {allComplete
                  ? alreadyOwned
                    ? 'Klaim (+320 Shard)'
                    : 'Klaim Mahoraga'
                  : `Terkunci (${completedCount}/4)`}
              </button>
            )}
          </div>
        </div>
      )}

      {feedbackMessage && (
        <div className="flex items-center gap-2 rounded-[4px] bg-[var(--accent-sage)]/12 px-3 py-2 text-[13px] text-[var(--accent-sage)]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedbackMessage}</span>
        </div>
      )}

      <div className="grid gap-2.5 sm:grid-cols-2">
        {EVENT_QUESTS_CONFIG.map((quest, idx) => {
          const current = Math.min(quest.target, eventQuests?.[quest.key] || 0);
          const pct = Math.round((current / quest.target) * 100);
          const done = current >= quest.target;
          const Icon = idx % 2 === 0 ? Swords : Shield;

          return (
            <div
              key={quest.key}
              style={{ '--stagger-i': idx }}
              className="animate-stagger-item rounded-[4px] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] ${
                      done
                        ? 'bg-[var(--accent-sage)]/15 text-[var(--accent-sage)]'
                        : 'bg-[var(--bg-canvas)] text-[var(--accent-astral)]'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Icon className="h-4 w-4" />
                    )}
                  </span>
                  <div>
                    <h4 className="font-display text-[15px] font-bold text-[var(--text-primary)]">
                      {quest.title}
                    </h4>
                    <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">{quest.desc}</p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-[4px] px-2 py-0.5 text-[13px] font-bold tabular-nums ${
                    done
                      ? 'bg-[var(--accent-sage)]/15 text-[var(--accent-sage)]'
                      : 'bg-[var(--bg-canvas)] text-[var(--accent-gold)]'
                  }`}
                >
                  {current}/{quest.target}
                </span>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--bg-canvas)]">
                <div
                  className={`h-full transition-all duration-300 ${
                    done ? 'bg-[var(--accent-sage)]' : 'bg-[var(--accent-astral)]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function EventQuestModal({
  isOpen,
  eventQuests,
  ownedCharacters = [],
  feedbackMessage = '',
  onClaimMahoraga,
  onClose,
}) {
  useBodyScrollLock(isOpen);
  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="animate-backdrop-enter fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black/70 p-0 backdrop-blur-xs lg:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-enter fixed inset-0 flex h-[100dvh] max-h-none w-screen max-w-none flex-col overflow-hidden rounded-none border-0 bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl lg:static lg:inset-auto lg:h-auto lg:max-h-[88dvh] lg:w-full lg:max-w-4xl lg:rounded-2xl lg:border lg:border-[var(--border-subtle)]"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 lg:px-5 lg:py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-[4px] bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]">
              <Gift className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[13px] font-medium text-[var(--accent-gold)]">
                Event Quests
              </p>
              <h2 className="font-display text-[20px] font-bold text-[var(--text-primary)]">
                Gratis S-Limited Mahoraga
              </h2>
            </div>
          </div>
          <button
            type="button"
            onMouseEnter={playMenuHover}
            onClick={() => {
              playCardSelect();
              onClose();
            }}
            className="cursor-pointer rounded-[4px] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-[0.97]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto bg-[var(--bg-canvas)] p-3.5 sm:p-4 lg:p-5">
          <EventQuestPanel
            eventQuests={eventQuests}
            ownedCharacters={ownedCharacters}
            feedbackMessage={feedbackMessage}
            onClaimMahoraga={onClaimMahoraga}
          />
        </div>
      </div>
    </div>,
    document.body
  );
}
