import {
  Check,
  Info,
  Lock,
  Plus,
  Shield,
  Shirt,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  ELEMENTS,
  getCharacterClass,
  getCharacterObtainLabel,
  getCharacterPassiveText,
  getCharacterUltimateText,
} from '../data/characters.js';
import {
  getSkinsForCharacter,
  resolveCharacterVisuals,
} from '../data/skins.js';
import { playSfx } from '../lib/sfx.js';
import { useInfoMode } from '../utils/infoMode.js';
import CharacterArt from './CharacterArt.jsx';
import ClassBadge from './shared/ClassBadge.jsx';
import InfoModeToggle from './shared/InfoModeToggle.jsx';
import ModalShell from './shared/ModalShell.jsx';

const TARGET_LABEL = {
  single_enemy: 'Single Enemy',
  two_enemies: '2 Enemies',
  all_enemies: 'All Enemies (AoE)',
  lowest_enemy: 'Lowest HP Enemy',
  all_allies: 'All Allies',
};

export default function CharacterDetailModal({
  character,
  isOwned = false,
  isEquippedInLineup = false,
  equippedSkins = {},
  ownedSkins = [],
  onSelectSkin,
  onToggleEquipLineup,
  onGoToShop,
  onClose,
}) {
  const [infoMode] = useInfoMode();
  if (!character) return null;

  const visuals = resolveCharacterVisuals(character, isOwned ? equippedSkins : {});
  const el = ELEMENTS[character.element] || ELEMENTS.PUR;
  const classMeta = getCharacterClass(character);
  const charSkins = getSkinsForCharacter(character.id);
  const obtainLabel = getCharacterObtainLabel(character);
  const isLimited = character.pool === 'limited';
  const passiveText = getCharacterPassiveText(character, infoMode);
  const ultimateText = getCharacterUltimateText(character, infoMode);

  return (
    <ModalShell
      isOpen={Boolean(character)}
      onClose={onClose}
      title={character.name}
      subtitle={`${character.title} · ${character.origin || 'Astral Division'}`}
      icon={Info}
      headerExtra={<InfoModeToggle compact />}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        {/* Top Artwork Pair: Portrait (1:1) + Ultimate Banner (16:9) */}
        <div className="grid gap-3 sm:grid-cols-[168px_1fr]">
          <div className="relative aspect-[5/4] overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[#111317] sm:aspect-square">
            <CharacterArt
              src={visuals.portrait}
              fallbackSrc={visuals.fallbackPortrait}
              alt={character.name}
              name={character.name}
              ambientColor={character.ambientColor}
              className={`h-full w-full object-cover object-top ${
                !isOwned ? 'grayscale brightness-80' : ''
              }`}
            />
            {!isOwned && (
              <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-[2px] bg-[#181B21]/90 px-2 py-0.5 text-[10.5px] font-bold text-[#C8A97E]">
                <Lock className="h-3 w-3" /> {obtainLabel}
              </span>
            )}
          </div>

          <div className="flex flex-col justify-between gap-3">
            <div className="relative aspect-video w-full overflow-hidden rounded-[2px] border border-[var(--border-subtle)] bg-[#111317]">
              <CharacterArt
                src={visuals.ultimateArt}
                fallbackSrc={visuals.fallbackUltimateArt || visuals.portrait}
                alt={`${character.name} Ultimate`}
                name={character.name}
                ambientColor={character.ambientColor}
                className="h-full w-full object-cover object-center"
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                style={{
                  background:
                    'linear-gradient(180deg, transparent 0%, rgba(12,14,18,0.92) 100%)',
                }}
              >
                <span className="text-[11px] font-semibold text-[#C8A97E]">
                  Ultimate Cut-in · {character.ultimate.name}
                </span>
                {visuals.skin && (
                  <span className="rounded-[2px] bg-[#C8A97E] px-1.5 py-0.5 text-[10px] font-bold text-[#111317]">
                    {visuals.skin.name}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <ClassBadge character={character} showRoleSubtitle />
                <span
                  className={`rounded-[2px] border px-2 py-0.5 text-[11px] font-bold ${el.badgeClass}`}
                >
                  {el.code} · {el.name}
                </span>
                <span
                  className={`rounded-[2px] px-2 py-0.5 text-[11px] font-bold ${
                    isLimited
                      ? 'bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  {isLimited ? 'S-Limited' : 'S-Standard'}
                </span>
              </div>

              {isOwned && onToggleEquipLineup && (
                <button
                  type="button"
                  onClick={() => {
                    playSfx('card_drop');
                    onToggleEquipLineup(character.id);
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] px-3 py-1.5 font-display text-[12.5px] font-bold transition active:scale-[0.97] ${
                    isEquippedInLineup
                      ? 'bg-[var(--accent-coral)]/15 text-[var(--accent-coral)] hover:bg-[var(--accent-coral)] hover:text-white'
                      : 'bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90'
                  }`}
                >
                  {isEquippedInLineup ? (
                    <>
                      <X className="h-3.5 w-3.5" /> Keluarkan dari Lineup
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5" /> Masukkan ke Lineup
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Core Stats */}
        <div className="grid grid-cols-3 gap-2.5 tabular-nums">
          <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-center">
            <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
              Max HP
            </span>
            <span className="font-display text-[20px] font-bold text-[var(--accent-sage)]">
              {character.maxHp}
            </span>
          </div>
          <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-center">
            <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
              Base ATK
            </span>
            <span className="font-display text-[20px] font-bold text-[var(--accent-gold)]">
              {character.baseAtk}
            </span>
          </div>
          <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-center">
            <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
              Speed (SPD)
            </span>
            <span className="font-display text-[20px] font-bold text-[var(--accent-astral)]">
              {character.speed}
            </span>
          </div>
        </div>

        {/* Passive, Class / Basic Skill, Ultimate */}
        <div className="space-y-2.5">
          <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
            <div className="flex items-center justify-between gap-2 text-[12px] font-bold text-[var(--accent-astral)]">
              <span className="inline-flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5" />
                <span>Skill Pasif</span>
              </span>
              <span className="text-[10.5px] font-semibold text-[var(--text-secondary)]">
                {infoMode === 'lite' ? 'Mode Lite' : 'Mode Lengkap'}
              </span>
            </div>
            <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-primary)]">
              {passiveText}
            </p>
          </div>

          <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
            <div className="flex items-center gap-1.5 text-[12px] font-bold text-[var(--accent-sage)]">
              <Swords className="h-3.5 w-3.5" />
              <span>Peran Kelas &amp; Aksi Clash ({classMeta.label} · {classMeta.roleLabel})</span>
            </div>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
              {infoMode === 'lite'
                ? `Unit ${classMeta.label} beraksi di fase Clash sesuai urutan SPD (${character.speed}).`
                : `Pada fase Clash, unit ini melancarkan serangan berdasar urutan SPD (${character.speed}) dengan skala Base ATK ${character.baseAtk} serta berinteraksi dengan Shared Action, Effect, dan Chaos Cards sesuai elemen ${el.label}.`}
            </p>
          </div>

          <div className="rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[12px] font-bold text-[var(--accent-gold)]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Ultimate · {character.ultimate.name}</span>
              </div>
              <span className="rounded-[2px] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                Target: {TARGET_LABEL[character.ultimate.targetType] || character.ultimate.targetType}
              </span>
            </div>
            <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-primary)]">
              {ultimateText}
            </p>
          </div>
        </div>

        {/* Skin / Wardrobe Selector */}
        {charSkins.length > 0 && (
          <section className="space-y-2 rounded-[2px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[13px] font-bold text-[var(--text-primary)]">
                <Shirt className="h-4 w-4 text-[var(--accent-gold)]" />
                <span>Pilihan Skin / Alt View</span>
              </div>
              {onGoToShop && (
                <button
                  type="button"
                  onClick={() => {
                    playSfx('tab_switch');
                    onClose?.();
                    onGoToShop();
                  }}
                  className="cursor-pointer text-[12px] font-semibold text-[var(--accent-astral)] hover:underline"
                >
                  Buka Shop →
                </button>
              )}
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {/* Default */}
              {(() => {
                const isDefaultActive = !equippedSkins[character.id];
                return (
                  <div
                    className={`flex items-center justify-between gap-2.5 rounded-[2px] p-2.5 ${
                      isDefaultActive
                        ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-astral)]'
                        : 'bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-[2px]">
                        <CharacterArt
                          src={character.portrait}
                          alt={character.name}
                          name={character.name}
                          ambientColor={character.ambientColor}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-display text-[13px] font-bold text-[var(--text-primary)]">
                          Default Appearance
                        </p>
                        <p className="truncate text-[11px] text-[var(--text-secondary)]">
                          {character.title}
                        </p>
                      </div>
                    </div>
                    {isOwned && onSelectSkin && (
                      <button
                        type="button"
                        disabled={isDefaultActive}
                        onClick={() => {
                          playSfx('equip_success');
                          onSelectSkin(character.id, null);
                        }}
                        className={`shrink-0 rounded-[2px] px-2.5 py-1 text-[11.5px] font-bold ${
                          isDefaultActive
                            ? 'cursor-default bg-[var(--bg-surface)] text-[var(--accent-astral)]'
                            : 'cursor-pointer bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90'
                        }`}
                      >
                        {isDefaultActive ? 'Dipakai' : 'Pasang'}
                      </button>
                    )}
                  </div>
                );
              })()}

              {/* Alt Skins */}
              {charSkins.map((skin) => {
                const isSkinOwned = ownedSkins.includes(skin.id);
                const isSkinActive = equippedSkins[character.id] === skin.id;
                return (
                  <div
                    key={skin.id}
                    className={`flex items-center justify-between gap-2.5 rounded-[2px] p-2.5 ${
                      isSkinActive
                        ? 'bg-[var(--bg-elevated)] ring-1 ring-[var(--accent-gold)]'
                        : 'bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-[2px]">
                        <CharacterArt
                          src={skin.portraitUrl}
                          fallbackSrc={character.portrait}
                          alt={skin.name}
                          name={character.name}
                          ambientColor={character.ambientColor}
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="inline-block rounded-[2px] bg-[var(--accent-gold)]/15 px-1 text-[9.5px] font-semibold text-[var(--accent-gold)]">
                          {skin.edition}
                        </span>
                        <p className="truncate font-display text-[13px] font-bold text-[var(--text-primary)]">
                          {skin.name}
                        </p>
                      </div>
                    </div>

                    {isOwned && isSkinOwned && onSelectSkin ? (
                      <button
                        type="button"
                        disabled={isSkinActive}
                        onClick={() => {
                          playSfx('equip_success');
                          onSelectSkin(character.id, skin.id);
                        }}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-[2px] px-2.5 py-1 text-[11.5px] font-bold ${
                          isSkinActive
                            ? 'cursor-default bg-[var(--bg-surface)] text-[var(--accent-gold)]'
                            : 'cursor-pointer bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90'
                        }`}
                      >
                        {isSkinActive ? (
                          <>
                            <Check className="h-3 w-3" /> Dipakai
                          </>
                        ) : (
                          'Pasang'
                        )}
                      </button>
                    ) : (
                      <span className="shrink-0 rounded-[2px] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-secondary)]">
                        {isSkinOwned ? 'Char Terkunci' : 'Di Shop'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </ModalShell>
  );
}
