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

export default function EventQuestModal({
  isOpen,
  eventQuests,
  ownedCharacters = [],
  feedbackMessage = '',
  onClaimMahoraga,
  onClose,
}) {
  const [countdown, setCountdown] = useState(() => getEventCountdown());

  useEffect(() => {
    if (!isOpen) return undefined;
    setCountdown(getEventCountdown());
    const id = setInterval(() => setCountdown(getEventCountdown()), 60000);
    return () => clearInterval(id);
  }, [isOpen]);

  if (!isOpen) return null;

  const mahoraga = getCharacterById('mahoraga');
  const allComplete = areAllEventQuestsComplete(eventQuests);
  const claimed = Boolean(eventQuests?.mahoragaClaimed);
  const completedCount = EVENT_QUESTS_CONFIG.filter(
    (q) => (eventQuests?.[q.key] || 0) >= q.target
  ).length;
  const alreadyOwned = ownedCharacters.includes('mahoraga');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4 py-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="clip-card-chamfer relative w-full max-w-2xl bg-gradient-to-br from-amber-400/80 via-yellow-500/70 to-rose-500/80 p-[1.5px] shadow-[0_0_55px_rgba(250,204,21,0.28)]"
      >
        <div className="clip-card-chamfer-inner relative max-h-[90dvh] overflow-y-auto bg-gradient-to-b from-[#13111c] via-[#0a0c15] to-[#060810] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-xs border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-widest text-amber-300">
                  <Sparkles className="h-3 w-3" /> EVENT KOLABORASI • {EVENT_TITLE}
                </span>
                <span className="inline-flex items-center gap-1 rounded-xs border border-cyan-400/40 bg-cyan-500/10 px-2 py-0.5 font-mono text-[9.5px] font-bold text-cyan-200">
                  <Clock className="h-3 w-3" />
                  {countdown.ended
                    ? 'Event Berakhir'
                    : `${countdown.days} Hari ${countdown.hours} Jam`}
                </span>
              </div>
              <h2 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
                Event Quest: Gratis Mahoraga (S-Limited)
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Progres otomatis terlacak setiap kali duel selesai ({completedCount}/{EVENT_QUESTS_CONFIG.length} misi selesai).
              </p>
            </div>
            <button
              type="button"
              onMouseEnter={playMenuHover}
              onClick={() => {
                playCardSelect();
                onClose();
              }}
              className="cursor-pointer rounded-md border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Mahoraga Grand Reward Card */}
          {mahoraga && (
            <div className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-400/45 bg-gradient-to-r from-amber-950/35 via-slate-900/90 to-slate-950 p-3.5 sm:flex-row sm:items-center">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-md border border-amber-400/60 bg-slate-950">
                <img
                  src={mahoraga.portrait}
                  alt={mahoraga.name}
                  className="h-full w-full object-cover object-top"
                />
                <span className="absolute left-1 top-1 rounded-xs bg-amber-400 px-1 py-0 font-mono text-[8px] font-black text-slate-950">
                  S-LTD
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-amber-300">
                  // GRAND EVENT REWARD • OUTER RIFT
                </p>
                <h3 className="font-display text-lg font-extrabold text-white">
                  {mahoraga.name} — {mahoraga.title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-300">
                  {mahoraga.maxHp} HP • {mahoraga.baseAtk} ATK • {mahoraga.speed} SPD.{' '}
                  <span className="text-amber-200">{mahoraga.ultimate.name}:</span>{' '}
                  {mahoraga.ultimate.desc}
                </p>
              </div>
              <div className="shrink-0">
                {claimed ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-3.5 py-2 font-display text-xs font-extrabold uppercase tracking-wider text-emerald-200">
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
                    className={`clip-tag-chamfer inline-flex items-center gap-1.5 px-4 py-2.5 font-display text-xs font-extrabold uppercase tracking-wider transition ${
                      allComplete
                        ? 'cursor-pointer bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 shadow-[0_0_24px_rgba(250,204,21,0.5)] hover:brightness-110 active:scale-95'
                        : 'cursor-not-allowed border border-slate-700 bg-slate-900 text-slate-500'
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
            <div className="mt-3 flex items-center gap-2 rounded-md border border-emerald-400/50 bg-emerald-950/40 px-3 py-2 font-mono text-xs text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>{feedbackMessage}</span>
            </div>
          )}

          {/* 4 Event Missions */}
          <div className="mt-4 space-y-2.5">
            {EVENT_QUESTS_CONFIG.map((quest, idx) => {
              const current = Math.min(quest.target, eventQuests?.[quest.key] || 0);
              const pct = Math.round((current / quest.target) * 100);
              const done = current >= quest.target;
              const Icon = idx % 2 === 0 ? Swords : Shield;

              return (
                <div
                  key={quest.key}
                  className={`rounded-lg border p-3 ${
                    done
                      ? 'border-emerald-500/45 bg-emerald-950/20'
                      : 'border-slate-800 bg-slate-900/75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${
                          done
                            ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                            : 'border-slate-700 bg-slate-950 text-amber-300'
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
                        <p className="text-xs text-slate-400">{quest.desc}</p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-xs px-2 py-0.5 font-mono text-xs font-bold ${
                        done
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-950 text-amber-300'
                      }`}
                    >
                      {current}/{quest.target}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-950">
                    <div
                      className={`h-full transition-all duration-300 ${
                        done
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                          : 'bg-gradient-to-r from-amber-500 to-yellow-300'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
