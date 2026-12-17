import {
  AVAILABLE_CHARACTERS,
  getCharacterAttackType,
  getCharacterById,
} from '../data/characters.js';
import { resolveCharacterVisuals } from '../data/skins.js';

export const RUSH_START_AE = 3;
export const RUSH_MAX_AE = 6;

const CHARACTER_SKILL_CATALOG = {
  'riku-mugen': {
    name: 'Ouroboros Cleave',
    cost: 2,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.72,
    breakDamage: 2,
    shortEffect: 'Serang 1 musuh (172% ATK) & kurangi 2 Break.',
  },
  hannah: {
    name: 'SHOE Salvo',
    cost: 1,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.28,
    breakDamage: 2,
    shortEffect: 'Serang 1 musuh (128% ATK) & kurangi 2 Break.',
  },
  rihan: {
    name: 'Seal Suppression',
    cost: 1,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.18,
    breakDamage: 2,
    atkDebuff: 0.15,
    shortEffect: 'Serang 1 musuh (118% ATK), -2 Break & -15% ATK-nya.',
  },
  arthur: {
    name: 'Valkyrie Rampart',
    cost: 1,
    category: 'shield',
    targetRule: 'instant',
    shieldPct: 0.15,
    shortEffect: 'Pasang Shield 15% ke semua teman & isi +25% Ult.',
  },
  laura: {
    name: 'Banner Benediction',
    cost: 1,
    category: 'heal',
    targetRule: 'instant',
    healPct: 0.17,
    shortEffect: 'Pulihkan 17% HP semua teman & isi +25% Ult.',
  },
  kaito: {
    name: 'Exorcist Execution',
    cost: 2,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.62,
    executeBonus: 0.3,
    breakDamage: 1,
    shortEffect: 'Serang 162% ATK (+30% jika HP musuh <50%) & -1 Break.',
  },
  reina: {
    name: 'Tactical Volley',
    cost: 1,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.32,
    breakDamage: 2,
    shortEffect: 'Serang 1 musuh (132% ATK) & kurangi 2 Break.',
  },
  damian: {
    name: 'Bloodward Counter',
    cost: 1,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.3,
    lifestealPct: 0.3,
    breakDamage: 1,
    shortEffect: 'Serang 130% ATK, serap 30% damage jadi HP & -1 Break.',
  },
  han: {
    name: 'Sunder Sky Slash',
    cost: 2,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.58,
    breakDamage: 2,
    shortEffect: 'Serang 1 musuh (158% ATK) & kurangi 2 Break.',
  },
  aileen: {
    name: 'Dawn Sanctuary',
    cost: 1,
    category: 'heal',
    targetRule: 'instant',
    healPct: 0.16,
    shieldPct: 0.08,
    shortEffect: 'Pulihkan 16% HP & pasang 8% Shield untuk tim.',
  },
  karin: {
    name: 'Astral Relay',
    cost: 1,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.15,
    teamUltBoost: 15,
    breakDamage: 1,
    shortEffect: 'Serang 115% ATK (-1 Break) & isi +15% Ult tim.',
  },
  ryan: {
    name: 'Rift Breaker',
    cost: 2,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.65,
    vsShieldBonus: 0.3,
    breakDamage: 2,
    shortEffect: 'Serang 165% ATK (+30% ke musuh ber-Shield) & -2 Break.',
  },
  gojo: {
    name: 'Limitless: Red',
    cost: 2,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.78,
    breakDamage: 2,
    shortEffect: 'Serang 1 musuh (178% ATK) & kurangi 2 Break.',
  },
  sukuna: {
    name: 'Dismantle Barrage',
    cost: 2,
    category: 'aoe_attack',
    targetRule: 'instant',
    atkMult: 1.0,
    breakDamage: 1,
    shortEffect: 'Tebas semua musuh (100% ATK) & -1 Break tiap target.',
  },
  mahoraga: {
    name: 'Wheel Adaptation',
    cost: 1,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.25,
    selfShieldPct: 0.16,
    breakDamage: 2,
    shortEffect: 'Serang 125% ATK (-2 Break) & pasang Shield sendiri.',
  },
  kurumi: {
    name: 'Zaphkiel Shot',
    cost: 2,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.56,
    breakDamage: 2,
    extraUlt: 12,
    shortEffect: 'Serang 156% ATK, -2 Break & isi cepat +40% Ult.',
  },
  mio: {
    name: 'Origin Resonance',
    cost: 2,
    category: 'aoe_attack',
    targetRule: 'instant',
    atkMult: 0.96,
    breakDamage: 1,
    shortEffect: 'Serang semua musuh (96% ATK) & -1 Break tiap target.',
  },
  origami: {
    name: 'Metatron Guard',
    cost: 1,
    category: 'shield',
    targetRule: 'instant',
    shieldPct: 0.16,
    shortEffect: 'Pasang Shield 16% ke semua teman & isi +25% Ult.',
  },
  tohka: {
    name: 'Sandalphon Thrust',
    cost: 2,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.68,
    shatterShield: true,
    breakDamage: 2,
    shortEffect: 'Hancurkan 75% Shield musuh, serang 168% ATK & -2 Break.',
  },
  saitama: {
    name: 'Consecutive Normal Punches',
    cost: 2,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.65,
    breakDamage: 3,
    shortEffect: 'Pukulan beruntun 165% ATK ke 1 musuh & hantam -3 Break.',
  },
  'cosmic-garou': {
    name: 'Nuclear Fission',
    cost: 2,
    category: 'aoe_attack',
    targetRule: 'instant',
    atkMult: 1.05,
    breakDamage: 2,
    shortEffect: 'Ledakan area 105% ATK ke semua musuh & -2 Break.',
  },
  khufra: {
    name: "Tyrant's Revenge",
    cost: 1,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.32,
    selfShieldPct: 0.16,
    breakDamage: 2,
    shortEffect: 'Hantam 1 musuh (132% ATK), -2 Break & pasang 16% Shield diri.',
  },
  nolan: {
    name: 'Expansion Gauge',
    cost: 2,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.58,
    vsShieldBonus: 0.25,
    pierceShieldRatio: 0.5,
    breakDamage: 2,
    shieldBonusBreak: 1,
    shortEffect: 'Tebas tembus 50% Shield (158% ATK), -2 Break (-3 jika musuh ber-Shield).',
  },
};

let seqCounter = 1;
const nextUid = (prefix = 'rb') => `${prefix}-${Date.now()}-${seqCounter++}`;

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getEnemyMaxBreakPips(char) {
  if (!char) return 4;
  if (char.roleClass === 'vanguard') return 5;
  if (char.roleClass === 'striker' || char.roleClass === 'executor') return 3;
  return 4;
}

export function createRushUnit(
  char,
  side,
  slotIdx,
  equippedSkins = {},
  aiDifficulty = 'normal',
  options = {}
) {
  const visuals = resolveCharacterVisuals(char, equippedSkins);
  const hpMult =
    side === 'ai'
      ? aiDifficulty === 'nightmare'
        ? 1.65
        : aiDifficulty === 'hard'
          ? 1.15
          : 1
      : 1;
  const atkMult =
    side === 'ai'
      ? aiDifficulty === 'nightmare'
        ? 1.45
        : aiDifficulty === 'hard'
          ? 1.15
          : 1
      : 1;
  const maxHp = Math.round(char.maxHp * hpMult);
  const atk = Math.round(char.baseAtk * atkMult);
  const basePips = getEnemyMaxBreakPips(char);
  const breakBonus =
    side === 'ai' && aiDifficulty === 'nightmare' ? (slotIdx < 2 ? 2 : 1) : 0;
  const maxBreakPips = basePips + breakBonus;
  const uidPrefix = options.uidPrefix || side;

  return {
    uid: `${uidPrefix}-${char.id}-${slotIdx}`,
    id: char.id,
    side,
    slot: slotIdx,
    line: slotIdx < 2 ? 'front' : 'back',
    attackType: getCharacterAttackType(char),
    name: char.name,
    title: char.title,
    roleClass: char.roleClass || 'striker',
    element: char.element,
    portrait: visuals.portrait,
    fallbackPortrait: visuals.fallbackPortrait,
    ultimateArt: visuals.ultimateArt,
    fallbackUltimateArt: visuals.fallbackUltimateArt,
    ambientColor: char.ambientColor,
    ultimate: char.ultimate,
    passiveDesc: char.passiveDesc,
    hp: maxHp,
    maxHp,
    atk,
    speed: char.speed,
    shield: 0,
    breakPips: maxBreakPips,
    maxBreakPips,
    isBroken: false,
    stunned: false,
    ultimateGauge: 0,
    hasActed: false,
    swapBuffPct: 0,
    atkDebuffTurns: 0,
    alive: true,
  };
}

