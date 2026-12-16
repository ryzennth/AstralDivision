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
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#111622] px-4 py-3">
        <div>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#F59E0B]">
            <Sparkles className="h-3 w-3" /> Event Kolaborasi · {EVENT_TITLE}
          </span>
          <h3 className="mt-0.5 font-display text-lg font-bold tabular-nums text-white">
            Misi Klaim Mahoraga Gratis ({completedCount}/{EVENT_QUESTS_CONFIG.length})
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-lg border border-[#0184FF]/35 bg-[#0184FF]/10 px-2.5 py-1 font-mono text-[10.5px] font-bold tabular-nums text-[#60B0FF]">
          <Clock className="h-3.5 w-3.5" />
          {countdown.ended
            ? 'Event Berakhir'
            : `${countdown.days} Hari ${countdown.hours} Jam`}
        </span>
      </div>

      {/* Mahoraga Grand Reward Card */}
      {mahoraga && (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#111622] p-4 sm:flex-row sm:items-center">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#F59E0B]/50 bg-[#090C12]">
            <CharacterArt
              src={mahoraga.portrait}
              alt={mahoraga.name}
              name={mahoraga.name}
              ambientColor={mahoraga.ambientColor}
            />
            <span className="absolute left-1 top-1 rounded bg-[#F59E0B] px-1 font-mono text-[8px] font-black text-slate-950">
              S-LTD
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#F59E0B]">
              Grand Reward · Outer Rift
            </p>
            <h4 className="font-display text-lg font-bold text-white">
              {mahoraga.name} — {mahoraga.title}
            </h4>
            <p className="mt-0.5 text-xs text-slate-300 tabular-nums">
              {mahoraga.maxHp} HP · {mahoraga.baseAtk} ATK · {mahoraga.speed} SPD.{' '}
              <span className="text-[#F59E0B]">{mahoraga.ultimate.name}:</span>{' '}
              {mahoraga.ultimate.desc}
            </p>
          </div>
          <div className="shrink-0">
            {claimed ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-emerald-300">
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
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 font-display text-xs font-bold uppercase tracking-wider tabular-nums transition ${
                  allComplete
                    ? 'cursor-pointer bg-[#F59E0B] text-slate-950 hover:bg-amber-400 active:scale-95'
                    : 'cursor-not-allowed border border-white/[0.08] bg-[#090C12] text-slate-500'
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
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/35 px-3 py-2 font-mono text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{feedbackMessage}</span>
        </div>
      )}

      {/* 4 Event Missions */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {EVENT_QUESTS_CONFIG.map((quest, idx) => {
          const current = Math.min(quest.target, eventQuests?.[quest.key] || 0);
          const pct = Math.round((current / quest.target) * 100);
          const done = current >= quest.target;
          const Icon = idx % 2 === 0 ? Swords : Shield;

          return (
            <div
              key={quest.key}
              className={`rounded-xl border p-3.5 ${
                done
                  ? 'border-emerald-500/40 bg-[#111622]'
                  : 'border-white/[0.08] bg-[#111622]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                      done
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-white/[0.08] bg-[#090C12] text-[#0184FF]'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Icon className="h-4 w-4" />
                    )}
                  </span>
                  <div>
                    <h4 className="font-display text-sm font-bold text-white">
                      {quest.title}
                    </h4>
                    <p className="mt-0.5 text-xs text-slate-400">{quest.desc}</p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-xs font-bold tabular-nums ${
                    done
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'border border-white/[0.08] bg-[#090C12] text-[#F59E0B]'
                  }`}
                >
                  {current}/{quest.target}
                </span>
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#090C12]">
                <div
                  className={`h-full transition-all duration-300 ${
                    done ? 'bg-emerald-400' : 'bg-[#0184FF]'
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
        className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#182030] shadow-2xl"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#111622] px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#F59E0B]">
              <Gift className="h-4 w-4" />
            </div>
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#F59E0B]">
                Event Quest
              </p>
              <h2 className="font-display text-lg font-bold text-white">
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
            className="cursor-pointer rounded-xl border border-white/[0.08] bg-[#090C12] p-1.5 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto bg-[#090C12] p-4 sm:p-5">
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
