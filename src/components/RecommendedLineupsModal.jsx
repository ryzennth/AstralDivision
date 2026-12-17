import { CheckCircle2, Compass, Lock, Sparkles } from 'lucide-react';
import { getCharacterById } from '../data/characters.js';
import { resolveCharacterVisuals } from '../data/skins.js';
import { playSfx } from '../lib/sfx.js';
import CharacterArt from './CharacterArt.jsx';
import ClassBadge from './shared/ClassBadge.jsx';
import ModalShell from './shared/ModalShell.jsx';

export const RECOMMENDED_LINEUPS = [
  {
    id: 'balanced_starter',
    name: 'Balanced Starter Formation',
    archetype: 'All-Rounder · 100% Starter Friendly',
    synergyNote:
      'Kombinasi seimbang Striker + Vanguard + Double Tactician: Arthur melindungi rekan samping, Hannah mendiskon Buff AP, Rihan menyegel lawan, dan Riku memperbesar ATK tiap Chaos Card.',
    ids: ['arthur', 'riku-mugen', 'hannah', 'rihan'],
  },
  {
    id: 'shield_sustain',
    name: 'Shield & Sustain Bastion',
    archetype: 'Defensive Fortress · Anti-Burst',
    synergyNote:
      'Dua Vanguard (Arthur & Mahoraga) berpadu dua Support pemulih HP & Cleanse (Aileen & Laura) untuk pertahanan berlapis serta pencurian Shield target.',
    ids: ['arthur', 'mahoraga', 'aileen', 'laura'],
  },
  {
    id: 'burst_offense',
    name: 'Burst Offense Overdrive',
    archetype: 'High Tempo DPS · Shield Piercer',
    synergyNote:
      'Dua Striker berdaya hancur tinggi (Ryomen Sukuna & Gojo Satoru) disokong pasokan Astral Energy dari Karin dan manipulasi tempo AP Kurumi.',
    ids: ['sukuna', 'gojo', 'kurumi', 'karin'],
  },
  {
    id: 'chaos_control',
    name: 'Chaos & Tempo Control',
    archetype: 'Disruption · Counter Play',
    synergyNote:
      'Han membalikkan Chaos Card negatif lawan sementara Riku menghimpun stack ATK dari tiap Chaos Card, ditemani Reina untuk card draw dan Kurumi untuk kontrol tempo.',
    ids: ['han', 'riku-mugen', 'reina', 'kurumi'],
  },
  {
    id: 'dal_spirits',
    name: 'Date A Live Synergy Squad',
    archetype: 'Spirit Resonance · Speed & AoE',
    synergyNote:
      'Tohka meruntuhkan Shield, Mio memberi AoE tembus Shield plus Team Heal, Origami memberi Shield & SPD tim, sementara Kurumi mencuri Ultimate Gauge dan menambah AP.',
    ids: ['tohka', 'mio', 'origami', 'kurumi'],
  },
];

export default function RecommendedLineupsModal({
  isOpen,
  ownedCharacters = [],
  equippedSkins = {},
  onApplyLineup,
  onOpenDetail,
  onClose,
}) {
  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Rekomendasi Lineup"
      subtitle="Preset Sinergi Formasi 4 Unit"
      icon={Compass}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-3">
        {RECOMMENDED_LINEUPS.map((rec, idx) => {
          const chars = rec.ids.map((id) => getCharacterById(id)).filter(Boolean);
          const ownedFromRec = chars.filter((c) => ownedCharacters.includes(c.id));
          const canApply = ownedFromRec.length > 0;
          const fullOwned = ownedFromRec.length === chars.length;

          return (
            <article
              key={rec.id}
              style={{ '--stagger-i': idx }}
              className="animate-stagger-item rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-[16px] font-bold text-[var(--text-primary)]">
                      {rec.name}
                    </h3>
                    <span className="rounded-[2px] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-gold)]">
                      {rec.archetype}
                    </span>
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                    {rec.synergyNote}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!canApply}
                  onClick={() => {
                    if (!canApply) return;
                    playSfx('card_drop');
                    onApplyLineup?.(ownedFromRec.map((c) => c.id), rec);
                    onClose?.();
                  }}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-[2px] px-3.5 py-2 font-display text-[12.5px] font-bold tabular-nums transition active:scale-[0.97] ${
                    canApply
                      ? 'cursor-pointer bg-[#0184FF] text-white hover:opacity-90'
                      : 'cursor-not-allowed bg-[var(--bg-canvas)] text-[var(--text-secondary)] opacity-50'
                  }`}
                >
                  {fullOwned ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Apply Lineup (4/4)
                    </>
                  ) : canApply ? (
                    <>
                      <Sparkles className="h-3.5 w-3.5" /> Apply Tersedia ({ownedFromRec.length}/4)
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" /> Belum Dimiliki
                    </>
                  )}
                </button>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {chars.map((char) => {
                  const isOwned = ownedCharacters.includes(char.id);
                  const visuals = resolveCharacterVisuals(char, isOwned ? equippedSkins : {});
                  return (
                    <button
                      key={char.id}
                      type="button"
                      onClick={() => onOpenDetail?.(char)}
                      title={`Lihat Detail ${char.name}`}
                      className={`flex cursor-pointer items-center gap-2 rounded-[2px] border border-[var(--border-subtle)] p-2 text-left transition hover:bg-[var(--bg-elevated)] ${
                        isOwned ? 'bg-[var(--bg-canvas)]' : 'bg-[var(--bg-canvas)]/50 opacity-65'
                      }`}
                    >
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[2px] bg-[#111317]">
                        <CharacterArt
                          src={visuals.portrait}
                          fallbackSrc={visuals.fallbackPortrait}
                          alt={char.name}
                          name={char.name}
                          ambientColor={char.ambientColor}
                          className={`h-full w-full object-cover object-top ${
                            !isOwned ? 'grayscale' : ''
                          }`}
                        />
                        {!isOwned && (
                          <span className="absolute inset-0 flex items-center justify-center bg-black/55">
                            <Lock className="h-3 w-3 text-[#C8A97E]" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="truncate font-display text-[12px] font-bold text-[var(--text-primary)]">
                          {char.name.split(' ')[0]}
                        </p>
                        <ClassBadge character={char} size="xs" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
    </ModalShell>
  );
}