function getBasicCardName(unit) {
  if (!unit) return 'Basic Strike';
  if (unit.id === 'saitama') return 'Normal Punch';
  if (unit.id === 'cosmic-garou') return 'Mode: Cosmic Strike';
  if (unit.id === 'khufra') return 'Molten Claw';
  if (unit.id === 'nolan') return 'Dimensional Slash';
  if (unit.roleClass === 'executor') return 'Execute Strike';
  if (unit.roleClass === 'vanguard') return 'Shield Bash';
  if (unit.roleClass === 'support') return 'Sanctuary Bolt';
  if (unit.roleClass === 'tactician') return 'Seal Burst';
  return unit.attackType === 'ranged' ? 'Astral Shot' : 'Blade Strike';
}

/**
 * Bangun 3 kartu signature milik unit aktif (+ kartu ke-4 Swap Card jika 1 MORE! aktif pada unit ini).
 */
export function buildCharacterDeckCards(unit, oneMoreActiveForUnit = false) {
  if (!unit) return [];
  const shortName = unit.name.split(' ')[0];

  const basicCard = {
    uid: `${unit.uid}-basic`,
    kind: 'BASIC',
    name: getBasicCardName(unit),
    cost: 0,
    aeGain: 1,
    category: 'attack',
    targetRule: 'enemy',
    breakDamage: 1,
    atkMult: 1.0,
    shortEffect: 'Serang 1 musuh (100% ATK), -1 Break & isi +1 AE.',
    ownerUid: unit.uid,
    ownerName: shortName,
  };

  const skillSpec = CHARACTER_SKILL_CATALOG[unit.id] || {
    name: `${shortName} Skill`,
    cost: 1,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.35,
    breakDamage: 2,
    shortEffect: 'Serang 1 musuh (135% ATK) & kurangi 2 Break.',
  };

  const skillCard = {
    uid: `${unit.uid}-skill`,
    kind: 'SKILL',
    name: skillSpec.name,
    cost: skillSpec.cost,
    aeGain: 0,
    category: skillSpec.category,
    targetRule: skillSpec.targetRule,
    atkMult: skillSpec.atkMult || 0,
    breakDamage: skillSpec.breakDamage || 0,
    shieldPct: skillSpec.shieldPct || 0,
    healPct: skillSpec.healPct || 0,
    selfShieldPct: skillSpec.selfShieldPct || 0,
    lifestealPct: skillSpec.lifestealPct || 0,
    executeBonus: skillSpec.executeBonus || 0,
    vsShieldBonus: skillSpec.vsShieldBonus || 0,
    pierceShieldRatio: skillSpec.pierceShieldRatio || 0,
    shieldBonusBreak: skillSpec.shieldBonusBreak || 0,
    shatterShield: Boolean(skillSpec.shatterShield),
    teamUltBoost: skillSpec.teamUltBoost || 0,
    extraUlt: skillSpec.extraUlt || 0,
    atkDebuff: skillSpec.atkDebuff || 0,
    shortEffect: skillSpec.shortEffect,
    ownerUid: unit.uid,
    ownerName: shortName,
  };

  const ultType = unit.ultimate?.targetType || 'single_enemy';
  const ultIsInstant = ultType === 'all_allies' || ultType === 'all_enemies';
  const ultAtkMult =
    unit.id === 'saitama'
      ? 2.5
      : unit.id === 'nolan'
        ? 2.35
        : unit.id === 'cosmic-garou'
          ? 1.75
          : ultType === 'all_enemies'
            ? 1.55
            : 2.25;
  const ultBreakDmg =
    ultType === 'all_allies'
      ? 0
      : unit.id === 'saitama'
        ? 3
        : unit.id === 'cosmic-garou' || unit.id === 'khufra'
          ? 2
          : ultType === 'all_enemies'
            ? 1
            : 2;
  const ultCard = {
    uid: `${unit.uid}-ultimate`,
    kind: 'ULTIMATE',
    name: unit.ultimate?.name || 'Astral Ultimate',
    cost: 0,
    aeGain: 0,
    category: 'ultimate',
    targetRule: ultIsInstant ? 'instant' : 'enemy',
    ultimateTargetType: ultType,
    breakDamage: ultBreakDmg,
    atkMult: ultAtkMult,
    pierceShieldRatio: unit.id === 'nolan' ? 0.6 : 0,
    shortEffect:
      ultType === 'all_allies'
        ? 'Pulihkan HP & pasang Shield ke seluruh rekan setim.'
        : unit.id === 'khufra'
          ? `Ledakan vulkanik ke semua musuh (${Math.round(ultAtkMult * 100)}% ATK, -3 Break Frontline / -2 Backline) & Shield diri.`
          : unit.id === 'nolan'
            ? `Burst dimensi ke 1 musuh (${Math.round(ultAtkMult * 100)}% ATK, tembus 60% Shield), -2 Break & peluang EXECUTE!.`
            : unit.id === 'mio'
              ? `Serang semua musuh (${Math.round(ultAtkMult * 100)}% ATK), -1 Break & pulihkan tim.`
              : unit.id === 'origami'
                ? `Serang musuh terlemah (${Math.round(ultAtkMult * 100)}% ATK), -2 Break & beri tim Shield.`
                : ultType === 'all_enemies'
                  ? `Serang semua musuh (${Math.round(ultAtkMult * 100)}% ATK) & kurangi ${ultBreakDmg} Break.`
                  : ultType === 'lowest_enemy'
                    ? `Serang musuh terlemah (${Math.round(ultAtkMult * 100)}% ATK) & kurangi ${ultBreakDmg} Break.`
                    : `Serangan kuat ke 1 musuh (${Math.round(ultAtkMult * 100)}% ATK) & kurangi ${ultBreakDmg} Break.`,
    isUltimate: true,
    ready: (unit.ultimateGauge || 0) >= 100,
    ownerUid: unit.uid,
    ownerName: shortName,
  };

  const deck = [basicCard, skillCard, ultCard];

  if (oneMoreActiveForUnit) {
    deck.push({
      uid: `${unit.uid}-swap`,
      kind: 'SWAP',
      name: 'Swap Card',
      cost: 0,
      aeGain: 0,
      category: 'swap',
      targetRule: 'ally',
      shortEffect: 'Oper giliran ekstra ke rekan setim + bonus +20% DMG & Shield.',
      ownerUid: unit.uid,
      ownerName: shortName,
    });
  }

  return deck;
}

export function resolveFirstPendingPlayerUid(state) {
  if (!state || state.phase === 'FINISHED') return null;
  const alive = (state.playerUnits || []).filter((u) => u.alive);
  const pending = alive.find((u) => !u.hasActed);
  return pending ? pending.uid : null;
}

function cloneState(state) {
  return {
    ...state,
    playerUnits: state.playerUnits.map((u) => ({ ...u })),
    enemyUnits: state.enemyUnits.map((u) => ({ ...u })),
    logs: [...state.logs],
    enemyHitsInRound: { ...(state.enemyHitsInRound || {}) },
  };
}

function pushLog(state, text, tone = 'system') {
  state.logs = [
    { id: nextUid('log'), round: state.round, tone, text },
    ...state.logs,
  ].slice(0, 60);
}

function checkWinner(state) {
  const playerAlive = state.playerUnits.some((u) => u.alive);
  const enemyAlive = state.enemyUnits.some((u) => u.alive);
  if (!enemyAlive && !playerAlive) {
    state.phase = 'FINISHED';
    state.winner = 'draw';
    return true;
  }
  if (!enemyAlive) {
    state.phase = 'FINISHED';
    state.winner = 'player';
    pushLog(state, 'VICTORY! Seluruh musuh telah ditumbangkan di Rush Break.', 'system');
    return true;
  }
  if (!playerAlive) {
    state.phase = 'FINISHED';
    state.winner = 'ai';
    pushLog(state, 'DEFEAT! Seluruh operatif pemain gugur.', 'system');
    return true;
  }
  return false;
}

function addUnitShield(unit, rawAmount) {
  if (!unit.alive) return 0;
  const next = Math.min(unit.maxHp, unit.shield + Math.round(rawAmount));
  const gained = Math.max(0, next - unit.shield);
  unit.shield = next;
  return gained;
}

