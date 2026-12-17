import {
  AVAILABLE_CHARACTERS,
  getCharacterAttackType,
  getCharacterById,
} from '../data/characters.js';
import { resolveCharacterVisuals } from '../data/skins.js';

export const RUSH_START_AP = 3;
export const RUSH_MAX_AP = 5;
export const RUSH_HAND_CAP = 7;

export const RUSH_CARD_TEMPLATES = {
  strike: {
    key: 'strike',
    name: 'Strike',
    cost: 1,
    category: 'attack',
    targetRule: 'enemy',
    breakDamage: 1,
    atkMult: 1.05,
    ultGain: 18,
    shortEffect: '105% ATK · -1 Break',
    fullEffect: 'Menyerang 1 musuh sebesar 105% ATK tim aktif, mengurangi -1 Break, +18% Ult.',
  },
  heavy_slash: {
    key: 'heavy_slash',
    name: 'Heavy Slash',
    cost: 2,
    category: 'attack',
    targetRule: 'enemy',
    breakDamage: 1,
    atkMult: 1.75,
    ultGain: 25,
    shortEffect: '175% ATK · -1 Break',
    fullEffect: 'Tebasan berat 175% ATK ke 1 musuh (-1 Break, +25% Ult Gauge).',
  },
  double_hit: {
    key: 'double_hit',
    name: 'Double Hit',
    cost: 1,
    category: 'attack',
    targetRule: 'enemy',
    breakDamage: 2,
    atkMult: 1.12,
    hits: 2,
    ultGain: 20,
    shortEffect: '2× Hit · -2 Break',
    fullEffect: 'Menyerang 2 kali total 112% ATK dan langsung mengikis -2 Break musuh.',
  },
  aegis_shield: {
    key: 'aegis_shield',
    name: 'Aegis Shield',
    cost: 1,
    category: 'shield',
    targetRule: 'instant',
    breakDamage: 0,
    ultGain: 15,
    shortEffect: 'Shield Tim · +15% Ult',
    fullEffect: 'Memberikan Shield taktis ke seluruh tim hidup dan +15% Ultimate Gauge.',
  },
  heal_pulse: {
    key: 'heal_pulse',
    name: 'Heal Pulse',
    cost: 1,
    category: 'heal',
    targetRule: 'instant',
    breakDamage: 0,
    ultGain: 15,
    shortEffect: 'Heal Tim · +15% Ult',
    fullEffect: 'Memulihkan 16% Max HP seluruh rekan tim yang hidup dan mengisi +15% Ult.',
  },
  draw_rush: {
    key: 'draw_rush',
    name: 'Draw Rush',
    cost: 1,
    category: 'utility',
    targetRule: 'instant',
    breakDamage: 0,
    drawCount: 2,
    ultGain: 20,
    shortEffect: 'Tarik +2 Kartu · +20% Ult',
    fullEffect: 'Menarik 2 kartu baru ke tangan serta menambah +20% Ultimate Gauge ke unit.',
  },
};

const DECK_BLUEPRINT = [
  'strike',
  'strike',
  'strike',
  'double_hit',
  'double_hit',
  'heavy_slash',
  'heavy_slash',
  'aegis_shield',
  'aegis_shield',
  'heal_pulse',
  'draw_rush',
];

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
    alive: true,
  };
}

function makeRushCard(templateKey, actorUnit = null) {
  const tpl = RUSH_CARD_TEMPLATES[templateKey] || RUSH_CARD_TEMPLATES.strike;
  return {
    uid: nextUid('rcard'),
    templateKey: tpl.key,
    name: tpl.name,
    cost: tpl.cost,
    category: tpl.category,
    targetRule: tpl.targetRule,
    breakDamage: tpl.breakDamage || 0,
    atkMult: tpl.atkMult || 0,
    hits: tpl.hits || 1,
    drawCount: tpl.drawCount || 0,
    ultGain: tpl.ultGain || 15,
    shortEffect: tpl.shortEffect,
    fullEffect: tpl.fullEffect,
    isUltimate: false,
    ownerUid: actorUnit?.uid || null,
    ownerName: actorUnit?.name?.split(' ')[0] || null,
  };
}

