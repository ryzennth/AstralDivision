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
    shortEffect: '2 AE · 172% ATK · -2 Break',
  },
  hannah: {
    name: 'SHOE Salvo',
    cost: 1,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.28,
    breakDamage: 2,
    shortEffect: '1 AE · 128% ATK · -2 Break',
  },
  rihan: {
    name: 'Seal Suppression',
    cost: 1,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.18,
    breakDamage: 2,
    atkDebuff: 0.15,
    shortEffect: '1 AE · 118% · -2 BRK · -15% ATK',
  },
  arthur: {
    name: 'Valkyrie Rampart',
    cost: 1,
    category: 'shield',
    targetRule: 'instant',
    shieldPct: 0.15,
    shortEffect: '1 AE · Shield Tim +15% · +25% Ult',
  },
  laura: {
    name: 'Banner Benediction',
    cost: 1,
    category: 'heal',
    targetRule: 'instant',
    healPct: 0.17,
    shortEffect: '1 AE · Heal Tim +17% HP · +25% Ult',
  },
  kaito: {
    name: 'Exorcist Execution',
    cost: 2,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.62,
    executeBonus: 0.3,
    breakDamage: 1,
    shortEffect: '2 AE · 162% (+30% <50%HP) · -1 BRK',
  },
  reina: {
    name: 'Tactical Volley',
    cost: 1,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.32,
    breakDamage: 2,
    shortEffect: '1 AE · 132% ATK · -2 Break',
  },
  damian: {
    name: 'Bloodward Counter',
    cost: 1,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.3,
    lifestealPct: 0.3,
    breakDamage: 1,
    shortEffect: '1 AE · 130% · Lifesteal · -1 BRK',
  },
  han: {
    name: 'Sunder Sky Slash',
    cost: 2,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.58,
    breakDamage: 2,
    shortEffect: '2 AE · 158% ATK · -2 Break',
  },
  aileen: {
    name: 'Dawn Sanctuary',
    cost: 1,
    category: 'heal',
    targetRule: 'instant',
    healPct: 0.16,
    shieldPct: 0.08,
    shortEffect: '1 AE · Heal +16% & Shield Tim',
  },
  karin: {
    name: 'Astral Relay',
    cost: 1,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.15,
    teamUltBoost: 15,
    breakDamage: 1,
    shortEffect: '1 AE · 115% (-1 BRK) · +15% Ult Tim',
  },
  ryan: {
    name: 'Rift Breaker',
    cost: 2,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.65,
    vsShieldBonus: 0.3,
    breakDamage: 2,
    shortEffect: '2 AE · 165% (+vs SHD) · -2 Break',
  },
  gojo: {
    name: 'Limitless: Red',
    cost: 2,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.78,
    breakDamage: 2,
    shortEffect: '2 AE · 178% ATK · -2 Break',
  },
  sukuna: {
    name: 'Dismantle Barrage',
    cost: 2,
    category: 'aoe_attack',
    targetRule: 'instant',
    atkMult: 1.0,
    breakDamage: 1,
    shortEffect: '2 AE · AoE 100% Musuh · -1 BRK',
  },
  mahoraga: {
    name: 'Wheel Adaptation',
    cost: 1,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.25,
    selfShieldPct: 0.16,
    breakDamage: 2,
    shortEffect: '1 AE · 125% (-2 BRK) + Shield Diri',
  },
  kurumi: {
    name: 'Zaphkiel Shot',
    cost: 2,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.56,
    breakDamage: 2,
    extraUlt: 12,
    shortEffect: '2 AE · 156% · -2 BRK · +40% Ult',
  },
  mio: {
    name: 'Origin Resonance',
    cost: 2,
    category: 'aoe_attack',
    targetRule: 'instant',
    atkMult: 0.96,
    breakDamage: 1,
    shortEffect: '2 AE · AoE 96% Musuh · -1 BRK',
  },
  origami: {
    name: 'Metatron Guard',
    cost: 1,
    category: 'shield',
    targetRule: 'instant',
    shieldPct: 0.16,
    shortEffect: '1 AE · Shield Tim +16% · +25% Ult',
  },
  tohka: {
    name: 'Sandalphon Thrust',
    cost: 2,
    category: 'attack',
    targetRule: 'enemy',
    atkMult: 1.68,
    shatterShield: true,
    breakDamage: 2,
    shortEffect: '2 AE · 168% · Hancur Shield · -2 BRK',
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
  if (char.roleClass === 'striker') return 3;
  return 4;
}