function healUnit(unit, rawAmount) {
  if (!unit.alive) return 0;
  const next = Math.min(unit.maxHp, unit.hp + Math.round(rawAmount));
  const healed = Math.max(0, next - unit.hp);
  unit.hp = next;
  return healed;
}

function applyDamageToUnit(target, rawDamage, isBrokenHit = false, shieldPierceRatio = 0) {
  let dmg = Math.max(1, Math.round(rawDamage));
  if (isBrokenHit) {
    dmg = Math.max(1, Math.round(dmg * 1.4));
  }

  let shieldBlocked = 0;
  if (target.shield > 0) {
    const pierce = Math.min(1, Math.max(0, shieldPierceRatio || 0));
    const blockable = dmg - Math.round(dmg * pierce);
    shieldBlocked = Math.min(target.shield, blockable);
    target.shield -= shieldBlocked;
    dmg -= shieldBlocked;
  }

  target.hp = Math.max(0, target.hp - dmg);
  if (target.hp <= 0) {
    target.alive = false;
    target.stunned = false;
    target.isBroken = false;
  }

  return { hpDamage: dmg, shieldBlocked };
}

/**
 * Buat state awal Rush Break 5v5 Character-Driven (AE System)
 */
export function createRushBreakState(
  playerCharIds,
  aiDifficulty = 'normal',
  equippedSkins = {},
  ownedCharacterIds = []
) {
  const validIds = Array.isArray(playerCharIds)
    ? Array.from(
        new Set(playerCharIds.filter((id) => Boolean(getCharacterById(id))))
      ).slice(0, 5)
    : [];

  const ownedFallbackPool = Array.isArray(ownedCharacterIds)
    ? ownedCharacterIds.filter((id) => Boolean(getCharacterById(id)) && !validIds.includes(id))
    : [];
  for (const extraId of ownedFallbackPool) {
    if (validIds.length >= 5) break;
    validIds.push(extraId);
  }
  for (const char of AVAILABLE_CHARACTERS) {
    if (validIds.length >= 5) break;
    if (!validIds.includes(char.id)) validIds.push(char.id);
  }

  const finalPlayerIds = validIds.slice(0, 5);
  const orderedPlayerChars = finalPlayerIds.map((id) => getCharacterById(id));

  const enemyPool = shuffleArray(
    AVAILABLE_CHARACTERS.filter((c) => !finalPlayerIds.includes(c.id))
  );
  const enemyIds = (enemyPool.length >= 5 ? enemyPool : AVAILABLE_CHARACTERS)
    .slice(0, 5)
    .map((c) => c.id);
  const orderedEnemyChars = [...enemyIds.map((id) => getCharacterById(id))].sort(
    (a, b) => {
      const rank = (c) =>
        c.roleClass === 'vanguard'
          ? 0
          : getCharacterAttackType(c) === 'melee'
            ? 1
            : 2;
      return rank(a) - rank(b);
    }
  );

  const playerUnits = orderedPlayerChars.map((c, idx) =>
    createRushUnit(c, 'player', idx, equippedSkins, aiDifficulty)
  );
  const enemyUnits = orderedEnemyChars.map((c, idx) =>
    createRushUnit(c, 'ai', idx, {}, aiDifficulty)
  );

  const startEnemyAe = aiDifficulty === 'nightmare' ? 4 : RUSH_START_AE;

  return {
    mode: 'rush_break',
    aiDifficulty,
    round: 1,
    activeSide: 'player',
    phase: 'SETUP', // 'SETUP' | 'ACTIVE' | 'FINISHED'
    winner: null,
    playerAe: RUSH_START_AE,
    enemyAe: startEnemyAe,
    maxAe: RUSH_MAX_AE,
    selectedActorUid: playerUnits[0]?.uid || null,
    oneMoreUid: null,
    enemyOneMoreUid: null,
    playerUnits,
    enemyUnits,
    enemyHitsInRound: {},
    logs: [
      {
        id: nextUid('log'),
        round: 1,
        tone: 'system',
        text:
          aiDifficulty === 'nightmare'
            ? 'NIGHTMARE MODE: Musuh diperkuat (+65% HP, +45% ATK, +Break, 4 AE awal). Atur formasi lalu tekan Mulai Duel!'
            : 'Fase Setup 5v5: atur formasi 2 Depan & 3 Belakang lalu tekan Mulai Duel.',
      },
    ],
  };
}

export function swapRushFormationSlots(state, indexA, indexB) {
  if (!state || state.phase !== 'SETUP') return state;
  if (
    indexA === indexB ||
    indexA < 0 ||
    indexB < 0 ||
    indexA >= state.playerUnits.length ||
    indexB >= state.playerUnits.length
  ) {
    return state;
  }
  const next = cloneState(state);
  const unitA = next.playerUnits[indexA];
  const unitB = next.playerUnits[indexB];
  const prefixA = unitA.uid.startsWith('host-')
    ? 'host'
    : unitA.uid.startsWith('guest-')
      ? 'guest'
      : unitA.side || 'player';
  const prefixB = unitB.uid.startsWith('host-')
    ? 'host'
    : unitB.uid.startsWith('guest-')
      ? 'guest'
      : unitB.side || 'player';
  next.playerUnits[indexA] = {
    ...unitB,
    uid: `${prefixB}-${unitB.id}-${indexA}`,
    slot: indexA,
    line: indexA < 2 ? 'front' : 'back',
  };
  next.playerUnits[indexB] = {
    ...unitA,
    uid: `${prefixA}-${unitA.id}-${indexB}`,
    slot: indexB,
    line: indexB < 2 ? 'front' : 'back',
  };
  next.selectedActorUid = next.playerUnits[0]?.uid || null;
  return next;
}

export function confirmRushFormation(state) {
  if (!state || state.phase !== 'SETUP') return state;
  const next = cloneState(state);
  next.phase = 'ACTIVE';
  next.selectedActorUid = resolveFirstPendingPlayerUid(next);
  pushLog(
    next,
    `Formasi terkunci! Ronde 1 dimulai (${next.playerAe}/${next.maxAe} AE). Pilih unit untuk beraksi.`,
    'system'
  );
  return next;
}

export function selectPlayerActor(state, unitUid) {
  if (!state || state.phase !== 'ACTIVE' || state.activeSide !== 'player') return state;
  if (state.oneMoreUid) return state; // Selama 1 MORE!, unit terkunci hingga aksi/Swap
  const target = state.playerUnits.find(
    (u) => u.uid === unitUid && u.alive && !u.hasActed
  );
  if (!target) return state;
  const next = cloneState(state);
  next.selectedActorUid = target.uid;
  return next;
}

function resolveBreakHit(
  state,
  actorUnit,
  target,
  breakAmount,
  events,
  oneMoreField = 'oneMoreUid'
) {
  if (!target.alive || target.isBroken || target.maxBreakPips <= 0 || breakAmount <= 0) {
    return false;
  }
  target.breakPips = Math.max(0, target.breakPips - breakAmount);
  if (target.breakPips === 0) {
    target.isBroken = true;
    target.stunned = true;
    target.shield = 0;
    if (oneMoreField) {
      state[oneMoreField] = actorUnit.uid;
      events.push({ uid: target.uid, type: 'weak', label: 'BREAK! · 1 MORE!' });
      pushLog(
        state,
        `BREAK!! ${target.name} Stun 1 giliran (+40% DMG)! ${actorUnit.name.split(' ')[0]} memperoleh 1 MORE!`,
        'ultimate'
      );
    } else {
      events.push({ uid: target.uid, type: 'weak', label: 'BREAK!' });
      pushLog(
        state,
        `BREAK!! ${target.name} Stun 1 giliran (+40% DMG)!`,
        'ultimate'
      );
    }
    return true;
  }
  events.push({ uid: target.uid, type: 'weak', label: `-${breakAmount} Break` });
  return false;
}

function tryTriggerExecutorExecute(
  state,
  actorUnit,
  target,
  events,
  forcedExecuteUids = null
) {
  if (
    !actorUnit ||
    actorUnit.roleClass !== 'executor' ||
    !target?.alive ||
    target.hp <= 0 ||
    target.maxHp <= 0
  ) {
    return false;
  }
  if (target.hp / target.maxHp >= 0.35) return false;

  const shouldExecute = Array.isArray(forcedExecuteUids)
    ? forcedExecuteUids.includes(target.uid)
    : Math.random() < 0.25;
  if (!shouldExecute) return false;

  target.hp = 0;
  target.alive = false;
  target.shield = 0;
  target.stunned = false;
  target.isBroken = false;
  events.push({ uid: target.uid, type: 'execute', label: 'EXECUTE!' });
  pushLog(
    state,
    `[EXECUTOR] Execution Instinct! ${actorUnit.name.split(' ')[0]} langsung meng-EXECUTE ${target.name} (<35% HP)!`,
    'ultimate'
  );
  return true;
}