function makeUltimateCard(unit) {
  const targetType = unit?.ultimate?.targetType || 'single_enemy';
  const isAllAllies = targetType === 'all_allies';
  const isAllEnemies = targetType === 'all_enemies';

  return {
    uid: nextUid('rult'),
    templateKey: `ult_${unit.id}`,
    name: unit.ultimate?.name || 'Astral Ultimate',
    cost: 0,
    category: 'ultimate',
    targetRule: isAllAllies || isAllEnemies ? 'instant' : 'enemy',
    ultimateTargetType: targetType,
    breakDamage: isAllAllies ? 0 : isAllEnemies ? 1 : 2,
    atkMult: isAllEnemies ? 1.5 : 2.15,
    shortEffect: isAllAllies
      ? '0 AP · Heal & Shield Tim'
      : isAllEnemies
        ? '0 AP · AoE 150% (-1 BRK)'
        : '0 AP · 215% ATK (-2 BRK)',
    fullEffect: unit.ultimate?.desc || 'Ultimate 0 AP berdaya hancur tinggi.',
    isUltimate: true,
    ownerUid: unit.uid,
    ownerId: unit.id,
    ownerName: unit.name,
    portrait: unit.portrait,
    fallbackPortrait: unit.fallbackPortrait,
  };
}

function buildShuffledDeck(playerUnits) {
  const alivePlayers = playerUnits.filter((u) => u.alive);
  const pool = [...DECK_BLUEPRINT, ...DECK_BLUEPRINT];
  return shuffleArray(pool).map((key, idx) => {
    const owner = alivePlayers[idx % Math.max(1, alivePlayers.length)] || playerUnits[0];
    return makeRushCard(key, owner);
  });
}

function drawCardsIntoHand(state, count) {
  for (let i = 0; i < count; i += 1) {
    if (state.hand.length >= RUSH_HAND_CAP) break;
    if (state.drawPile.length === 0) {
      state.drawPile = buildShuffledDeck(state.playerUnits);
    }
    const drawn = state.drawPile.shift();
    if (drawn) {
      state.hand.push(drawn);
    }
  }
}

function syncReadyUltimatesToHand(state) {
  for (const unit of state.playerUnits) {
    if (!unit.alive || unit.ultimateGauge < 100) continue;
    const alreadyInHand = state.hand.some(
      (c) => c.isUltimate && c.ownerUid === unit.uid
    );
    if (!alreadyInHand) {
      if (state.hand.length >= RUSH_HAND_CAP) {
        const replaceableIdx = state.hand.findIndex((c) => !c.isUltimate);
        if (replaceableIdx >= 0) {
          state.hand.splice(replaceableIdx, 1);
        }
      }
      if (state.hand.length < RUSH_HAND_CAP) {
        state.hand.push(makeUltimateCard(unit));
      }
    }
  }
}