export function createRushUnit(char, side, slotIdx, equippedSkins = {}, aiDifficulty = 'normal') {
  const visuals =
    side === 'player'
      ? resolveCharacterVisuals(char, equippedSkins)
      : resolveCharacterVisuals(char, {});
  const mult = side === 'ai' && aiDifficulty === 'hard' ? 1.15 : 1;
  const maxHp = Math.round(char.maxHp * mult);
  const atk = Math.round(char.baseAtk * mult);
  const maxBreakPips = side === 'ai' ? getEnemyMaxBreakPips(char) : 0;

  return {
    uid: `${side}-${char.id}-${slotIdx}`,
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
    shortEffect: '+1 AE · 100% ATK · -1 Break',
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
    shortEffect: '1 AE · 135% ATK · -2 Break',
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
  const ultCard = {
    uid: `${unit.uid}-ultimate`,
    kind: 'ULTIMATE',
    name: unit.ultimate?.name || 'Astral Ultimate',
    cost: 0,
    aeGain: 0,
    category: 'ultimate',
    targetRule: ultIsInstant ? 'instant' : 'enemy',
    ultimateTargetType: ultType,
    breakDamage: ultType === 'all_allies' ? 0 : ultType === 'all_enemies' ? 1 : 2,
    atkMult: ultType === 'all_enemies' ? 1.55 : 2.25,
    shortEffect:
      ultType === 'all_allies'
        ? '0 AE · Heal & Shield Seluruh Tim'
        : ultType === 'all_enemies'
          ? '0 AE · AoE 155% · -1 Break'
          : '0 AE · 225% ATK · -2 Break',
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
      shortEffect: '0 AE · Oper 1 MORE! (+20% DMG/SHD)',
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

function applyDamageToUnit(target, rawDamage, isBrokenHit = false) {
  let dmg = Math.max(1, Math.round(rawDamage));
  if (isBrokenHit) {
    dmg = Math.max(1, Math.round(dmg * 1.4));
  }

  let shieldBlocked = 0;
  if (target.shield > 0) {
    shieldBlocked = Math.min(target.shield, dmg);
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

  return {
    mode: 'rush_break',
    aiDifficulty,
    round: 1,
    activeSide: 'player',
    phase: 'SETUP', // 'SETUP' | 'ACTIVE' | 'FINISHED'
    winner: null,
    playerAe: RUSH_START_AE,
    maxAe: RUSH_MAX_AE,
    selectedActorUid: playerUnits[0]?.uid || null,
    oneMoreUid: null,
    playerUnits,
    enemyUnits,
    enemyHitsInRound: {},
    logs: [
      {
        id: nextUid('log'),
        round: 1,
        tone: 'system',
        text: 'Fase Setup 5v5: atur formasi 2 Depan & 3 Belakang lalu tekan Mulai Duel.',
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
  next.playerUnits[indexA] = {
    ...unitB,
    slot: indexA,
    line: indexA < 2 ? 'front' : 'back',
  };
  next.playerUnits[indexB] = {
    ...unitA,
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

function resolveEnemyBreakHit(state, actorUnit, target, breakAmount, events) {
  if (!target.alive || target.isBroken || breakAmount <= 0) return false;
  target.breakPips = Math.max(0, target.breakPips - breakAmount);
  if (target.breakPips === 0) {
    target.isBroken = true;
    target.stunned = true;
    target.shield = 0;
    state.oneMoreUid = actorUnit.uid;
    events.push({ uid: target.uid, type: 'weak', label: 'BREAK! · 1 MORE!' });
    pushLog(
      state,
      `BREAK!! ${target.name} Stun 1 giliran (+40% DMG)! ${actorUnit.name.split(' ')[0]} memperoleh 1 MORE!`,
      'ultimate'
    );
    return true;
  }
  events.push({ uid: target.uid, type: 'weak', label: `-${breakAmount} Break` });
  return false;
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

  const isOneMoreTurn = next.oneMoreUid === actor.uid;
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

  if (card.cost > 0 && next.playerAe < card.cost) {
    return { ok: false, error: `AE tidak cukup (butuh ${card.cost} AE).` };
  }

  const aliveAllies = next.playerUnits.filter((u) => u.alive);
  const aliveEnemies = next.enemyUnits.filter((u) => u.alive);
  if (aliveEnemies.length === 0) {
    return { ok: false, error: 'Semua musuh sudah tumbang.' };
  }

  // Bayar atau tambah AE
  next.playerAe = clamp(next.playerAe - card.cost + (card.aeGain || 0), 0, next.maxAe);

  const buffMult = 1 + (actor.swapBuffPct || 0) / 100;
  const actorShort = actor.name.split(' ')[0];
  const events = [];
  const targetUids = [];
  let triggeredBreak = false;
  let sfx = 'attack_slash';
  let actionFeed = '';

  if (card.kind === 'BASIC') {
    const target = aliveEnemies.find((u) => u.uid === targetEnemyUid) || aliveEnemies[0];
    targetUids.push(target.uid);
    const wasBroken = target.isBroken;
    const { hpDamage, shieldBlocked } = applyDamageToUnit(
      target,
      actor.atk * card.atkMult * buffMult,
      wasBroken
    );
    actor.ultimateGauge = clamp(actor.ultimateGauge + 20, 0, 100);
    if (target.alive) {
      triggeredBreak = resolveEnemyBreakHit(next, actor, target, 1, events);
    }
    events.unshift({
      uid: target.uid,
      type: wasBroken ? 'weak' : 'damage',
      label: `-${hpDamage}${shieldBlocked > 0 ? ` (${shieldBlocked} SHD)` : ''}${
        wasBroken ? ' +40%' : ''
      }`,
    });
    actionFeed = `${actorShort} memakai ${card.name} (+1 AE) → ${target.name.split(' ')[0]} (-${hpDamage} | ${
      triggeredBreak ? 'BREAK!' : '-1 Break'
    })`;
    pushLog(next, actionFeed, triggeredBreak ? 'ultimate' : 'clash');
    sfx = triggeredBreak ? 'break_shatter' : 'attack_slash';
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
      actionFeed = `${actorShort} memakai ${card.name} → Tim (+${amt} Shield)`;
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
      actionFeed = `${actorShort} memakai ${card.name} → Tim (+${maxHealed || '16%'} HP)`;
      pushLog(next, actionFeed, 'heal');
      sfx = 'heal';
    } else if (card.category === 'aoe_attack') {
      let topDmg = 0;
      for (const enemy of aliveEnemies) {
        targetUids.push(enemy.uid);
        const wasBroken = enemy.isBroken;
        const { hpDamage } = applyDamageToUnit(
          enemy,
          actor.atk * (card.atkMult || 1.0) * buffMult,
          wasBroken
        );
        topDmg = Math.max(topDmg, hpDamage);
        events.push({ uid: enemy.uid, type: 'damage', label: `-${hpDamage}` });
        if (enemy.alive && resolveEnemyBreakHit(next, actor, enemy, card.breakDamage || 1, events)) {
          triggeredBreak = true;
        }
      }
      actor.ultimateGauge = clamp(actor.ultimateGauge + 28, 0, 100);
      actionFeed = `${actorShort} memakai ${card.name} → Semua Musuh (-${topDmg} | ${
        triggeredBreak ? 'BREAK!' : '-1 Break'
      })`;
      pushLog(next, actionFeed, triggeredBreak ? 'ultimate' : 'clash');
      sfx = triggeredBreak ? 'break_shatter' : 'skill_cast';
    } else {
      const target = aliveEnemies.find((u) => u.uid === targetEnemyUid) || aliveEnemies[0];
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

      const { hpDamage, shieldBlocked } = applyDamageToUnit(
        target,
        actor.atk * skillMult * buffMult,
        wasBroken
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
      if (target.alive && card.breakDamage > 0) {
        triggeredBreak = resolveEnemyBreakHit(next, actor, target, card.breakDamage, events);
      }
      events.unshift({
        uid: target.uid,
        type: wasBroken ? 'weak' : 'damage',
        label: `-${hpDamage}${shieldBlocked > 0 ? ` (${shieldBlocked} SHD)` : ''}${
          wasBroken ? ' +40%' : ''
        }`,
      });
      actionFeed = `${actorShort} memakai ${card.name} → ${target.name.split(' ')[0]} (-${hpDamage} | ${
        triggeredBreak ? 'BREAK!' : `-${card.breakDamage} Break`
      })`;
      pushLog(next, actionFeed, triggeredBreak ? 'ultimate' : 'clash');
      sfx = triggeredBreak ? 'break_shatter' : 'skill_cast';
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
      actionFeed = `${actorShort} melepaskan ${card.name} → Tim (Heal & Shield)`;
      pushLog(next, `[ULTIMATE] ${actionFeed}`, 'ultimate');
    } else if (ultType === 'all_enemies') {
      let topDmg = 0;
      for (const enemy of aliveEnemies) {
        targetUids.push(enemy.uid);
        const { hpDamage } = applyDamageToUnit(
          enemy,
          actor.atk * 1.55 * buffMult,
          enemy.isBroken
        );
        topDmg = Math.max(topDmg, hpDamage);
        events.push({ uid: enemy.uid, type: 'damage', label: `-${hpDamage}` });
        if (enemy.alive && resolveEnemyBreakHit(next, actor, enemy, 1, events)) {
          triggeredBreak = true;
        }
      }
      actionFeed = `${actorShort} melepaskan ${card.name} → Semua Musuh (-${topDmg} | ${
        triggeredBreak ? 'BREAK!' : '-1 Break'
      })`;
      pushLog(next, `[ULTIMATE] ${actionFeed}`, 'ultimate');
    } else {
      const target =
        ultType === 'lowest_enemy'
          ? [...aliveEnemies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]
          : aliveEnemies.find((u) => u.uid === targetEnemyUid) || aliveEnemies[0];
      targetUids.push(target.uid);
      const wasBroken = target.isBroken;
      const { hpDamage, shieldBlocked } = applyDamageToUnit(
        target,
        actor.atk * 2.25 * buffMult,
        wasBroken
      );
      events.push({
        uid: target.uid,
        type: 'weak',
        label: `ULT -${hpDamage}${shieldBlocked > 0 ? ` (${shieldBlocked} SHD)` : ''}`,
      });
      if (target.alive && resolveEnemyBreakHit(next, actor, target, 2, events)) {
        triggeredBreak = true;
      }
      if (actor.id === 'mio') {
        aliveAllies.forEach((ally) => healUnit(ally, ally.maxHp * 0.2));
      }
      if (actor.id === 'origami') {
        aliveAllies.forEach((ally) => addUnitShield(ally, 320));
      }
      actionFeed = `${actorShort} melepaskan ${card.name} → ${target.name.split(' ')[0]} (-${hpDamage} | ${
        triggeredBreak ? 'BREAK!' : '-2 Break'
      })`;
      pushLog(next, `[ULTIMATE] ${actionFeed}`, 'ultimate');
    }
    sfx = triggeredBreak ? 'break_shatter' : 'ultimate_cutin';
  }

  // Konsumsi status aksi & swapBuffPct; bila triggeredBreak maka pertahankan oneMoreUid pada actor!
  actor.swapBuffPct = 0;
  actor.hasActed = true;
  if (!triggeredBreak) {
    next.oneMoreUid = null;
    next.selectedActorUid = resolveFirstPendingPlayerUid(next);
  } else {
    next.oneMoreUid = actor.uid;
    next.selectedActorUid = actor.uid;
  }

  const ended = checkWinner(next);
  const allPlayerActed =
    !ended && !next.oneMoreUid && next.playerUnits.every((u) => !u.alive || u.hasActed);

  return {
    ok: true,
    state: next,
    events,
    sfx,
    triggeredBreak,
    allPlayerActed,
    actionFeed,
    animMeta: {
      attackerUid: actor.uid,
      attackerSide: 'player',
      attackType: actor.attackType || 'melee',
      targetUids,
      cardCategory: card.category,
      elementColor: actor.ambientColor?.hex || '#0184FF',
    },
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
  next.selectedActorUid = null;
  next.enemyHitsInRound = {};
  pushLog(next, 'Giliran Tim Pemain berakhir. Giliran Tim Musuh dimulai.', 'system');
  return next;
}

export function resolveEnemyStep(state, enemyUid) {
  if (!state || state.phase === 'FINISHED') {
    return { ok: false, state, events: [], skipped: true, animMeta: null };
  }
  const next = cloneState(state);
  const actor = next.enemyUnits.find((u) => u.uid === enemyUid);
  if (!actor || !actor.alive) {
    return { ok: false, state: next, events: [], skipped: true, animMeta: null };
  }

  if (actor.stunned) {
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

  const { hpDamage, shieldBlocked } = applyDamageToUnit(target, actor.atk * mult, false);
  target.ultimateGauge = clamp(target.ultimateGauge + 12, 0, 100);

  const feed = `Enemy ${actor.name.split(' ')[0]} ${isUlt ? 'Ultimate Strike' : 'menyerang'} → ${
    target.name.split(' ')[0]
  } (-${hpDamage}${shieldBlocked > 0 ? ` | ${shieldBlocked} SHD` : ''})`;
  pushLog(next, feed, 'debuff');
  checkWinner(next);

  return {
    ok: true,
    state: next,
    events: [
      {
        uid: target.uid,
        type: 'damage',
        label: `-${hpDamage}${shieldBlocked > 0 ? ` (${shieldBlocked} SHD)` : ''}`,
      },
    ],
    sfx: isUlt ? 'ultimate_cutin' : 'attack_slash',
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
  next.playerAe = Math.min(next.maxAe, next.playerAe + 2);
  next.enemyHitsInRound = {};

  for (const u of [...next.playerUnits, ...next.enemyUnits]) {
    if (!u.alive) continue;
    u.hasActed = false;
    u.swapBuffPct = 0;
    if (u.shield > 0) {
      u.shield = Math.floor(u.shield * 0.75);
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