function resolveSideCardExecution(
  next,
  actor,
  alliedUnits,
  enemyUnits,
  aeField,
  oneMoreField,
  attackerSideLabel,
  cardKind,
  targetEnemyUid = null,
  forcedExecuteUids = null
) {
  const isOneMoreTurn = next[oneMoreField] === actor.uid;
  if (actor.hasActed && !isOneMoreTurn) {
    return { ok: false, error: `${actor.name.split(' ')[0]} sudah beraksi ronde ini.` };
  }

  const deck = buildCharacterDeckCards(actor, isOneMoreTurn);
  const card = deck.find((c) => c.kind === cardKind);
  if (!card) {
    return { ok: false, error: 'Kartu tidak ditemukan.' };
  }

  if (card.kind === 'ULTIMATE' && (actor.ultimateGauge || 0) < 100) {
    return { ok: false, error: 'Ultimate Gauge belum 100%.' };
  }

  const currentAe = next[aeField] ?? 0;
  if (card.cost > 0 && currentAe < card.cost) {
    return { ok: false, error: `AE tidak cukup (butuh ${card.cost} AE).` };
  }

  const aliveAllies = alliedUnits.filter((u) => u.alive);
  const aliveEnemies = enemyUnits.filter((u) => u.alive);
  if (aliveEnemies.length === 0) {
    return { ok: false, error: 'Semua musuh sudah tumbang.' };
  }

  next[aeField] = clamp(currentAe - card.cost + (card.aeGain || 0), 0, next.maxAe);

  const buffMult = 1 + (actor.swapBuffPct || 0) / 100;
  const debuffFactor = actor.atkDebuffTurns > 0 ? 0.85 : 1;
  if (actor.atkDebuffTurns > 0 && card.category !== 'heal' && card.category !== 'shield') {
    actor.atkDebuffTurns -= 1;
  }
  const atkEffMult = buffMult * debuffFactor;
  const actorShort = actor.name.split(' ')[0];
  const actorPrefix = attackerSideLabel === 'ai' ? `Enemy ${actorShort}` : actorShort;
  const events = [];
  const targetUids = [];
  const executedUids = [];
  let triggeredBreak = false;
  let sfx = 'attack_slash';
  let actionFeed = '';
  let resolvedTargetUid = targetEnemyUid || null;

  if (card.kind === 'BASIC') {
    const target = aliveEnemies.find((u) => u.uid === targetEnemyUid) || aliveEnemies[0];
    resolvedTargetUid = target.uid;
    targetUids.push(target.uid);
    const wasBroken = target.isBroken;
    const { hpDamage, shieldBlocked } = applyDamageToUnit(
      target,
      actor.atk * card.atkMult * atkEffMult,
      wasBroken
    );
    actor.ultimateGauge = clamp(actor.ultimateGauge + 20, 0, 100);
    if (tryTriggerExecutorExecute(next, actor, target, events, forcedExecuteUids)) {
      executedUids.push(target.uid);
    }
    if (target.alive) {
      triggeredBreak = resolveBreakHit(next, actor, target, 1, events, oneMoreField);
    }
    events.unshift({
      uid: target.uid,
      type: wasBroken ? 'weak' : 'damage',
      label: `-${hpDamage}${shieldBlocked > 0 ? ` (${shieldBlocked} SHD)` : ''}${
        wasBroken ? ' +40%' : ''
      }`,
    });
    const breakSuffix =
      target.maxBreakPips > 0 ? ` | ${triggeredBreak ? 'BREAK!' : '-1 Break'}` : '';
    actionFeed = `${actorPrefix} memakai ${card.name} (+1 AE) → ${target.name.split(' ')[0]} (-${hpDamage}${breakSuffix}${executedUids.length ? ' · EXECUTE!' : ''})`;
    pushLog(next, actionFeed, executedUids.length || triggeredBreak ? 'ultimate' : attackerSideLabel === 'ai' ? 'debuff' : 'clash');
    sfx = executedUids.length || triggeredBreak ? 'break_shatter' : 'attack_slash';
  } else if (card.kind === 'SKILL') {
    if (card.category === 'shield') {
      const amt = Math.round(
        (aliveAllies.reduce((s, u) => s + u.maxHp, 0) / aliveAllies.length) *
          (card.shieldPct || 0.15) *
          buffMult
      );
      aliveAllies.forEach((ally) => {
        const g = addUnitShield(ally, amt);
        if (g > 0) events.push({ uid: ally.uid, type: 'buff', label: `+${g} SHD` });
      });
      actor.ultimateGauge = clamp(actor.ultimateGauge + 25, 0, 100);
      actionFeed = `${actorPrefix} memakai ${card.name} → Tim (+${amt} Shield)`;
      pushLog(next, actionFeed, 'buff');
      sfx = 'shield_buff';
    } else if (card.category === 'heal') {
      let maxHealed = 0;
      aliveAllies.forEach((ally) => {
        const h = healUnit(ally, ally.maxHp * (card.healPct || 0.16) * buffMult);
        maxHealed = Math.max(maxHealed, h);
        if (h > 0) events.push({ uid: ally.uid, type: 'heal', label: `+${h} HP` });
        if (card.shieldPct) {
          const s = addUnitShield(ally, ally.maxHp * card.shieldPct * buffMult);
          if (s > 0) events.push({ uid: ally.uid, type: 'buff', label: `+${s} SHD` });
        }
      });
      actor.ultimateGauge = clamp(actor.ultimateGauge + 25, 0, 100);
      actionFeed = `${actorPrefix} memakai ${card.name} → Tim (+${maxHealed || '16%'} HP)`;
      pushLog(next, actionFeed, 'heal');
      sfx = 'heal';
    } else if (card.category === 'aoe_attack') {
      let topDmg = 0;
      for (const enemy of aliveEnemies) {
        targetUids.push(enemy.uid);
        const wasBroken = enemy.isBroken;
        const { hpDamage } = applyDamageToUnit(
          enemy,
          actor.atk * (card.atkMult || 1.0) * atkEffMult,
          wasBroken
        );
        topDmg = Math.max(topDmg, hpDamage);
        events.push({ uid: enemy.uid, type: 'damage', label: `-${hpDamage}` });
        if (tryTriggerExecutorExecute(next, actor, enemy, events, forcedExecuteUids)) {
          executedUids.push(enemy.uid);
        }
        if (
          enemy.alive &&
          resolveBreakHit(next, actor, enemy, card.breakDamage || 1, events, oneMoreField)
        ) {
          triggeredBreak = true;
        }
      }
      actor.ultimateGauge = clamp(actor.ultimateGauge + 28, 0, 100);
      const breakSuffix = aliveEnemies.some((e) => e.maxBreakPips > 0)
        ? ` | ${triggeredBreak ? 'BREAK!' : `-${card.breakDamage || 1} Break`}`
        : '';
      actionFeed = `${actorPrefix} memakai ${card.name} → Semua Lawan (-${topDmg}${breakSuffix}${executedUids.length ? ' · EXECUTE!' : ''})`;
      pushLog(next, actionFeed, executedUids.length || triggeredBreak ? 'ultimate' : attackerSideLabel === 'ai' ? 'debuff' : 'clash');
      sfx = executedUids.length || triggeredBreak ? 'break_shatter' : 'skill_cast';
    } else {
      const target = aliveEnemies.find((u) => u.uid === targetEnemyUid) || aliveEnemies[0];
      resolvedTargetUid = target.uid;
      targetUids.push(target.uid);
      const wasBroken = target.isBroken;
      let skillMult = card.atkMult || 1.35;
      if (card.executeBonus && target.hp / target.maxHp < 0.5) {
        skillMult += card.executeBonus;
      }
      if (card.vsShieldBonus && target.shield > 0) {
        skillMult += card.vsShieldBonus;
      }
      if (card.shatterShield && target.shield > 0) {
        target.shield = Math.floor(target.shield * 0.25);
      }

      const hadShieldBefore = target.shield > 0;
      const effectiveBreak =
        (card.breakDamage || 0) + (hadShieldBefore && card.shieldBonusBreak ? card.shieldBonusBreak : 0);

      const { hpDamage, shieldBlocked } = applyDamageToUnit(
        target,
        actor.atk * skillMult * atkEffMult,
        wasBroken,
        card.pierceShieldRatio || 0
      );

      if (card.lifestealPct) {
        const lHeal = healUnit(actor, hpDamage * card.lifestealPct);
        if (lHeal > 0) events.push({ uid: actor.uid, type: 'heal', label: `+${lHeal} HP` });
      }
      if (card.selfShieldPct) {
        const sGain = addUnitShield(actor, actor.maxHp * card.selfShieldPct * buffMult);
        if (sGain > 0) events.push({ uid: actor.uid, type: 'buff', label: `+${sGain} SHD` });
      }
      if (card.teamUltBoost) {
        aliveAllies.forEach((ally) => {
          if (ally.uid !== actor.uid) {
            ally.ultimateGauge = clamp(ally.ultimateGauge + card.teamUltBoost, 0, 100);
          }
        });
      }
      if (card.atkDebuff && target.alive) {
        target.atkDebuffTurns = 2;
      }

      actor.ultimateGauge = clamp(actor.ultimateGauge + 28 + (card.extraUlt || 0), 0, 100);
      if (tryTriggerExecutorExecute(next, actor, target, events, forcedExecuteUids)) {
        executedUids.push(target.uid);
      }
      if (target.alive && effectiveBreak > 0) {
        triggeredBreak = resolveBreakHit(next, actor, target, effectiveBreak, events, oneMoreField);
      }
      events.unshift({
        uid: target.uid,
        type: wasBroken ? 'weak' : 'damage',
        label: `-${hpDamage}${shieldBlocked > 0 ? ` (${shieldBlocked} SHD)` : ''}${
          wasBroken ? ' +40%' : ''
        }`,
      });
      const breakSuffix =
        target.maxBreakPips > 0
          ? ` | ${triggeredBreak ? 'BREAK!' : `-${effectiveBreak} Break`}`
          : '';
      actionFeed = `${actorPrefix} memakai ${card.name} → ${target.name.split(' ')[0]} (-${hpDamage}${breakSuffix}${executedUids.length ? ' · EXECUTE!' : ''})`;
      pushLog(next, actionFeed, executedUids.length || triggeredBreak ? 'ultimate' : attackerSideLabel === 'ai' ? 'debuff' : 'clash');
      sfx = executedUids.length || triggeredBreak ? 'break_shatter' : 'skill_cast';
    }
  } else if (card.kind === 'ULTIMATE') {
    actor.ultimateGauge = 0;
    const ultType = card.ultimateTargetType || 'single_enemy';
    if (ultType === 'all_allies') {
      aliveAllies.forEach((ally) => {
        const h = healUnit(ally, ally.maxHp * 0.28 * buffMult);
        const s = addUnitShield(ally, ally.maxHp * 0.22 * buffMult);
        events.push({
          uid: ally.uid,
          type: 'heal',
          label: `${h > 0 ? `+${h} HP ` : ''}${s > 0 ? `+${s} SHD` : ''}`.trim() || 'BUFF',
        });
      });
      actionFeed = `${actorPrefix} melepaskan ${card.name} → Tim (Heal & Shield)`;
      pushLog(next, `[ULTIMATE] ${actionFeed}`, 'ultimate');
    } else if (ultType === 'all_enemies') {
      let topDmg = 0;
      const ultAoeMult = card.atkMult || 1.55;
      const ultAoeBreak = card.breakDamage || 1;
      for (const enemy of aliveEnemies) {
        targetUids.push(enemy.uid);
        const { hpDamage } = applyDamageToUnit(
          enemy,
          actor.atk * ultAoeMult * atkEffMult,
          enemy.isBroken
        );
        topDmg = Math.max(topDmg, hpDamage);
        events.push({ uid: enemy.uid, type: 'damage', label: `-${hpDamage}` });
        if (tryTriggerExecutorExecute(next, actor, enemy, events, forcedExecuteUids)) {
          executedUids.push(enemy.uid);
        }
        const targetBreakDmg =
          actor.id === 'khufra' && enemy.line === 'front'
            ? ultAoeBreak + 1
            : ultAoeBreak;
        if (enemy.alive && resolveBreakHit(next, actor, enemy, targetBreakDmg, events, oneMoreField)) {
          triggeredBreak = true;
        }
      }
      if (actor.id === 'khufra') {
        const sGain = addUnitShield(actor, actor.maxHp * 0.15 * buffMult);
        if (sGain > 0) events.push({ uid: actor.uid, type: 'buff', label: `+${sGain} SHD` });
      }
      const breakSuffix = aliveEnemies.some((e) => e.maxBreakPips > 0)
        ? ` | ${triggeredBreak ? 'BREAK!' : `-${ultAoeBreak} Break`}`
        : '';
      actionFeed = `${actorPrefix} melepaskan ${card.name} → Semua Lawan (-${topDmg}${breakSuffix}${executedUids.length ? ' · EXECUTE!' : ''})`;
      pushLog(next, `[ULTIMATE] ${actionFeed}`, 'ultimate');
    } else {
      const target =
        ultType === 'lowest_enemy'
          ? [...aliveEnemies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]
          : aliveEnemies.find((u) => u.uid === targetEnemyUid) || aliveEnemies[0];
      resolvedTargetUid = target.uid;
      targetUids.push(target.uid);
      const wasBroken = target.isBroken;
      const ultSingleMult = card.atkMult || 2.25;
      const ultSingleBreak = card.breakDamage || 2;
      const { hpDamage, shieldBlocked } = applyDamageToUnit(
        target,
        actor.atk * ultSingleMult * atkEffMult,
        wasBroken,
        card.pierceShieldRatio || 0
      );
      events.push({
        uid: target.uid,
        type: 'weak',
        label: `ULT -${hpDamage}${shieldBlocked > 0 ? ` (${shieldBlocked} SHD)` : ''}`,
      });
      if (tryTriggerExecutorExecute(next, actor, target, events, forcedExecuteUids)) {
        executedUids.push(target.uid);
      }
      if (target.alive && resolveBreakHit(next, actor, target, ultSingleBreak, events, oneMoreField)) {
        triggeredBreak = true;
      }
      if (actor.id === 'mio') {
        aliveAllies.forEach((ally) => healUnit(ally, ally.maxHp * 0.2));
      }
      if (actor.id === 'origami') {
        aliveAllies.forEach((ally) => addUnitShield(ally, 320));
      }
      const breakSuffix =
        target.maxBreakPips > 0
          ? ` | ${triggeredBreak ? 'BREAK!' : `-${ultSingleBreak} Break`}`
          : '';
      actionFeed = `${actorPrefix} melepaskan ${card.name} → ${target.name.split(' ')[0]} (-${hpDamage}${breakSuffix}${executedUids.length ? ' · EXECUTE!' : ''})`;
      pushLog(next, `[ULTIMATE] ${actionFeed}`, 'ultimate');
    }
    sfx = executedUids.length || triggeredBreak ? 'break_shatter' : 'ultimate_cutin';
  }

  actor.swapBuffPct = 0;
  actor.hasActed = true;
  if (!triggeredBreak) {
    next[oneMoreField] = null;
    if (oneMoreField === 'oneMoreUid') {
      next.selectedActorUid = resolveFirstPendingPlayerUid(next);
    }
  } else {
    next[oneMoreField] = actor.uid;
    if (oneMoreField === 'oneMoreUid') {
      next.selectedActorUid = actor.uid;
    }
  }

  const ended = checkWinner(next);
  const allActed =
    !ended && !next[oneMoreField] && alliedUnits.every((u) => !u.alive || u.hasActed);

  return {
    ok: true,
    state: next,
    events,
    sfx,
    triggeredBreak,
    executedUids,
    allActed,
    actionFeed,
    resolvedTargetUid,
    card,
    animMeta: {
      attackerUid: actor.uid,
      attackerSide: attackerSideLabel,
      attackType: actor.attackType || 'melee',
      targetUids,
      cardCategory: card.category,
      elementColor: actor.ambientColor?.hex || (attackerSideLabel === 'ai' ? '#C76D6D' : '#0184FF'),
    },
  };
}

