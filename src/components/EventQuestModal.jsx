import { useEffect, useState } from 'react';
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
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-white/[0.08] bg-[#1A1C21] px-4 py-3">
        <div>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#C8A97E]">
            <Sparkles className="h-3 w-3" /> Event Kolaborasi · {EVENT_TITLE}
          </span>
          <h3 className="mt-0.5 font-display text-lg font-bold tabular-nums text-[#ECEEF2]">
            Misi Klaim Mahoraga Gratis ({completedCount}/{EVENT_QUESTS_CONFIG.length})
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#5B8FB9]/40 bg-[#5B8FB9]/10 px-2.5 py-1 font-mono text-[10.5px] font-bold tabular-nums text-[#5B8FB9]">
          <Clock className="h-3.5 w-3.5" />
          {countdown.ended
            ? 'Event Berakhir'
            : `${countdown.days} Hari ${countdown.hours} Jam`}
        </span>
      </div>

      {mahoraga && (
        <div className="flex flex-col gap-3 rounded-[4px] border border-[#C8A97E]/45 bg-[#1A1C21] p-4 sm:flex-row sm:items-center">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[4px] border border-[#C8A97E]/50 bg-[#121316]">
            <CharacterArt
              src={mahoraga.portrait}
              alt={mahoraga.name}
              name={mahoraga.name}
              ambientColor={mahoraga.ambientColor}
            />
            <span className="absolute left-1 top-1 rounded-[2px] bg-[#C8A97E] px-1 font-mono text-[8px] font-bold text-[#121316]">
              S-LTD
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#C8A97E]">
              Grand Reward · Outer Rift
            </p>
            <h4 className="font-display text-lg font-bold text-[#ECEEF2]">
              {mahoraga.name} — {mahoraga.title}
            </h4>
            <p className="mt-0.5 text-xs text-[#9499A6] tabular-nums">
              {mahoraga.maxHp} HP · {mahoraga.baseAtk} ATK · {mahoraga.speed} SPD.{' '}
              <span className="text-[#C8A97E]">{mahoraga.ultimate.name}:</span>{' '}
              {mahoraga.ultimate.desc}
            </p>
          </div>
          <div className="shrink-0">
            {claimed ? (
              <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#6BA384]/45 bg-[#6BA384]/15 px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#6BA384]">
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
                className={`inline-flex items-center gap-1.5 rounded-[4px] px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider tabular-nums transition ${
                  allComplete
                    ? 'cursor-pointer bg-[#5B8FB9] text-[#121316] hover:bg-[#6d9ec5] active:scale-95'
                    : 'cursor-not-allowed border border-white/[0.08] bg-[#121316] text-[#9499A6]/50'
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
        <div className="flex items-center gap-2 rounded-[4px] border border-[#6BA384]/45 bg-[#6BA384]/10 px-3 py-2 font-mono text-xs text-[#6BA384]">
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
              className={`rounded-[4px] border p-3.5 ${
                done
                  ? 'border-[#6BA384]/45 bg-[#1A1C21]'
                  : 'border-white/[0.08] bg-[#1A1C21]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border ${
                      done
                        ? 'border-[#6BA384]/45 bg-[#6BA384]/15 text-[#6BA384]'
                        : 'border-white/[0.08] bg-[#121316] text-[#5B8FB9]'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Icon className="h-4 w-4" />
                    )}
                  </span>
                  <div>
                    <h4 className="font-display text-sm font-bold text-[#ECEEF2]">
                      {quest.title}
                    </h4>
                    <p className="mt-0.5 text-xs text-[#9499A6]">{quest.desc}</p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-[4px] px-2 py-0.5 font-mono text-xs font-bold tabular-nums ${
                    done
                      ? 'bg-[#6BA384]/20 text-[#6BA384]'
                      : 'border border-white/[0.08] bg-[#121316] text-[#C8A97E]'
                  }`}
                >
                  {current}/{quest.target}
                </span>
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-[2px] bg-[#121316]">
                <div
                  className={`h-full transition-all duration-300 ${
                    done ? 'bg-[#6BA384]' : 'bg-[#5B8FB9]'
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
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 py-6 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[4px] border border-white/[0.08] bg-[#23262E] shadow-2xl"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#1A1C21] px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#C8A97E]/40 bg-[#C8A97E]/10 text-[#C8A97E]">
              <Gift className="h-4 w-4" />
            </div>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#C8A97E]">
                Event Quest
              </p>
              <h2 className="font-display text-lg font-bold text-[#ECEEF2]">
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
            className="cursor-pointer rounded-[4px] border border-white/[0.08] bg-[#121316] p-1.5 text-[#9499A6] hover:text-[#ECEEF2]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto bg-[#121316] p-4 sm:p-5">
          <EventQuestPanel
            eventQuests={eventQuests}
            ownedCharacters={ownedCharacters}
            feedbackMessage={feedbackMessage}
            onClaimMahoraga={onClaimMahoraga}
          />
        </div>
      </div>
    </div>
  );
}
