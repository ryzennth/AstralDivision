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
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#111827] px-4 py-3">
        <div>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-widest text-amber-300">
            <Sparkles className="h-3 w-3" /> EVENT KOLABORASI • {EVENT_TITLE}
          </span>
          <h3 className="mt-0.5 font-display text-lg font-bold text-white">
            Misi Klaim Mahoraga Gratis ({completedCount}/{EVENT_QUESTS_CONFIG.length})
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-md border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 font-mono text-[10.5px] font-bold text-cyan-300">
          <Clock className="h-3.5 w-3.5" />
          {countdown.ended
            ? 'Event Berakhir'
            : `${countdown.days} Hari ${countdown.hours} Jam`}
        </span>
      </div>

      {/* Mahoraga Grand Reward Card */}
      {mahoraga && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-400/35 bg-[#111827] p-4 sm:flex-row sm:items-center">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-amber-400/50 bg-[#0A0E17]">
            <img
              src={mahoraga.portrait}
              alt={mahoraga.name}
              className="h-full w-full object-cover object-top"
            />
            <span className="absolute left-1 top-1 rounded bg-amber-400 px-1 font-mono text-[8px] font-black text-slate-950">
              S-LTD
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-amber-300">
              // GRAND REWARD • OUTER RIFT
            </p>
            <h4 className="font-display text-lg font-bold text-white">
              {mahoraga.name} — {mahoraga.title}
            </h4>
            <p className="mt-0.5 text-xs text-slate-300">
              {mahoraga.maxHp} HP • {mahoraga.baseAtk} ATK • {mahoraga.speed} SPD.{' '}
              <span className="text-amber-300">{mahoraga.ultimate.name}:</span>{' '}
              {mahoraga.ultimate.desc}
            </p>
          </div>
          <div className="shrink-0">
            {claimed ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-emerald-300">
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
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 font-display text-xs font-extrabold uppercase tracking-wider transition ${
                  allComplete
                    ? 'cursor-pointer bg-amber-400 text-slate-950 hover:bg-amber-300 active:scale-95'
                    : 'cursor-not-allowed border border-white/10 bg-[#0A0E17] text-slate-500'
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
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/35 px-3 py-2 font-mono text-xs text-emerald-200">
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
              className={`rounded-lg border p-3.5 ${
                done
                  ? 'border-emerald-500/40 bg-emerald-950/20'
                  : 'border-white/10 bg-[#111827]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${
                      done
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-white/10 bg-[#0A0E17] text-cyan-300'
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
                  className={`shrink-0 rounded px-2 py-0.5 font-mono text-xs font-bold ${
                    done
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-[#0A0E17] text-amber-300 border border-white/10'
                  }`}
                >
                  {current}/{quest.target}
                </span>
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#0A0E17]">
                <div
                  className={`h-full transition-all duration-300 ${
                    done ? 'bg-emerald-400' : 'bg-cyan-400'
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
        className="max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-xl border border-white/10 bg-[#0A0E17] p-5 shadow-2xl sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
          <h2 className="font-display text-lg font-bold text-white sm:text-xl">
            Event Quest: Gratis Mahoraga
          </h2>
          <button
            type="button"
            onMouseEnter={playMenuHover}
            onClick={() => {
              playCardSelect();
              onClose();
            }}
            className="cursor-pointer rounded-lg border border-white/10 bg-[#111827] p-1.5 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <EventQuestPanel
          eventQuests={eventQuests}
          ownedCharacters={ownedCharacters}
          feedbackMessage={feedbackMessage}
          onClaimMahoraga={onClaimMahoraga}
        />
      </div>
    </div>
  );
}