/**
 * Jalankan kartu Basic / Skill / Ultimate milik unit yang dipilih (`selectedActorUid`).
 */
export function executeCharacterDeckCard(state, actorUid, cardKind, targetEnemyUid = null) {
  if (!state || state.phase !== 'ACTIVE' || state.activeSide !== 'player') {
    return { ok: false, error: 'Bukan giliran tim pemain.' };
  }

  const next = cloneState(state);
  const actor = next.playerUnits.find((u) => u.uid === (actorUid || next.selectedActorUid));
  if (!actor || !actor.alive) {
    return { ok: false, error: 'Unit penyerang tidak valid.' };
  }

  const res = resolveSideCardExecution(
    next,
    actor,
    next.playerUnits,
    next.enemyUnits,
    'playerAe',
    'oneMoreUid',
    'player',
    cardKind,
    targetEnemyUid
  );
  if (!res.ok) return res;

  return {
    ok: true,
    state: res.state,
    events: res.events,
    sfx: res.sfx,
    triggeredBreak: res.triggeredBreak,
    executedUids: res.executedUids || [],
    allPlayerActed: res.allActed,
    actionFeed: res.actionFeed,
    resolvedTargetUid: res.resolvedTargetUid,
    card: res.card,
    animMeta: res.animMeta,
  };
}