function cloneState(state) {
  return {
    ...state,
    playerUnits: state.playerUnits.map((u) => ({ ...u })),
    enemyUnits: state.enemyUnits.map((u) => ({ ...u })),
    hand: state.hand.map((c) => ({ ...c })),
    drawPile: state.drawPile.map((c) => ({ ...c })),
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

function chargeTeamUltimates(units, amount, specificUid = null) {
  const readyNames = [];
  if (specificUid) {
    const unit = units.find((u) => u.uid === specificUid && u.alive);
    if (unit) {
      const before = unit.ultimateGauge;
      unit.ultimateGauge = clamp(unit.ultimateGauge + amount, 0, 100);
      if (before < 100 && unit.ultimateGauge >= 100) {
        readyNames.push(unit.name.split(' ')[0]);
      }
      return readyNames;
    }
  }
  const alive = units.filter((u) => u.alive && u.ultimateGauge < 100);
  if (alive.length > 0) {
    const pick = alive[Math.floor(Math.random() * alive.length)];
    pick.ultimateGauge = clamp(pick.ultimateGauge + amount, 0, 100);
    if (pick.ultimateGauge >= 100) {
      readyNames.push(pick.name.split(' ')[0]);
    }
  }
  return readyNames;
}

/**
 * Buat state awal mode Rush Break 5v5 (2 Depan, 3 Belakang; mulai di fase 'SETUP')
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

  // Fallback otomatis ke slot ke-5 dari unit dimiliki atau daftar karakter tersedia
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

  // Pertahankan urutan slot pemain persis dari Lineup 5v5 (0,1 = Baris Depan, 2,3,4 = Baris Belakang)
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

  const state = {
    mode: 'rush_break',
    aiDifficulty,
    round: 1,
    activeSide: 'player',
    phase: 'SETUP', // 'SETUP' | 'ACTIVE' | 'FINISHED'
    winner: null,
    playerAp: RUSH_START_AP,
    roundMaxAp: RUSH_START_AP,
    maxApCap: RUSH_MAX_AP,
    playerUnits,
    enemyUnits,
    hand: [],
    drawPile: buildShuffledDeck(playerUnits),
    enemyHitsInRound: {},
    logs: [
      {
        id: nextUid('log'),
        round: 1,
        tone: 'system',
        text: 'Fase Setup 5v5: atur formasi 3 Belakang & 2 Depan lalu tekan Mulai Duel.',
      },
    ],
  };

  drawCardsIntoHand(state, 4);
  return state;
}

/**
 * Ganti unit pada slot tertentu selama fase SETUP (mis. mengganti slot ke-5 dari unit dimiliki).
 */
export function replaceRushSlotUnit(state, slotIdx, newCharId, equippedSkins = {}) {
  if (!state || state.phase !== 'SETUP') return state;
  const char = getCharacterById(newCharId);
  if (!char || slotIdx < 0 || slotIdx >= state.playerUnits.length) return state;
  if (state.playerUnits.some((u, idx) => idx !== slotIdx && u.id === newCharId)) {
    return state;
  }
  const next = cloneState(state);
  next.playerUnits[slotIdx] = createRushUnit(
    char,
    'player',
    slotIdx,
    equippedSkins,
    next.aiDifficulty
  );
  next.drawPile = buildShuffledDeck(next.playerUnits);
  return next;
}

/**
 * Tukar posisi 2 unit pemain selama fase SETUP (Baris Depan <-> Baris Belakang)
 */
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
  return next;
}

/**
 * Kunci formasi Baris Depan / Belakang dan mulai Ronde 1.
 */
export function confirmRushFormation(state) {
  if (!state || state.phase !== 'SETUP') return state;
  const next = cloneState(state);
  next.phase = 'ACTIVE';
  pushLog(
    next,
    'Formasi terkunci! Ronde 1 dimulai (3 AP). Hancurkan Break Pip musuh untuk Stun (+40% DMG) & RUSH!',
    'system'
  );
  return next;
}

function resolveEnemyBreakHit(state, target, breakAmount, events) {
  if (!target.alive || target.isBroken || breakAmount <= 0) return false;
  target.breakPips = Math.max(0, target.breakPips - breakAmount);
  if (target.breakPips === 0) {
    target.isBroken = true;
    target.stunned = true;
    target.shield = 0;
    state.playerAp += 1;
    drawCardsIntoHand(state, 1);
    events.push({ uid: target.uid, type: 'weak', label: 'BREAK! · RUSH +1 AP/+1 Kartu' });
    pushLog(
      state,
      `BREAK!! ${target.name} Stagger/Stun 1 giliran (+40% Damage)! RUSH aktif: +1 AP & tarik +1 Kartu!`,
      'ultimate'
    );
    return true;
  }
  events.push({ uid: target.uid, type: 'weak', label: `-${breakAmount} Break` });
  return false;
}

/**
 * Tentukan unit pemain hidup yang mengeksekusi kartu Rush Break.
 */
export function resolveRushCardActor(state, card) {
  const aliveAllies = (state?.playerUnits || []).filter((u) => u.alive);
  if (aliveAllies.length === 0) return null;
  return aliveAllies.find((u) => u.uid === card?.ownerUid) || aliveAllies[0];
}

/**
 * Mainkan 1 kartu dari tangan pemain pada giliran pemain.
 */
export function playRushCard(state, cardUid, targetEnemyUid = null) {
  if (!state || state.phase !== 'ACTIVE') {
    return { ok: false, error: 'Selesaikan fase setup atau duel sudah berakhir.' };
  }
  if (state.activeSide !== 'player') {
    return { ok: false, error: 'Tunggu giliran tim lawan selesai.' };
  }

  const next = cloneState(state);
  const cardIndex = next.hand.findIndex((c) => c.uid === cardUid);
  if (cardIndex < 0) {
    return { ok: false, error: 'Kartu tidak ditemukan di tangan.' };
  }

  const card = next.hand[cardIndex];
  if (!card.isUltimate && next.playerAp < card.cost) {
    return { ok: false, error: `AP tidak cukup (butuh ${card.cost} AP).` };
  }

  const aliveAllies = next.playerUnits.filter((u) => u.alive);
  const aliveEnemies = next.enemyUnits.filter((u) => u.alive);
  if (aliveAllies.length === 0 || aliveEnemies.length === 0) {
    return { ok: false, error: 'Tidak ada unit aktif tersisa.' };
  }

  const avgTeamAtk =
    aliveAllies.reduce((sum, u) => sum + u.atk, 0) / aliveAllies.length;
  const ownerUnit = resolveRushCardActor(next, card) || aliveAllies[0];
  const atkPower = card.isUltimate
    ? ownerUnit.atk
    : Math.round((ownerUnit.atk + avgTeamAtk) / 2);

  next.hand.splice(cardIndex, 1);
  if (!card.isUltimate) {
    next.playerAp = Math.max(0, next.playerAp - card.cost);
  } else {
    ownerUnit.ultimateGauge = 0;
  }

  const events = [];
  let triggeredBreak = false;
  let sfx = 'attack_slash';
  const targetUids = [];
  let actionFeed = '';
  const actorShort = ownerUnit.name.split(' ')[0];

  if (card.category === 'attack') {
    const target =
      aliveEnemies.find((u) => u.uid === targetEnemyUid) || aliveEnemies[0];
    targetUids.push(target.uid);
    const wasBroken = target.isBroken;
    const rawTotal = atkPower * card.atkMult;
    const hits = card.hits || 1;
    let totalHpDmg = 0;
    let totalBlocked = 0;

    for (let h = 0; h < hits; h += 1) {
      if (!target.alive) break;
      const dmgPerHit = rawTotal / hits;
      const { hpDamage, shieldBlocked } = applyDamageToUnit(
        target,
        dmgPerHit,
        target.isBroken
      );
      totalHpDmg += hpDamage;
      totalBlocked += shieldBlocked;
    }

    if (target.alive && card.breakDamage > 0) {
      triggeredBreak = resolveEnemyBreakHit(next, target, card.breakDamage, events);
    }

    chargeTeamUltimates(next.playerUnits, card.ultGain, ownerUnit.uid);
    events.unshift({
      uid: target.uid,
      type: wasBroken ? 'weak' : 'damage',
      label: `-${totalHpDmg}${totalBlocked > 0 ? ` (${totalBlocked} SHD)` : ''}${
        wasBroken ? ' +40%' : ''
      }`,
    });
    const breakPart = triggeredBreak
      ? 'BREAK!'
      : card.breakDamage > 0
        ? `-${card.breakDamage} Break`
        : '';
    actionFeed = `${actorShort} menggunakan ${card.name} → ${target.name.split(' ')[0]} (-${totalHpDmg}${
      breakPart ? ` | ${breakPart}` : ''
    })`;
    pushLog(
      next,
      `${actorShort} (${ownerUnit.attackType.toUpperCase()}) memainkan ${card.name} ke ${target.name} (${totalHpDmg} damage${
        card.breakDamage > 0 ? `, -${card.breakDamage} Break` : ''
      }).`,
      triggeredBreak ? 'ultimate' : 'clash'
    );
    sfx = triggeredBreak ? 'break_shatter' : 'attack_slash';
  } else if (card.category === 'shield') {
    const shieldAmount = Math.round(
      (aliveAllies.reduce((s, u) => s + u.maxHp, 0) / aliveAllies.length) * 0.14
    );
    aliveAllies.forEach((ally) => {
      const gained = addUnitShield(ally, shieldAmount);
      if (gained > 0) events.push({ uid: ally.uid, type: 'buff', label: `+${gained} SHD` });
    });
    chargeTeamUltimates(next.playerUnits, card.ultGain);
    actionFeed = `${actorShort} menggunakan ${card.name} → Tim (+${shieldAmount} Shield)`;
    pushLog(next, `Aegis Shield memberi +${shieldAmount} Shield ke seluruh tim.`, 'buff');
    sfx = 'shield_buff';
  } else if (card.category === 'heal') {
    let sampleHeal = 0;
    aliveAllies.forEach((ally) => {
      const healed = healUnit(ally, ally.maxHp * 0.16);
      if (healed > 0) {
        sampleHeal = Math.max(sampleHeal, healed);
        events.push({ uid: ally.uid, type: 'heal', label: `+${healed} HP` });
      }
      ally.ultimateGauge = clamp(ally.ultimateGauge + 12, 0, 100);
    });
    actionFeed = `${actorShort} menggunakan ${card.name} → Tim (+${sampleHeal || '16%'} HP)`;
    pushLog(next, 'Heal Pulse memulihkan HP seluruh operatif tim.', 'buff');
    sfx = 'heal';
  } else if (card.category === 'utility') {
    const prevCount = next.hand.length;
    drawCardsIntoHand(next, card.drawCount || 2);
    const drawnActual = next.hand.length - prevCount;
    chargeTeamUltimates(next.playerUnits, card.ultGain);
    events.push({ uid: ownerUnit.uid, type: 'buff', label: `DRAW +${drawnActual}` });
    actionFeed = `${actorShort} menggunakan ${card.name} (+${drawnActual} Kartu · +${card.ultGain}% Ult)`;
    pushLog(
      next,
      `Draw Rush menarik +${drawnActual} kartu dan mengisi +${card.ultGain}% Ult.`,
      'buff'
    );
    sfx = 'energy_surge';
  } else if (card.category === 'ultimate') {
    const ultType = card.ultimateTargetType || 'single_enemy';
    if (ultType === 'all_allies') {
      aliveAllies.forEach((ally) => {
        const h = healUnit(ally, ally.maxHp * 0.28);
        const s = addUnitShield(ally, ally.maxHp * 0.22);
        events.push({
          uid: ally.uid,
          type: 'heal',
          label: `${h > 0 ? `+${h} HP ` : ''}${s > 0 ? `+${s} SHD` : ''}`.trim() || 'BUFF',
        });
      });
      actionFeed = `${actorShort} mengaktifkan ${card.name} → Seluruh Tim (Heal & Shield)`;
      pushLog(
        next,
        `[ULTIMATE] ${ownerUnit.name} mengaktifkan ${card.name}: pemulihan & Shield seluruh tim!`,
        'ultimate'
      );
    } else if (ultType === 'all_enemies') {
      let sampleDmg = 0;
      for (const enemy of aliveEnemies) {
        targetUids.push(enemy.uid);
        const { hpDamage } = applyDamageToUnit(
          enemy,
          ownerUnit.atk * 1.5,
          enemy.isBroken
        );
        sampleDmg = Math.max(sampleDmg, hpDamage);
        events.push({ uid: enemy.uid, type: 'damage', label: `-${hpDamage}` });
        if (enemy.alive && resolveEnemyBreakHit(next, enemy, 1, events)) {
          triggeredBreak = true;
        }
      }
      actionFeed = `${actorShort} mengaktifkan ${card.name} → Semua Musuh (-${sampleDmg} | -1 Break)`;
      pushLog(
        next,
        `[ULTIMATE] ${ownerUnit.name} melancarkan ${card.name} ke seluruh musuh!`,
        'ultimate'
      );
    } else {
      const target =
        ultType === 'lowest_enemy'
          ? [...aliveEnemies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]
          : aliveEnemies.find((u) => u.uid === targetEnemyUid) || aliveEnemies[0];
      targetUids.push(target.uid);
      const wasBroken = target.isBroken;
      const { hpDamage, shieldBlocked } = applyDamageToUnit(
        target,
        ownerUnit.atk * 2.15,
        wasBroken
      );
      events.push({
        uid: target.uid,
        type: 'weak',
        label: `ULT -${hpDamage}${shieldBlocked > 0 ? ` (${shieldBlocked} SHD)` : ''}`,
      });
      if (target.alive && resolveEnemyBreakHit(next, target, 2, events)) {
        triggeredBreak = true;
      }
      if (ownerUnit.id === 'mio') {
        aliveAllies.forEach((ally) => healUnit(ally, ally.maxHp * 0.2));
      }
      if (ownerUnit.id === 'origami') {
        aliveAllies.forEach((ally) => addUnitShield(ally, 320));
      }
      actionFeed = `${actorShort} mengaktifkan ${card.name} → ${target.name.split(' ')[0]} (-${hpDamage} | ${
        triggeredBreak ? 'BREAK!' : '-2 Break'
      })`;
      pushLog(
        next,
        `[ULTIMATE] ${ownerUnit.name} menghantam ${target.name} dengan ${card.name} (${hpDamage} damage)!`,
        'ultimate'
      );
    }
    sfx = triggeredBreak ? 'break_shatter' : 'ultimate_cutin';
  }

  syncReadyUltimatesToHand(next);
  checkWinner(next);

  return {
    ok: true,
    state: next,
    events,
    sfx,
    triggeredBreak,
    actionFeed,
    animMeta: {
      attackerUid: ownerUnit.uid,
      attackerSide: 'player',
      attackType: ownerUnit.attackType || 'melee',
      targetUids,
      cardCategory: card.category,
      elementColor: ownerUnit.ambientColor?.hex || '#0184FF',
    },
  };
}

/**
 * Pemain menekan END TURN -> masuk fase giliran Enemy Team.
 */
export function startEnemyRushTurn(state) {
  if (!state || state.phase !== 'ACTIVE') return state;
  const next = cloneState(state);
  next.activeSide = 'ai';
  next.enemyHitsInRound = {};
  pushLog(next, 'Giliran Tim Pemain berakhir. Giliran Tim Musuh dimulai.', 'system');
  return next;
}

/**
 * Jalankan aksi 1 musuh (melee memprioritaskan Baris Depan pemain lebih sering).
 */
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
    pushLog(
      next,
      `${actor.name} Stagger (STUN) dan melewatkan aksinya sebelum memulihkan Break Meter.`,
      'buff'
    );
    return {
      ok: true,
      state: next,
      events: [{ uid: actor.uid, type: 'buff', label: 'RECOVER BREAK' }],
      sfx: 'tab_switch',
      skipped: true,
      actionFeed: `${actor.name.split(' ')[0]} terkena STUN — melewatkan giliran`,
      animMeta: null,
    };
  }

  const alivePlayers = next.playerUnits.filter((u) => u.alive);
  if (alivePlayers.length === 0) {
    checkWinner(next);
    return {
      ok: true,
      state: next,
      events: [],
      sfx: 'attack_slash',
      skipped: true,
      actionFeed: '',
      animMeta: null,
    };
  }

  if (
    (actor.roleClass === 'support' || actor.roleClass === 'vanguard') &&
    actor.shield === 0 &&
    Math.random() < 0.35
  ) {
    const shd = Math.round(actor.maxHp * 0.12);
    const gained = addUnitShield(actor, shd);
    pushLog(next, `Enemy ${actor.name} mengaktifkan Guard Shield (+${gained} SHD).`, 'debuff');
    return {
      ok: true,
      state: next,
      events: [{ uid: actor.uid, type: 'buff', label: `+${gained} SHD` }],
      sfx: 'shield_buff',
      skipped: false,
      actionFeed: `Enemy ${actor.name.split(' ')[0]} mengaktifkan Guard Shield (+${gained} SHD)`,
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

  // Baris Depan lebih sering ditarget oleh serangan musuh (70% prioritas jika Baris Depan masih ada)
  const frontCandidates = pool.filter((u) => u.line === 'front');
  const chosenPool =
    frontCandidates.length > 0 && Math.random() < 0.72 ? frontCandidates : pool;
  const target = chosenPool[Math.floor(Math.random() * chosenPool.length)];
  next.enemyHitsInRound[target.uid] = (next.enemyHitsInRound[target.uid] || 0) + 1;

  const isUlt = actor.ultimateGauge >= 100;
  const mult = isUlt ? 1.45 : 0.95;
  if (isUlt) actor.ultimateGauge = 0;
  else actor.ultimateGauge = clamp(actor.ultimateGauge + 35, 0, 100);

  const { hpDamage, shieldBlocked } = applyDamageToUnit(target, actor.atk * mult, false);
  target.ultimateGauge = clamp(target.ultimateGauge + 12, 0, 100);

  pushLog(
    next,
    `Enemy ${actor.name} (${actor.attackType.toUpperCase()}) ${
      isUlt ? 'melancarkan Serangan Penuh' : 'menyerang'
    } ke ${target.name} (${hpDamage} damage).`,
    'debuff'
  );
  syncReadyUltimatesToHand(next);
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
    actionFeed: `Enemy ${actor.name.split(' ')[0]} ${
      isUlt ? 'Serangan Penuh' : 'menyerang'
    } → ${target.name.split(' ')[0]} (-${hpDamage}${
      shieldBlocked > 0 ? ` | ${shieldBlocked} SHD` : ''
    })`,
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
  if (!state || state.phase !== 'ACTIVE') return state;
  const next = cloneState(state);
  next.round += 1;
  next.activeSide = 'player';
  next.roundMaxAp = Math.min(RUSH_MAX_AP, RUSH_START_AP + (next.round - 1));
  next.playerAp = next.roundMaxAp;
  next.enemyHitsInRound = {};

  for (const u of [...next.playerUnits, ...next.enemyUnits]) {
    if (!u.alive) continue;
    if (u.shield > 0) {
      u.shield = Math.floor(u.shield * 0.75);
    }
  }

  next.hand = next.hand.filter((c) => c.isUltimate);
  drawCardsIntoHand(next, 5 - next.hand.length);
  syncReadyUltimatesToHand(next);

  pushLog(
    next,
    `Ronde ${next.round} — Giliran Tim Pemain (${next.playerAp} AP).`,
    'system'
  );
  return next;
}