/**
 * Swap Card (0 AE saat 1 MORE! aktif): oper giliran ekstra ke rekan tim lain dengan +20% DMG / Shield.
 */
export function performRushSwapCard(state, recipientUid) {
  if (!state || state.phase !== 'ACTIVE' || !state.oneMoreUid) {
    return { ok: false, error: 'Swap Card hanya aktif saat 1 MORE!' };
  }
  const next = cloneState(state);
  const recipient = next.playerUnits.find(
    (u) => u.uid === recipientUid && u.alive && u.uid !== next.oneMoreUid
  );
  if (!recipient) {
    return { ok: false, error: 'Pilih rekan tim lain yang masih hidup.' };
  }
  const sender = next.playerUnits.find((u) => u.uid === next.oneMoreUid);
  recipient.swapBuffPct = 20;
  next.oneMoreUid = recipient.uid;
  next.selectedActorUid = recipient.uid;
  const feed = `SWAP CARD! ${sender?.name.split(' ')[0] || 'Unit'} mengoper 1 MORE! → ${
    recipient.name.split(' ')[0]
  } (+20% DMG/Shield)`;
  pushLog(next, feed, 'buff');
  return {
    ok: true,
    state: next,
    actionFeed: feed,
    events: [{ uid: recipient.uid, type: 'buff', label: '1 MORE! +20%' }],
  };
}

export function startEnemyRushTurn(state) {
  if (!state || state.phase !== 'ACTIVE') return state;
  const next = cloneState(state);
  next.activeSide = 'ai';
  next.oneMoreUid = null;
  next.enemyOneMoreUid = null;
  next.selectedActorUid = null;
  next.enemyHitsInRound = {};
  if (next.round > 1) {
    next.enemyAe = clamp((next.enemyAe ?? RUSH_START_AE) + 2, 0, next.maxEnemyAe || RUSH_MAX_AE);
  }
  for (const u of next.enemyUnits) {
    if (!u.alive) continue;
    u.hasActed = false;
  }
  pushLog(next, 'Giliran Tim Pemain berakhir. Giliran Tim Musuh dimulai.', 'system');
  return next;
}

function pickNightmareTarget(actor, alivePlayers, cardKind) {
  if (!alivePlayers || alivePlayers.length === 0) return null;

  // Ranged AI menembus Backline apabila ada target Backline ber-HP kritis (<= 35%)
  if (actor.attackType === 'ranged') {
    const criticalBack = alivePlayers
      .filter((u) => u.line === 'back' && u.hp / u.maxHp <= 0.35)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
    if (criticalBack.length > 0) {
      return criticalBack[0];
    }
  }

  // Saat Ultimate, manfaatkan target Broken (+40% DMG) bila tersedia
  if (cardKind === 'ULTIMATE') {
    const brokenTargets = alivePlayers
      .filter((u) => u.isBroken)
      .sort((a, b) => a.hp - b.hp);
    if (brokenTargets.length > 0) return brokenTargets[0];
  }

  // Prioritaskan unit pemain dengan sisa Break terendah (terutama DANGER 1-2 pip)
  const unbroken = alivePlayers.filter((u) => !u.isBroken && u.maxBreakPips > 0);
  if (unbroken.length > 0) {
    return [...unbroken].sort((a, b) => {
      if (a.breakPips !== b.breakPips) return a.breakPips - b.breakPips;
      return a.hp / a.maxHp - b.hp / b.maxHp;
    })[0];
  }

  return [...alivePlayers].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
}

function chooseNightmareAiAction(next, actor, alivePlayers) {
  const deck = buildCharacterDeckCards(actor, false);
  const skillCard = deck.find((c) => c.kind === 'SKILL');
  const ultCard = deck.find((c) => c.kind === 'ULTIMATE');
  const currentAe = next.enemyAe ?? 0;

  let chosenKind = 'BASIC';
  if (actor.ultimateGauge >= 100 && ultCard) {
    chosenKind = 'ULTIMATE';
  } else if (skillCard && skillCard.cost <= currentAe) {
    if (skillCard.category === 'heal') {
      const injured = next.enemyUnits.some((u) => u.alive && u.hp / u.maxHp < 0.85);
      if (injured) chosenKind = 'SKILL';
    } else if (skillCard.category === 'shield') {
      const avgShield =
        next.enemyUnits.filter((u) => u.alive).reduce((s, u) => s + u.shield, 0) /
        Math.max(1, next.enemyUnits.filter((u) => u.alive).length);
      if (avgShield < 180 || currentAe >= 2) chosenKind = 'SKILL';
    } else {
      chosenKind = 'SKILL';
    }
  }

  const target = pickNightmareTarget(actor, alivePlayers, chosenKind);
  return { chosenKind, target };
}

/**
 * Nightmare AI: oper 1 MORE! lewat Swap Card ke rekan AI ber-ATK tertinggi (+20% DMG)
 */
export function performAiNightmareSwap(state, senderUid) {
  if (!state || state.phase !== 'ACTIVE' || state.enemyOneMoreUid !== senderUid) {
    return { ok: false };
  }
  const next = cloneState(state);
  const sender = next.enemyUnits.find((u) => u.uid === senderUid);
  const candidates = next.enemyUnits
    .filter((u) => u.alive && u.uid !== senderUid)
    .sort((a, b) => b.atk - a.atk);
  const recipient = candidates[0] || (sender?.alive ? sender : null);
  if (!recipient) return { ok: false };

  recipient.swapBuffPct = 20;
  next.enemyOneMoreUid = recipient.uid;
  const isSelfFollowUp = recipient.uid === senderUid;
  const feed = isSelfFollowUp
    ? `NIGHTMARE 1 MORE! Enemy ${recipient.name.split(' ')[0]} lanjut menyerang (+20% DMG)`
    : `NIGHTMARE SWAP CARD! Enemy ${sender?.name.split(' ')[0] || 'AI'} → ${
        recipient.name.split(' ')[0]
      } (+20% DMG)`;
  pushLog(next, feed, 'debuff');
  return {
    ok: true,
    recipientUid: recipient.uid,
    state: next,
    actionFeed: feed,
    events: [{ uid: recipient.uid, type: 'buff', label: '1 MORE! +20%' }],
  };
}

export function resolveEnemyStep(state, enemyUid, options = {}) {
  if (!state || state.phase === 'FINISHED') {
    return { ok: false, state, events: [], skipped: true, animMeta: null };
  }
  const next = cloneState(state);
  const actor = next.enemyUnits.find((u) => u.uid === enemyUid);
  if (!actor || !actor.alive) {
    return { ok: false, state: next, events: [], skipped: true, animMeta: null };
  }

  if (actor.stunned && !options.isOneMoreFollowUp) {
    actor.stunned = false;
    actor.isBroken = false;
    actor.breakPips = actor.maxBreakPips;
    const feed = `${actor.name.split(' ')[0]} terkena STUN — memulihkan Break Meter`;
    pushLog(next, feed, 'buff');
    return {
      ok: true,
      state: next,
      events: [{ uid: actor.uid, type: 'buff', label: 'RECOVER BREAK' }],
      sfx: 'tab_switch',
      skipped: true,
      actionFeed: feed,
      animMeta: null,
    };
  }

  const alivePlayers = next.playerUnits.filter((u) => u.alive);
  if (alivePlayers.length === 0) {
    checkWinner(next);
    return { ok: true, state: next, events: [], sfx: 'attack_slash', skipped: true, animMeta: null };
  }

  // Nightmare Tactical AI (AE, Break targeting, Ultimate, dan 1 MORE! Swap Card)
  if (next.aiDifficulty === 'nightmare') {
    const { chosenKind, target } = chooseNightmareAiAction(next, actor, alivePlayers);
    const res = resolveSideCardExecution(
      next,
      actor,
      next.enemyUnits,
      next.playerUnits,
      'enemyAe',
      'enemyOneMoreUid',
      'ai',
      chosenKind,
      target?.uid || null
    );
    if (!res.ok) {
      return { ok: false, state: next, events: [], skipped: true, animMeta: null };
    }
    if (options.isOneMoreFollowUp) {
      res.state.enemyOneMoreUid = null;
    }
    return {
      ok: true,
      state: res.state,
      events: res.events,
      sfx: res.sfx,
      skipped: false,
      triggeredBreak: !options.isOneMoreFollowUp && res.triggeredBreak,
      executedUids: res.executedUids || [],
      isUltimate: res.card?.kind === 'ULTIMATE',
      actor,
      actionFeed: res.actionFeed,
      animMeta: res.animMeta,
    };
  }

  if (
    (actor.roleClass === 'support' || actor.roleClass === 'vanguard') &&
    actor.shield === 0 &&
    Math.random() < 0.3
  ) {
    const shd = Math.round(actor.maxHp * 0.12);
    const gained = addUnitShield(actor, shd);
    const feed = `Enemy ${actor.name.split(' ')[0]} memasang Guard Shield (+${gained} SHD)`;
    pushLog(next, feed, 'debuff');
    return {
      ok: true,
      state: next,
      events: [{ uid: actor.uid, type: 'buff', label: `+${gained} SHD` }],
      sfx: 'shield_buff',
      skipped: false,
      actionFeed: feed,
      animMeta: {
        attackerUid: actor.uid,
        attackerSide: 'ai',
        attackType: actor.attackType || 'ranged',
        targetUids: [],
        cardCategory: 'shield',
        elementColor: actor.ambientColor?.hex || '#5B8FB9',
      },
    };
  }

  let pool = alivePlayers;
  if (next.round <= 2 && alivePlayers.length > 1) {
    const capped = alivePlayers.filter((u) => (next.enemyHitsInRound?.[u.uid] || 0) < 2);
    if (capped.length > 0) pool = capped;
  }

  const frontCandidates = pool.filter((u) => u.line === 'front');
  const chosenPool =
    frontCandidates.length > 0 && Math.random() < 0.72 ? frontCandidates : pool;
  const target = chosenPool[Math.floor(Math.random() * chosenPool.length)];
  next.enemyHitsInRound[target.uid] = (next.enemyHitsInRound[target.uid] || 0) + 1;

  const isUlt = actor.ultimateGauge >= 100;
  const debuffFactor = actor.atkDebuffTurns > 0 ? 0.85 : 1;
  if (actor.atkDebuffTurns > 0) actor.atkDebuffTurns -= 1;
  const mult = (isUlt ? 1.45 : 0.95) * debuffFactor;
  if (isUlt) actor.ultimateGauge = 0;
  else actor.ultimateGauge = clamp(actor.ultimateGauge + 35, 0, 100);

  const wasBroken = target.isBroken;
  const { hpDamage, shieldBlocked } = applyDamageToUnit(target, actor.atk * mult, wasBroken);
  target.ultimateGauge = clamp(target.ultimateGauge + 12, 0, 100);
  const breakAmt = isUlt ? 2 : 1;
  const events = [
    {
      uid: target.uid,
      type: wasBroken ? 'weak' : 'damage',
      label: `-${hpDamage}${shieldBlocked > 0 ? ` (${shieldBlocked} SHD)` : ''}${
        wasBroken ? ' +40%' : ''
      }`,
    },
  ];
  const executedUids = [];
  if (tryTriggerExecutorExecute(next, actor, target, events, null)) {
    executedUids.push(target.uid);
  }
  const triggeredBreak = target.alive
    ? resolveBreakHit(next, actor, target, breakAmt, events, null)
    : false;

  const breakNote =
    target.maxBreakPips > 0 ? ` | ${triggeredBreak ? 'BREAK!' : `-${breakAmt} Break`}` : '';
  const feed = `Enemy ${actor.name.split(' ')[0]} ${isUlt ? 'Ultimate Strike' : 'menyerang'} → ${
    target.name.split(' ')[0]
  } (-${hpDamage}${shieldBlocked > 0 ? ` | ${shieldBlocked} SHD` : ''}${breakNote}${executedUids.length ? ' · EXECUTE!' : ''})`;
  pushLog(next, feed, executedUids.length || triggeredBreak ? 'ultimate' : 'debuff');
  checkWinner(next);

  return {
    ok: true,
    state: next,
    events,
    sfx:
      executedUids.length || triggeredBreak
        ? 'break_shatter'
        : isUlt
          ? 'ultimate_cutin'
          : 'attack_slash',
    triggeredBreak,
    executedUids,
    skipped: false,
    actionFeed: feed,
    animMeta: {
      attackerUid: actor.uid,
      attackerSide: 'ai',
      attackType: actor.attackType || 'melee',
      targetUids: [target.uid],
      cardCategory: 'attack',
      elementColor: actor.ambientColor?.hex || '#C76D6D',
    },
  };
}

export function advanceToNextPlayerRound(state) {
  if (!state || state.phase === 'FINISHED') return state;
  const next = cloneState(state);
  next.round += 1;
  next.activeSide = 'player';
  next.oneMoreUid = null;
  next.enemyOneMoreUid = null;
  next.playerAe = Math.min(next.maxAe, next.playerAe + 2);
  next.enemyHitsInRound = {};

  for (const u of [...next.playerUnits, ...next.enemyUnits]) {
    if (!u.alive) continue;
    u.swapBuffPct = 0;
    if (u.shield > 0) {
      u.shield = Math.floor(u.shield * 0.75);
    }
    if (u.side === 'player' && u.stunned) {
      u.stunned = false;
      u.isBroken = false;
      u.breakPips = u.maxBreakPips;
      u.hasActed = true;
      pushLog(
        next,
        `${u.name.split(' ')[0]} pulih dari BREAK dan melewatkan giliran ronde ini.`,
        'debuff'
      );
    } else {
      u.hasActed = false;
    }
  }
  next.selectedActorUid = resolveFirstPendingPlayerUid(next);

  pushLog(
    next,
    `Ronde ${next.round} dimulai (+2 AE → ${next.playerAe}/${next.maxAe} AE). Pilih unit untuk beraksi.`,
    'system'
  );
  return next;
}

// =====================================================================
// RUSH BREAK 5v5 — REALTIME PVP ENGINE HELPERS (CANONICAL HOST / GUEST)
// =====================================================================

function resolveFiveCharIds(ids, fallbackPool = []) {
  const validIds = Array.isArray(ids)
    ? Array.from(new Set(ids.filter((id) => Boolean(getCharacterById(id))))).slice(0, 5)
    : [];
  const pool = Array.isArray(fallbackPool)
    ? fallbackPool.filter((id) => Boolean(getCharacterById(id)) && !validIds.includes(id))
    : [];
  for (const id of pool) {
    if (validIds.length >= 5) break;
    validIds.push(id);
  }
  for (const c of AVAILABLE_CHARACTERS) {
    if (validIds.length >= 5) break;
    if (!validIds.includes(c.id)) validIds.push(c.id);
  }
  return validIds.slice(0, 5);
}

/**
 * Buat state awal Rush Break 5v5 PvP dari perspektif lokal (tim sendiri selalu di kiri).
 * UID unit memakai prefix canonical `host-` / `guest-` agar sinkron 1-to-1 di kedua klien.
 */
export function createRushBreakPvpState({
  localIds = [],
  opponentIds = [],
  localRole = 'host',
  localName = 'Pemain',
  opponentName = 'Lawan',
  localSkins = {},
  opponentSkins = {},
  localOwnedIds = [],
}) {
  const opponentRole = localRole === 'host' ? 'guest' : 'host';
  const resolvedLocalIds = resolveFiveCharIds(localIds, localOwnedIds);
  const resolvedOpponentIds = resolveFiveCharIds(opponentIds, []);

  const playerUnits = resolvedLocalIds.map((id, idx) =>
    createRushUnit(getCharacterById(id), 'player', idx, localSkins, 'pvp', {
      uidPrefix: localRole,
      enablePlayerBreak: true,
    })
  );
  const enemyUnits = resolvedOpponentIds.map((id, idx) =>
    createRushUnit(getCharacterById(id), 'ai', idx, opponentSkins, 'pvp', {
      uidPrefix: opponentRole,
      enablePlayerBreak: true,
    })
  );

  return {
    mode: 'pvp_rush_break',
    pvpRole: localRole,
    localName,
    opponentName,
    opponentSkins,
    aiDifficulty: 'pvp',
    round: 1,
    activeSide: localRole === 'host' ? 'player' : 'enemy',
    phase: 'SETUP',
    localSetupReady: false,
    opponentSetupReady: false,
    winner: null,
    victoryReason: null,
    playerAe: RUSH_START_AE,
    enemyAe: RUSH_START_AE,
    maxAe: RUSH_MAX_AE,
    maxEnemyAe: RUSH_MAX_AE,
    selectedActorUid: playerUnits[0]?.uid || null,
    oneMoreUid: null,
    enemyOneMoreUid: null,
    playerUnits,
    enemyUnits,
    enemyHitsInRound: {},
    logs: [
      {
        id: nextUid('log'),
        round: 1,
        tone: 'system',
        text: `PvP Rush Break 5v5 vs ${opponentName}: atur formasi 2 Depan & 3 Belakang lalu tekan Mulai Duel.`,
      },
    ],
  };
}

export function confirmLocalPvpSetupReady(state) {
  if (!state || state.phase !== 'SETUP') return state;
  const next = cloneState(state);
  next.localSetupReady = true;
  if (next.opponentSetupReady) {
    next.phase = 'ACTIVE';
    next.activeSide = next.pvpRole === 'host' ? 'player' : 'enemy';
    next.selectedActorUid =
      next.activeSide === 'player' ? resolveFirstPendingPlayerUid(next) : null;
    pushLog(
      next,
      next.activeSide === 'player'
        ? `Kedua pemain siap! Ronde 1 dimulai — giliran ${next.localName} dahulu.`
        : `Kedua pemain siap! Ronde 1 dimulai — giliran ${next.opponentName} dahulu.`,
      'system'
    );
  } else {
    pushLog(next, 'Formasimu terkunci! Menunggu lawan menyelesaikan setup...', 'system');
  }
  return next;
}

export function applyRemoteRushSetupReady(state, slotCharIds = []) {
  if (!state) return state;
  const next = cloneState(state);
  const opponentRole = next.pvpRole === 'host' ? 'guest' : 'host';
  if (Array.isArray(slotCharIds) && slotCharIds.length > 0) {
    const valid = resolveFiveCharIds(slotCharIds, []);
    next.enemyUnits = valid.map((id, idx) =>
      createRushUnit(getCharacterById(id), 'ai', idx, next.opponentSkins || {}, 'pvp', {
        uidPrefix: opponentRole,
        enablePlayerBreak: true,
      })
    );
  }
  next.opponentSetupReady = true;
  if (next.localSetupReady && next.phase === 'SETUP') {
    next.phase = 'ACTIVE';
    next.activeSide = next.pvpRole === 'host' ? 'player' : 'enemy';
    next.selectedActorUid =
      next.activeSide === 'player' ? resolveFirstPendingPlayerUid(next) : null;
    pushLog(
      next,
      next.activeSide === 'player'
        ? `Kedua pemain siap! Ronde 1 dimulai — giliran ${next.localName} dahulu.`
        : `Kedua pemain siap! Ronde 1 dimulai — giliran ${next.opponentName} dahulu.`,
      'system'
    );
  } else {
    pushLog(next, `${next.opponentName} sudah siap bertarung!`, 'system');
  }
  return next;
}

/**
 * Terapkan payload `rb_play_action` dari lawan secara simetris (enemyUnits -> playerUnits).
 */
export function applyRemoteRushAction(state, payload = {}) {
  if (!state || state.phase === 'FINISHED') {
    return { ok: false, state, events: [] };
  }
  const next = cloneState(state);
  const { actorUid, actionType, targetUid, recipientUid, aeAfter, executedUids } = payload;

  if (actionType === 'swap') {
    const sender = next.enemyUnits.find((u) => u.uid === actorUid) || null;
    const recipient = next.enemyUnits.find((u) => u.uid === recipientUid && u.alive);
    if (!recipient) {
      return { ok: false, state: next, events: [] };
    }
    recipient.swapBuffPct = 20;
    next.enemyOneMoreUid = recipient.uid;
    const feed = `SWAP CARD! ${sender?.name.split(' ')[0] || 'Lawan'} mengoper 1 MORE! → ${
      recipient.name.split(' ')[0]
    } (+20% DMG/Shield)`;
    pushLog(next, feed, 'debuff');
    return {
      ok: true,
      isSwap: true,
      state: next,
      actionFeed: feed,
      events: [{ uid: recipient.uid, type: 'buff', label: '1 MORE! +20%' }],
      sfx: 'card_pick',
    };
  }

  const actor = next.enemyUnits.find((u) => u.uid === actorUid && u.alive);
  if (!actor) {
    return { ok: false, state: next, events: [] };
  }
  const cardKind = String(actionType || 'basic').toUpperCase();
  const res = resolveSideCardExecution(
    next,
    actor,
    next.enemyUnits,
    next.playerUnits,
    'enemyAe',
    'enemyOneMoreUid',
    'ai',
    cardKind,
    targetUid || null,
    Array.isArray(executedUids) ? executedUids : null
  );
  if (!res.ok) return { ok: false, state: next, events: [] };

  if (typeof aeAfter === 'number') {
    res.state.enemyAe = clamp(aeAfter, 0, res.state.maxAe);
  }

  return {
    ok: true,
    isSwap: false,
    isUltimate: cardKind === 'ULTIMATE',
    actor,
    state: res.state,
    events: res.events,
    sfx: res.sfx,
    triggeredBreak: res.triggeredBreak,
    executedUids: res.executedUids || [],
    actionFeed: res.actionFeed,
    animMeta: res.animMeta,
  };
}

export function startPvpOpponentTurn(state, incrementRound = false) {
  if (!state || state.phase !== 'ACTIVE') return state;
  const next = cloneState(state);
  next.activeSide = 'enemy';
  next.oneMoreUid = null;
  next.enemyOneMoreUid = null;
  next.selectedActorUid = null;
  if (incrementRound) {
    next.round += 1;
    next.playerAe = Math.min(next.maxAe, next.playerAe + 2);
    next.enemyAe = Math.min(next.maxAe, (next.enemyAe ?? RUSH_START_AE) + 2);
    for (const u of [...next.playerUnits, ...next.enemyUnits]) {
      if (!u.alive) continue;
      if (u.shield > 0) {
        u.shield = Math.floor(u.shield * 0.75);
      }
    }
  }
  for (const u of next.enemyUnits) {
    if (!u.alive) continue;
    u.swapBuffPct = 0;
    if (u.stunned) {
      u.stunned = false;
      u.isBroken = false;
      u.breakPips = u.maxBreakPips;
      u.hasActed = true;
    } else {
      u.hasActed = false;
    }
  }
  pushLog(
    next,
    incrementRound
      ? `Ronde ${next.round} dimulai! Giliran ${next.opponentName}.`
      : `Giliran ${next.opponentName} dimulai.`,
    'system'
  );
  return next;
}

export function advanceToPvpPlayerTurn(state, payload = {}) {
  if (!state || state.phase === 'FINISHED') return state;
  const next = cloneState(state);
  next.activeSide = 'player';
  next.oneMoreUid = null;
  next.enemyOneMoreUid = null;

  if (payload?.incrementRound) {
    next.round += 1;
    next.playerAe = Math.min(next.maxAe, next.playerAe + 2);
    next.enemyAe = Math.min(next.maxAe, (next.enemyAe ?? RUSH_START_AE) + 2);
    for (const u of [...next.playerUnits, ...next.enemyUnits]) {
      if (!u.alive) continue;
      if (u.shield > 0) {
        u.shield = Math.floor(u.shield * 0.75);
      }
    }
  }

  for (const u of next.playerUnits) {
    if (!u.alive) continue;
    u.swapBuffPct = 0;
    if (u.stunned) {
      u.stunned = false;
      u.isBroken = false;
      u.breakPips = u.maxBreakPips;
      u.hasActed = true;
      pushLog(
        next,
        `${u.name.split(' ')[0]} pulih dari BREAK dan melewatkan giliran ronde ini.`,
        'debuff'
      );
    } else {
      u.hasActed = false;
    }
  }
  next.selectedActorUid = resolveFirstPendingPlayerUid(next);

  pushLog(
    next,
    payload?.incrementRound
      ? `Ronde ${next.round} dimulai (+2 AE → ${next.playerAe}/${next.maxAe} AE). Giliran ${next.localName}!`
      : `Giliran ${next.localName} dimulai (${next.playerAe}/${next.maxAe} AE).`,
    'system'
  );
  return next;
}
