import {
  AVAILABLE_CHARACTERS,
  CHARACTERS,
  getCharacterById,
} from '../data/characters.js';
import { resolveCharacterVisuals } from '../data/skins.js';
import {
  CARDS,
  CHAOS_CARDS,
  MAX_AP_PER_TURN,
  buildActionDeck,
} from '../data/cards.js';

export const HAND_LIMIT = 5;
export const MAX_HAND_SIZE = 7;

/**
 * Fisher-Yates shuffle (non-mutating).
 */
export function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function uidSuffix() {
  return Math.random().toString(36).slice(2, 7);
}

/**
 * Buat state awal unit di arena dari template karakter.
 */
export function createUnitState(charTemplate, side, slot, equippedSkins = {}) {
  const visuals = resolveCharacterVisuals(charTemplate, equippedSkins);
  return {
    uid: `${side}-${charTemplate.id}`,
    side,
    slot,
    id: charTemplate.id,
    name: charTemplate.name,
    title: charTemplate.title,
    roleClass: charTemplate.roleClass || 'striker',
    origin: charTemplate.origin || null,
    skinId: visuals.skin?.id || null,
    skinName: visuals.skin?.name || null,
    portrait: visuals.portrait || charTemplate.portrait || null,
    ultimateArt: visuals.ultimateArt || charTemplate.ultimateArt || null,
    fallbackPortrait: visuals.fallbackPortrait || charTemplate.portrait || null,
    fallbackUltimateArt: visuals.fallbackUltimateArt || charTemplate.ultimateArt || null,
    element: charTemplate.element,
    ambientColor: charTemplate.ambientColor
      ? { ...charTemplate.ambientColor }
      : { name: 'Astral Violet', hex: '#a855f7', secondaryHex: '#c084fc', glowClass: 'shadow-purple-500/50 text-purple-300' },
    maxHp: charTemplate.maxHp,
    hp: charTemplate.maxHp,
    baseAtk: charTemplate.baseAtk,
    speed: charTemplate.speed,
    passiveKey: charTemplate.passiveKey,
    passiveDesc: charTemplate.passiveDesc,
    ultimate: { ...charTemplate.ultimate },
    shield: 0,
    ultimateGauge: 0,
    alive: true,
    rikuChaosStacks: 0,
    arenaFallenStacks: 0,
    lastStandActive: false,
    lastStandAtkBonus: 0,
    infinityDebuffBlockedThisTurn: false,
    adaptedElements: [],
    adaptedDebuffs: [],
    buffs: [],
    debuffs: [],
  };
}

/**
 * Pilih 4 karakter acak & sisanya untuk Enemy (hanya karakter isAvailable !== false).
 */
export function pickRandomDraftIds(allowedPlayerIds = null) {
  const playerPool =
    allowedPlayerIds && allowedPlayerIds.length >= 4
      ? AVAILABLE_CHARACTERS.filter((c) => allowedPlayerIds.includes(c.id))
      : AVAILABLE_CHARACTERS;
  const shuffledPlayer = shuffleArray(playerPool).map((c) => c.id);
  const playerIds = shuffledPlayer.slice(0, 4);
  const aiPool = shuffleArray(
    AVAILABLE_CHARACTERS.filter((c) => !playerIds.includes(c.id))
  ).map((c) => c.id);
  return {
    playerIds,
    aiIds: aiPool.slice(0, 4),
  };
}

/**
 * Ambil N kartu Action dari Shared Deck (otomatis kocok ulang discard non-Chaos jika deck habis).
 */
export function drawFromSharedDeck(deck, discardPile, count) {
  let currentDeck = [...deck];
  let currentDiscard = [...discardPile];
  const drawn = [];

  for (let i = 0; i < count; i += 1) {
    if (currentDeck.length === 0) {
      const actionDiscard = currentDiscard.filter((c) => c.category !== 'CHAOS');
      if (actionDiscard.length === 0) {
        currentDeck = shuffleArray(buildActionDeck(2));
      } else {
        currentDeck = shuffleArray(actionDiscard);
        currentDiscard = currentDiscard.filter((c) => c.category === 'CHAOS');
      }
    }
    const top = currentDeck.shift();
    if (top) {
      drawn.push({
        ...top,
        instanceId: `${top.id}-${uidSuffix()}`,
      });
    }
  }

  return { drawn, deck: currentDeck, discardPile: currentDiscard };
}

/**
 * Inisialisasi match 4v4 baru dari daftar 4 ID karakter pemain.
 */
export function createDuelState(
  playerCharIds,
  aiDifficulty = 'normal',
  playerEquippedSkins = {}
) {
  const validPlayerIds =
    Array.isArray(playerCharIds) && playerCharIds.length >= 1
      ? playerCharIds.filter((id) => Boolean(getCharacterById(id))).slice(0, 4)
      : pickRandomDraftIds().playerIds;
  const resolvedPlayerIds =
    validPlayerIds.length >= 1 ? validPlayerIds : pickRandomDraftIds().playerIds;

  const aiCharIds = shuffleArray(
    AVAILABLE_CHARACTERS.filter((c) => !resolvedPlayerIds.includes(c.id))
  )
    .slice(0, 4)
    .map((c) => c.id);

  const playerUnits = resolvedPlayerIds.map((id, idx) =>
    createUnitState(getCharacterById(id), 'player', idx, playerEquippedSkins)
  );
  const aiUnits = aiCharIds.map((id, idx) => {
    const unit = createUnitState(getCharacterById(id), 'ai', idx);
    if (aiDifficulty === 'hard') {
      unit.maxHp = Math.round(unit.maxHp * 1.15);
      unit.hp = unit.maxHp;
      unit.baseAtk = Math.round(unit.baseAtk * 1.15);
    }
    return unit;
  });

  let deck = shuffleArray(buildActionDeck(2));
  let discardPile = [];

  const playerDraw = drawFromSharedDeck(deck, discardPile, HAND_LIMIT);
  deck = playerDraw.deck;
  discardPile = playerDraw.discardPile;

  const aiDraw = drawFromSharedDeck(deck, discardPile, HAND_LIMIT);
  deck = aiDraw.deck;
  discardPile = aiDraw.discardPile;

  return {
    turn: 1,
    aiDifficulty,
    phase: 'PLAYER_ACTION', // PLAYER_ACTION | AI_ACTION | CLASH | FINISHED
    winner: null,
    aiTurnTargetCounts: {},
    deck,
    discardPile,
    player: {
      units: playerUnits,
      hand: playerDraw.drawn,
      ap: MAX_AP_PER_TURN,
      maxAp: MAX_AP_PER_TURN,
      bonusApNextTurn: 0,
      apPenaltyNextTurn: 0,
      usedFirstBuffDiscount: false,
    },
    ai: {
      units: aiUnits,
      hand: aiDraw.drawn,
      ap: aiDifficulty === 'hard' ? MAX_AP_PER_TURN + 1 : MAX_AP_PER_TURN,
      maxAp: aiDifficulty === 'hard' ? MAX_AP_PER_TURN + 1 : MAX_AP_PER_TURN,
      bonusApNextTurn: 0,
      apPenaltyNextTurn: 0,
      usedFirstBuffDiscount: false,
    },
    logs: [
      {
        id: `log-init-${uidSuffix()}`,
        turn: 1,
        tone: 'system',
        text: `Duel dimulai${aiDifficulty === 'hard' ? ' (HARD MODE)' : ''}! Shared Action Deck dikocok. Giliran taktis Pemain (3 AP).`,
      },
    ],
  };
}

function appendLog(logs, turn, text, tone = 'info') {
  const entry = {
    id: `log-${uidSuffix()}`,
    turn,
    tone,
    text,
  };
  return [entry, ...logs].slice(0, 40);
}

function cloneSide(sideState) {
  return {
    ...sideState,
    hand: [...sideState.hand],
    units: sideState.units.map((u) => ({
      ...u,
      adaptedElements: [...(u.adaptedElements || [])],
      adaptedDebuffs: [...(u.adaptedDebuffs || [])],
      buffs: u.buffs.map((b) => ({ ...b })),
      debuffs: u.debuffs.map((d) => ({ ...d })),
    })),
  };
}

function cloneState(state) {
  return {
    ...state,
    aiTurnTargetCounts: { ...(state.aiTurnTargetCounts || {}) },
    deck: [...state.deck],
    discardPile: [...state.discardPile],
    player: cloneSide(state.player),
    ai: cloneSide(state.ai),
    logs: [...state.logs],
  };
}

/**
 * Pemilihan target AI berbasis Taunt + Weighted Random Aggro + Anti-Focus-Fire (maks 2 hit di R1-R3).
 * Slot depan (0 & 1) mendapat bobot 35% per slot; slot belakang (2 & 3) mendapat bobot 15% per slot.
 * Mulai Round 4+, target sekarat (HP < 30%) mendapat sedikit peningkatan prioritas aggro.
 */
function pickAiTargetWithAggro(
  candidates,
  state,
  { preferShield = false, preferBuffed = false, ignoreCap = false } = {}
) {
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  const turn = state?.turn || 1;
  const counts = state?.aiTurnTargetCounts || {};

  // Anti-burst / anti-focus fire di R1..R3: maks 2x target ke unit yang sama jika rekan lain masih tersedia
  const underCap =
    !ignoreCap && turn <= 3
      ? candidates.filter((u) => (counts[u.uid] || 0) < 2)
      : candidates;
  const pool = underCap.length > 0 ? underCap : candidates;

  // 1. Wajib menyerang target berstatus Taunt jika ada
  const tauntTarget = pool.find((u) => hasDebuff(u, 'taunt_beacon'));
  if (tauntTarget) return tauntTarget;

  // Jika R1-R3 ada taunt tapi sudah kena 2x, cek apakah memang tidak ada opsi lain
  if (turn <= 3) {
    const anyTaunt = candidates.find((u) => hasDebuff(u, 'taunt_beacon'));
    if (anyTaunt && underCap.length === 0) return anyTaunt;
  }

  // 2. Weighted Random Aggro: Slot depan (0,1) = 35, Slot belakang (2,3) = 15
  const weighted = pool.map((unit) => {
    let w = (unit.slot ?? 0) <= 1 ? 35 : 15;
    if (turn >= 4 && unit.hp / unit.maxHp < 0.3) {
      w *= 1.45;
    }
    if (preferShield && unit.shield > 0) {
      w *= 1.65;
    }
    if (preferBuffed && (unit.buffs?.length > 0 || unit.shield > 0)) {
      w *= 1.4;
    }
    return { unit, weight: Math.max(1, w) };
  });

  const totalWeight = weighted.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const item of weighted) {
    roll -= item.weight;
    if (roll <= 0) return item.unit;
  }
  return weighted[weighted.length - 1].unit;
}

function recordAiTargetHit(state, targetUnit) {
  if (!state || state.mode === 'pvp' || !targetUnit || targetUnit.side !== 'player') return;
  if (!state.aiTurnTargetCounts) state.aiTurnTargetCounts = {};
  state.aiTurnTargetCounts[targetUnit.uid] =
    (state.aiTurnTargetCounts[targetUnit.uid] || 0) + 1;
}

export function getOpponentSide(side) {
  return side === 'player' ? 'ai' : 'player';
}

export function findUnit(state, uid) {
  return (
    state.player.units.find((u) => u.uid === uid) ||
    state.ai.units.find((u) => u.uid === uid) ||
    null
  );
}

export function getAliveUnits(sideState) {
  return sideState.units.filter((u) => u.alive && u.hp > 0);
}

export function hasBuff(unit, key) {
  return unit.buffs.some((b) => b.key === key);
}

export function hasDebuff(unit, key) {
  return unit.debuffs.some((d) => d.key === key);
}

/**
 * Hitung ATK efektif unit termasuk pasif Riku Mugen, SHOE Overclock, dan ATK Down.
 */
export function getEffectiveAtk(unit) {
  let multiplier = 1;
  if (unit.rikuChaosStacks > 0) {
    multiplier += unit.rikuChaosStacks * 0.2;
  }
  if (unit.id === 'sukuna' && unit.arenaFallenStacks > 0) {
    multiplier += unit.arenaFallenStacks * 0.15;
  }
  const overclockCount = unit.buffs.filter((b) => b.key === 'overclock').length;
  if (overclockCount > 0) {
    multiplier += overclockCount * 0.6;
  }
  const atkUp20Buffs = unit.buffs.filter((b) => b.key === 'atk_up_20');
  if (atkUp20Buffs.length > 0) {
    multiplier += atkUp20Buffs.reduce((sum, b) => sum + (b.pct ?? 0.2), 0);
  }
  const atkDownDebuffs = unit.debuffs.filter((d) => d.key === 'atk_down');
  if (atkDownDebuffs.length > 0) {
    const totalAtkDown = atkDownDebuffs.reduce(
      (sum, d) => sum + 0.3 * (d.potency ?? 1),
      0
    );
    multiplier = Math.max(0.35, multiplier - totalAtkDown);
  }
  const baseWithInheritance = unit.baseAtk + (unit.lastStandAtkBonus || 0);
  return Math.max(10, Math.round(baseWithInheritance * multiplier));
}

/**
 * Hitung SPD efektif unit termasuk buff kecepatan (mis. Metatron: Artelif & Overdrive Relay).
 */
export function getEffectiveSpeed(unit) {
  if (!unit) return 0;
  const buffs = unit.buffs || [];
  const pctBonus = buffs
    .filter((b) => b.key === 'speed_up_pct')
    .reduce((sum, b) => sum + (b.pct ?? 0.25), 0);
  const flatBonus = buffs
    .filter((b) => b.key === 'speed_up')
    .reduce((sum, b) => sum + (b.amount ?? 25), 0);
  return Math.max(1, Math.round(unit.speed * (1 + pctBonus) + flatBonus));
}

/**
 * Hitung biaya AP efektif kartu (Pasif Hannah: Buff pertama tiap giliran -1 AP).
 */
export function getEffectiveApCost(state, side, card) {
  if (!card) return 0;
  const sideState = state[side];
  const hasAliveHannah = getAliveUnits(sideState).some((u) => u.id === 'hannah');
  if (
    hasAliveHannah &&
    !sideState.usedFirstBuffDiscount &&
    card.category === 'BUFF'
  ) {
    return Math.max(0, card.apCost - 1);
  }
  return card.apCost;
}

function addUltimateGauge(unit, amount) {
  if (!unit.alive || hasDebuff(unit, 'terminalia')) return false;
  const before = unit.ultimateGauge;
  unit.ultimateGauge = Math.min(100, Math.max(0, unit.ultimateGauge + amount));
  return unit.ultimateGauge !== before;
}

/**
 * Hitung status Sudden Death / Astral Fatigue (aktif mulai Ronde 12).
 * - stacks = round - 11
 * - Bonus Damage serangan unit: +15% per stack
 * - Efektivitas Heal & Shield: -12% per stack (min 10% efektivitas)
 */
export function getAstralFatigueInfo(turn = 1) {
  const round = turn || 1;
  const stacks = round >= 12 ? round - 11 : 0;
  const damageMultiplier = 1 + stacks * 0.15;
  const healShieldMultiplier = Math.max(0.1, 1 - stacks * 0.12);
  return {
    active: stacks > 0,
    stacks,
    damageBonusPct: Math.round(stacks * 15),
    healShieldReductionPct: Math.round((1 - healShieldMultiplier) * 100),
    damageMultiplier,
    healShieldMultiplier,
  };
}

/**
 * Tambahkan Shield ke unit dengan batas maksimal 100% Max HP dan penyesuaian Astral Fatigue.
 */
export function addShield(
  unit,
  amount,
  timedTurns = null,
  timedLabel = '',
  state = null
) {
  if (!unit?.alive || amount <= 0 || hasDebuff(unit, 'terminalia')) return 0;
  const fatigue = getAstralFatigueInfo(state?.turn);
  const scaledAmount = Math.round(amount * fatigue.healShieldMultiplier);
  if (scaledAmount <= 0) return 0;

  const maxShield = Math.max(0, unit.maxHp || 0);
  const currentShield = Math.max(0, unit.shield || 0);
  const headroom = Math.max(0, maxShield - currentShield);
  const actualGain = Math.min(headroom, scaledAmount);
  if (actualGain <= 0) return 0;

  unit.shield = Math.min(maxShield, currentShield + actualGain);
  if (timedTurns && timedTurns > 0) {
    unit.buffs.push({
      id: `buf-${uidSuffix()}`,
      key: 'timed_shield',
      label: timedLabel || `+${actualGain} Shield (${timedTurns}R)`,
      amount: actualGain,
      turnsLeft: timedTurns,
    });
  }
  return actualGain;
}

/**
 * Berikan heal dengan memperhatikan Astral Fatigue, debuff Terminalia, & Parasite Tether.
 */
function applyHeal(state, targetUnit, rawHeal, events, sourceLabel = '') {
  if (!targetUnit.alive || rawHeal <= 0 || hasDebuff(targetUnit, 'terminalia')) return 0;
  const fatigue = getAstralFatigueInfo(state?.turn);
  const amount = Math.max(1, Math.round(rawHeal * fatigue.healShieldMultiplier));

  const tetherDebuff = targetUnit.debuffs.find((d) => d.key === 'parasite_tether');
  if (tetherDebuff) {
    const stealRatio = tetherDebuff.potency ?? 1;
    const stolenAmt = Math.round(amount * stealRatio);
    const selfAmt = Math.max(0, amount - stolenAmt);
    const oppSide = getOpponentSide(targetUnit.side);
    const oppAlive = getAliveUnits(state[oppSide]);
    let actualStolen = 0;
    if (oppAlive.length > 0 && stolenAmt > 0) {
      const lowestOpp = [...oppAlive].sort(
        (a, b) => a.hp / a.maxHp - b.hp / b.maxHp
      )[0];
      const before = lowestOpp.hp;
      lowestOpp.hp = Math.min(lowestOpp.maxHp, lowestOpp.hp + stolenAmt);
      actualStolen = lowestOpp.hp - before;
      if (actualStolen > 0) {
        events.push({
          type: 'heal',
          targetUid: lowestOpp.uid,
          amount: actualStolen,
          label: 'Parasite Tether',
        });
      }
      state.logs = appendLog(
        state.logs,
        state.turn,
        `Parasite Tether mengalihkan +${actualStolen} Heal dari ${targetUnit.name} ke ${lowestOpp.name}!`,
        'debuff'
      );
    }
    if (selfAmt > 0) {
      const beforeSelf = targetUnit.hp;
      targetUnit.hp = Math.min(targetUnit.maxHp, targetUnit.hp + selfAmt);
      const actualSelf = targetUnit.hp - beforeSelf;
      if (actualSelf > 0) {
        events.push({
          type: 'heal',
          targetUid: targetUnit.uid,
          amount: actualSelf,
          label: sourceLabel,
        });
      }
      return actualStolen + actualSelf;
    }
    return actualStolen;
  }

  const before = targetUnit.hp;
  targetUnit.hp = Math.min(targetUnit.maxHp, targetUnit.hp + amount);
  const actual = targetUnit.hp - before;
  if (actual > 0) {
    events.push({
      type: 'heal',
      targetUid: targetUnit.uid,
      amount: actual,
      label: sourceLabel,
    });
  }
  return actual;
}

/**
 * Terapkan damage ke target (memperhitungkan Armor Fracture, Infinity Barrier, Wheel of Adaptation, Arthur Redirect, Shield, dan True Damage).
 */
function applyDamage(
  state,
  targetUnit,
  rawDamage,
  {
    bypassShield = false,
    shieldPierceRatio = 0,
    ignoreDamageReduction = false,
    isSingleTarget = true,
    allowRedirect = true,
    attackerUnit = null,
    damageElement = null,
    events = [],
    label = '',
  } = {}
) {
  if (!targetUnit.alive || rawDamage <= 0 || hasDebuff(targetUnit, 'terminalia')) {
    return { hpDamage: 0, shieldAbsorbed: 0, killed: false, redirectDmg: 0, redirectUid: null };
  }

  let finalDmg = rawDamage;
  const elem = damageElement || attackerUnit?.element || null;
  const fatigue = getAstralFatigueInfo(state?.turn);
  if (fatigue.active && attackerUnit) {
    finalDmg *= fatigue.damageMultiplier;
  }

  const armorFracture = targetUnit.debuffs.find(
    (d) => d.key === 'armor_fracture'
  );
  if (!bypassShield && !ignoreDamageReduction && armorFracture) {
    finalDmg *= 1 + 0.4 * (armorFracture.potency ?? 1);
  }

  const defDownDebuffs = targetUnit.debuffs.filter((d) => d.key === 'def_down');
  if (!bypassShield && !ignoreDamageReduction && defDownDebuffs.length > 0) {
    const defPenalty = defDownDebuffs.reduce(
      (sum, d) => sum + (d.pct ?? 0.35) * (d.potency ?? 1),
      0
    );
    finalDmg *= 1 + defPenalty;
  }

  if (!ignoreDamageReduction) {
    // Pasif Gojo Satoru: mengurangi 35% single-target damage
    if (targetUnit.id === 'gojo' && isSingleTarget) {
      finalDmg *= 0.65;
    }

    // Pasif Khufra: mengurangi 15% damage saat memiliki Shield
    if (targetUnit.id === 'khufra' && targetUnit.shield > 0) {
      finalDmg *= 0.85;
    }

    // Pasif Mahoraga: Wheel of Adaptation (elemen)
    if (targetUnit.id === 'mahoraga' && elem) {
      if (targetUnit.adaptedElements.includes(elem)) {
        finalDmg *= 0.5;
      } else {
        targetUnit.adaptedElements.push(elem);
        events.push({
          type: 'buff',
          targetUid: targetUnit.uid,
          label: `Adapt ${elem}`,
        });
        state.logs = appendLog(
          state.logs,
          state.turn,
          `Wheel of Adaptation: Mahoraga beradaptasi terhadap elemen ${elem} (-50% damage berikutnya)!`,
          'chaos'
        );
      }
    }
  }

  finalDmg = Math.max(1, Math.round(finalDmg));

  let redirectDmg = 0;
  let redirectUid = null;

  // Pasif Arthur: mengalihkan 30% damage rekan sebelahnya
  if (allowRedirect && targetUnit.id !== 'arthur') {
    const teamUnits = getAliveUnits(state[targetUnit.side]);
    const arthur = teamUnits.find(
      (u) =>
        u.id === 'arthur' &&
        Math.abs(u.slot - targetUnit.slot) === 1 &&
        !hasDebuff(u, 'terminalia')
    );
    if (arthur) {
      redirectDmg = Math.max(1, Math.round(finalDmg * 0.3));
      finalDmg = Math.max(1, finalDmg - redirectDmg);
      redirectUid = arthur.uid;
      applyDamage(state, arthur, redirectDmg, {
        bypassShield,
        ignoreDamageReduction,
        isSingleTarget,
        allowRedirect: false,
        damageElement: elem,
        events,
        label: 'Valkyrie Bastion',
      });
    }
  }

  let shieldAbsorbed = 0;
  let remainingDmg = finalDmg;

  if (!bypassShield && targetUnit.shield > 0) {
    const pierceRatio = Math.min(1, Math.max(0, shieldPierceRatio || 0));
    const piercedDmg = Math.round(finalDmg * pierceRatio);
    const blockableDmg = finalDmg - piercedDmg;
    shieldAbsorbed = Math.min(targetUnit.shield, blockableDmg);
    targetUnit.shield -= shieldAbsorbed;
    if (shieldAbsorbed > 0 && targetUnit.buffs?.length > 0) {
      let remAbsorb = shieldAbsorbed;
      targetUnit.buffs = targetUnit.buffs
        .map((b) => {
          if (b.key !== 'timed_shield' || remAbsorb <= 0) return b;
          const used = Math.min(b.amount || 0, remAbsorb);
          remAbsorb -= used;
          return { ...b, amount: (b.amount || 0) - used };
        })
        .filter((b) => b.key !== 'timed_shield' || b.amount > 0);
    }
    remainingDmg = piercedDmg + (blockableDmg - shieldAbsorbed);
  }

  const hpBefore = targetUnit.hp;
  targetUnit.hp = Math.max(0, targetUnit.hp - remainingDmg);
  const hpDamage = hpBefore - targetUnit.hp;
  let killed = targetUnit.hp <= 0;

  // Pasif Alami Class Executor (Execution Instinct):
  // Saat memberi damage ke target HP <35%, ada 25% peluang langsung Instant KO (EXECUTE!)
  let executedByInstinct = false;
  if (
    !killed &&
    attackerUnit?.roleClass === 'executor' &&
    targetUnit.hp > 0 &&
    targetUnit.maxHp > 0 &&
    targetUnit.hp / targetUnit.maxHp < 0.35 &&
    !hasDebuff(targetUnit, 'terminalia') &&
    Math.random() < 0.25
  ) {
    targetUnit.hp = 0;
    killed = true;
    executedByInstinct = true;
  }

  if (killed) {
    targetUnit.alive = false;
    targetUnit.shield = 0;
    targetUnit.buffs = [];
    targetUnit.debuffs = [];
    // Catat unit gugur untuk pasif Ryomen Sukuna (+15% ATK per unit gugur)
    [...state.player.units, ...state.ai.units].forEach((u) => {
      u.arenaFallenStacks = (u.arenaFallenStacks || 0) + 1;
    });
  } else if (hpDamage > 0 || shieldAbsorbed > 0) {
    addUltimateGauge(targetUnit, 15);
  }

  events.push({
    type: 'damage',
    targetUid: targetUnit.uid,
    attackerUid: attackerUnit?.uid ?? null,
    damage: hpDamage,
    shieldAbsorbed,
    totalHit: hpDamage + shieldAbsorbed,
    killed,
    executedByInstinct,
    redirectDmg,
    redirectUid,
    label,
  });

  if (executedByInstinct) {
    events.push({
      type: 'execute',
      targetUid: targetUnit.uid,
      attackerUid: attackerUnit.uid,
      attackerName: attackerUnit.name,
      targetName: targetUnit.name,
      label: 'EXECUTE!',
    });
    state.logs = appendLog(
      state.logs,
      state.turn,
      `[EXECUTOR] Execution Instinct! ${attackerUnit.name} langsung meng-EXECUTE ${targetUnit.name} (<35% HP)!`,
      'ultimate'
    );
  }

  // Pasif Mahoraga (Last Stand Inheritance — pemicu sekali seumur duel saat seluruh rekan gugur)
  if (killed) {
    const sideUnits = state[targetUnit.side]?.units || [];
    const mahoraga = sideUnits.find(
      (u) => u.id === 'mahoraga' && u.alive && !u.lastStandActive
    );
    if (mahoraga) {
      const teammates = sideUnits.filter((u) => u.uid !== mahoraga.uid);
      if (teammates.length > 0 && teammates.every((u) => !u.alive || u.hp <= 0)) {
        const deadBaseAtkSum = teammates.reduce(
          (sum, u) => sum + (u.baseAtk || 0),
          0
        );
        const atkBonus = Math.round(deadBaseAtkSum * 0.35);
        mahoraga.lastStandActive = true;
        mahoraga.lastStandAtkBonus = atkBonus;
        events.push({
          type: 'buff',
          targetUid: mahoraga.uid,
          label: `Last Stand +${atkBonus} ATK`,
        });
        state.logs = appendLog(
          state.logs,
          state.turn,
          `Last Stand Inheritance: Seluruh rekan gugur! Mahoraga mewarisi +${atkBonus} ATK permanen (35% total ATK dasar tim)!`,
          'chaos'
        );
      }
    }
  }

  // Pasif Reina: menarik 1 kartu tambahan saat berhasil mengalahkan lawan
  if (killed && attackerUnit && attackerUnit.id === 'reina' && attackerUnit.alive) {
    const atkSide = state[attackerUnit.side];
    if (atkSide.hand.length < MAX_HAND_SIZE) {
      const res = drawFromSharedDeck(state.deck, state.discardPile, 1);
      state.deck = res.deck;
      state.discardPile = res.discardPile;
      atkSide.hand.push(...res.drawn);
      state.logs = appendLog(
        state.logs,
        state.turn,
        `Pasif Reina aktif! Menarik 1 kartu tambahan setelah menumbangkan ${targetUnit.name}.`,
        'buff'
      );
    }
  }

  return { hpDamage, shieldAbsorbed, killed, redirectDmg, redirectUid };
}

/**
 * Terapkan debuff dengan cek Gojo Infinity, Mahoraga Adaptive Immunity Resonance,
 * Kebal Debuff tim, Mirror Ward, Rihan (50% pantul), & Mahoraga Adaptation.
 */
function inflictDebuff(state, casterSide, targetUnit, debuffObj, events, sourceElement = null) {
  if (!targetUnit.alive || hasDebuff(targetUnit, 'terminalia')) {
    return { applied: false, reflectedTo: null };
  }

  // Cek Pasif Gojo Satoru: peluang kebal Debuff dinamis per ronde (R1: 30%, R2: 35%, R3+: 45%)
  if (targetUnit.id === 'gojo') {
    const turn = state.turn || 1;
    const blockChance = turn === 1 ? 0.3 : turn === 2 ? 0.35 : 0.45;
    if (Math.random() < blockChance) {
      events.push({
        type: 'buff',
        targetUid: targetUnit.uid,
        label: 'Infinity Block!',
      });
      state.logs = appendLog(
        state.logs,
        state.turn,
        `Infinity Barrier (${Math.round(blockChance * 100)}% R${turn}): Gojo Satoru menangkis Debuff (${debuffObj.label})!`,
        'buff'
      );
      return { applied: false, reflectedTo: null, blockedByInfinity: true };
    }
  }

  // Cek Pasif Mahoraga (Adaptive Immunity Resonance): jika sudah imun terhadap debuff/elemen ini,
  // pertahankan imunitas & bagikan Kebal Debuff (1 ronde) ke seluruh anggota tim hidup
  if (targetUnit.id === 'mahoraga') {
    const alreadyAdaptedDebuff = targetUnit.adaptedDebuffs.includes(debuffObj.key);
    const alreadyAdaptedElem = Boolean(
      sourceElement && targetUnit.adaptedElements.includes(sourceElement)
    );
    if (alreadyAdaptedDebuff || alreadyAdaptedElem) {
      events.push({
        type: 'buff',
        targetUid: targetUnit.uid,
        label: 'Adapted Immune!',
      });

      const livingTeam = getAliveUnits(state[targetUnit.side]).filter(
        (u) => !hasDebuff(u, 'terminalia')
      );
      livingTeam.forEach((ally) => {
        const existingImm = ally.buffs.find((b) => b.key === 'debuff_immunity');
        if (existingImm) {
          existingImm.turnsLeft = Math.max(existingImm.turnsLeft, 1);
        } else {
          ally.buffs.push({
            id: `buf-${uidSuffix()}`,
            key: 'debuff_immunity',
            label: 'Kebal Debuff (1R)',
            turnsLeft: 1,
          });
        }
        if (ally.uid !== targetUnit.uid) {
          events.push({
            type: 'buff',
            targetUid: ally.uid,
            label: 'Kebal Debuff 1R',
          });
        }
      });

      state.logs = appendLog(
        state.logs,
        state.turn,
        `Adaptive Immunity Resonance: Mahoraga kebal terhadap ${debuffObj.label} & membagikan Kebal Debuff (1 ronde) kepada ${livingTeam.length} anggota tim!`,
        'chaos'
      );
      return { applied: false, reflectedTo: null, adaptedImmune: true };
    }
  }

  // Cek status Kebal Debuff tim (hasil Adaptive Immunity Resonance Mahoraga)
  if (hasBuff(targetUnit, 'debuff_immunity')) {
    events.push({
      type: 'buff',
      targetUid: targetUnit.uid,
      label: 'Debuff Immune!',
    });
    state.logs = appendLog(
      state.logs,
      state.turn,
      `Kebal Debuff: ${targetUnit.name} kebal terhadap ${debuffObj.label}!`,
      'buff'
    );
    return { applied: false, reflectedTo: null, debuffImmune: true };
  }

  // Cek Mirror Ward terlebih dahulu
  const wardIdx = targetUnit.buffs.findIndex((b) => b.key === 'mirror_ward');
  if (wardIdx !== -1) {
    targetUnit.buffs.splice(wardIdx, 1);
    const casterAlive = getAliveUnits(state[casterSide]);
    if (casterAlive.length > 0) {
      const reflectedTarget =
        casterAlive[Math.floor(Math.random() * casterAlive.length)];
      reflectedTarget.debuffs.push({ ...debuffObj, id: `deb-${uidSuffix()}` });
      events.push({
        type: 'reflect',
        fromUid: targetUnit.uid,
        toUid: reflectedTarget.uid,
        label: 'Mirror Ward!',
      });
      state.logs = appendLog(
        state.logs,
        state.turn,
        `Mirror Ward pada ${targetUnit.name} memantulkan ${debuffObj.label} ke ${reflectedTarget.name}!`,
        'buff'
      );
      return { applied: false, reflectedTo: reflectedTarget.name };
    }
    return { applied: false, reflectedTo: null };
  }

  // Cek Pasif Rihan: 50% peluang memantulkan debuff
  if (targetUnit.id === 'rihan' && Math.random() < 0.5) {
    const casterAlive = getAliveUnits(state[casterSide]);
    if (casterAlive.length > 0) {
      const reflectedTarget =
        casterAlive[Math.floor(Math.random() * casterAlive.length)];
      reflectedTarget.debuffs.push({ ...debuffObj, id: `deb-${uidSuffix()}` });
      events.push({
        type: 'reflect',
        fromUid: targetUnit.uid,
        toUid: reflectedTarget.uid,
        label: 'Keeper of Seals!',
      });
      state.logs = appendLog(
        state.logs,
        state.turn,
        `Pasif Rihan memantulkan ${debuffObj.label} kembali ke ${reflectedTarget.name}!`,
        'buff'
      );
      return { applied: false, reflectedTo: reflectedTarget.name };
    }
  }

  // Cek Pasif Mahoraga penerapan pertama: kurangi efek 50% & catat
  let appliedPotency = 1;
  let appliedLabel = debuffObj.label;
  if (targetUnit.id === 'mahoraga') {
    if (!targetUnit.adaptedDebuffs.includes(debuffObj.key)) {
      targetUnit.adaptedDebuffs.push(debuffObj.key);
    }
    appliedPotency = 0.5;
    appliedLabel = `${debuffObj.label} (-50%)`;
    state.logs = appendLog(
      state.logs,
      state.turn,
      `Wheel of Adaptation: Efek ${debuffObj.label} pada Mahoraga dikurangi 50% & dicatat (kebal pada penerapan berikutnya).`,
      'chaos'
    );
  }

  targetUnit.debuffs.push({
    ...debuffObj,
    label: appliedLabel,
    potency: appliedPotency,
    id: `deb-${uidSuffix()}`,
  });
  events.push({
    type: 'debuff',
    targetUid: targetUnit.uid,
    label: appliedLabel,
  });
  return { applied: true, reflectedTo: null, potency: appliedPotency };
}

/**
 * Trigger Pasif Laura saat kartu Buff dimainkan oleh timnya.
 */
function triggerLauraBuffPassive(state, side, events) {
  const sideState = state[side];
  const laura = getAliveUnits(sideState).find((u) => u.id === 'laura');
  if (!laura) return;

  const aliveAllies = getAliveUnits(sideState).filter((u) => !hasDebuff(u, 'terminalia'));
  if (aliveAllies.length === 0) return;

  const lowest = [...aliveAllies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  const healAmt = Math.round(laura.maxHp * 0.12);
  const actual = applyHeal(state, lowest, healAmt, events, 'Sanctuary Heal');
  if (actual > 0) {
    state.logs = appendLog(
      state.logs,
      state.turn,
      `Pasif Laura memulihkan +${actual} HP ke ${lowest.name}.`,
      'buff'
    );
  }
}

/**
 * Trigger Pasif Karin (Astral Resonance): tiap kartu aksi dimainkan saat Karin hidup,
 * memberi +1 Astral Energy (+20% ULT) ke 1 rekan acak yang energinya belum penuh.
 */
function triggerKarinActionPassive(state, side, events) {
  const sideState = state[side];
  const karin = getAliveUnits(sideState).find(
    (u) => u.id === 'karin' && !hasDebuff(u, 'terminalia')
  );
  if (!karin) return;

  const candidates = getAliveUnits(sideState).filter(
    (u) => u.ultimateGauge < 100 && !hasDebuff(u, 'terminalia')
  );
  if (candidates.length === 0) return;

  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  addUltimateGauge(chosen, 20);
  events.push({
    type: 'buff',
    targetUid: chosen.uid,
    label: '+1 Energy (+20% ULT)',
  });
  state.logs = appendLog(
    state.logs,
    state.turn,
    `Pasif Karin (Astral Resonance): +1 Astral Energy (+20% ULT) untuk ${chosen.name}!`,
    'buff'
  );
}

/**
 * Trigger Pasif Riku Mugen saat kartu Chaos dimainkan di arena.
 */
function triggerRikuChaosPassive(state, events) {
  const allUnits = [...state.player.units, ...state.ai.units];
  for (const unit of allUnits) {
    if (unit.alive && unit.id === 'riku-mugen') {
      unit.rikuChaosStacks += 1;
      events.push({
        type: 'buff',
        targetUid: unit.uid,
        label: '+20% ATK (Chaos)',
      });
      state.logs = appendLog(
        state.logs,
        state.turn,
        `Pasif Riku Mugen (${unit.side === 'player' ? 'Timmu' : 'Lawan'}): +20% ATK permanen! (Total x${unit.rikuChaosStacks})`,
        'chaos'
      );
    }
  }
}

/**
 * Trigger Pasif Ryomen Sukuna (Malevolent Ego): tebasan otomatis ke 1 target acak saat kartu Chaos dimainkan.
 */
function triggerSukunaChaosPassive(state, events) {
  const allUnits = [...state.player.units, ...state.ai.units];
  for (const sukuna of allUnits) {
    if (!sukuna.alive || sukuna.id !== 'sukuna') continue;
    const oppAlive = getAliveUnits(state[getOpponentSide(sukuna.side)]).filter(
      (u) => !hasDebuff(u, 'terminalia')
    );
    if (oppAlive.length === 0) continue;

    const isSoloAi = state.mode !== 'pvp' && sukuna.side === 'ai';
    const victim = isSoloAi
      ? pickAiTargetWithAggro(oppAlive, state)
      : oppAlive[Math.floor(Math.random() * oppAlive.length)];
    if (!victim) continue;
    if (isSoloAi) recordAiTargetHit(state, victim);

    const slashDmg = Math.round(getEffectiveAtk(sukuna) * 0.85);
    const res = applyDamage(state, victim, slashDmg, {
      attackerUnit: sukuna,
      isSingleTarget: true,
      events,
      label: 'Malevolent Ego',
    });
    state.logs = appendLog(
      state.logs,
      state.turn,
      `Malevolent Ego: Ryomen Sukuna (${sukuna.side === 'player' ? 'Timmu' : 'Lawan'}) menebas ${victim.name} (-${res.hpDamage} HP${res.shieldAbsorbed > 0 ? `, ${res.shieldAbsorbed} Shield` : ''})!`,
      'chaos'
    );
  }
}

export function checkMatchOutcome(state) {
  const playerAlive = getAliveUnits(state.player).length;
  const aiAlive = getAliveUnits(state.ai).length;
  if (playerAlive === 0 && aiAlive === 0) {
    return { finished: true, winner: 'draw' };
  }
  if (aiAlive === 0) {
    return { finished: true, winner: 'player' };
  }
  if (playerAlive === 0) {
    return { finished: true, winner: 'ai' };
  }
  return { finished: false, winner: null };
}

/**
 * Mainkan 1 kartu Action/Chaos dari tangan side ('player' | 'ai').
 * targets = { targetUid?, allyUid?, enemyUid? }
 */
export function playCard(state, side, cardInstanceId, targets = {}) {
  const next = cloneState(state);
  const sideState = next[side];
  const oppSide = getOpponentSide(side);
  const oppState = next[oppSide];

  const cardIdx = sideState.hand.findIndex((c) => c.instanceId === cardInstanceId);
  if (cardIdx === -1) {
    return { ok: false, error: 'Kartu tidak ditemukan di tangan.', state };
  }

  const card = sideState.hand[cardIdx];
  const apCost = getEffectiveApCost(next, side, card);

  if (sideState.ap < apCost) {
    return { ok: false, error: 'AP tidak cukup.', state };
  }

  const events = [];
  const sideLabel = side === 'player' ? 'Pemain' : 'Enemy';

  // Konsumsi AP & pindahkan kartu Action ke discard (Chaos Card tidak masuk ulang ke pool Action)
  sideState.ap -= apCost;
  if (card.category === 'BUFF' && !sideState.usedFirstBuffDiscount) {
    const hasHannah = getAliveUnits(sideState).some((u) => u.id === 'hannah');
    if (hasHannah) sideState.usedFirstBuffDiscount = true;
  }
  sideState.hand.splice(cardIdx, 1);
  if (card.category !== 'CHAOS') {
    next.discardPile.push(card);
  }

  // Resolusi per kategori & effectKey
  if (card.category === 'BUFF') {
    const requested = targets.targetUid
      ? sideState.units.find((u) => u.uid === targets.targetUid && u.alive)
      : null;

    if (requested && requested.id === 'gojo') {
      return {
        ok: false,
        error: 'Gojo Satoru tidak bisa ditarget oleh kartu Buff sekutu (Infinity Barrier)!',
        state,
      };
    }

    if (requested && hasDebuff(requested, 'terminalia')) {
      return {
        ok: false,
        error: `${requested.name} terkena status Terminalia dan tidak dapat menerima kartu jenis apapun!`,
        state,
      };
    }

    const target =
      requested ||
      getAliveUnits(sideState).find(
        (u) => u.id !== 'gojo' && !hasDebuff(u, 'terminalia')
      ) ||
      null;
    if (!target) {
      return {
        ok: false,
        error: 'Tidak ada sekutu valid yang dapat menerima Buff.',
        state,
      };
    }

    addUltimateGauge(target, 15);

    switch (card.effectKey) {
      case 'overclock_atk_60_recoil_10':
        target.buffs.push({
          id: `buf-${uidSuffix()}`,
          key: 'overclock',
          label: '+60% ATK',
          turnsLeft: 1,
        });
        events.push({ type: 'buff', targetUid: target.uid, label: '+60% ATK!' });
        next.logs = appendLog(
          next.logs,
          next.turn,
          `${sideLabel} memakai SHOE Overclock pada ${target.name} (+60% ATK, recoil 10% HP).`,
          'buff'
        );
        break;

      case 'shield_25_max_hp': {
        const shieldGain = addShield(
          target,
          Math.round(target.maxHp * 0.25),
          null,
          '',
          next
        );
        events.push({
          type: 'shield',
          targetUid: target.uid,
          amount: shieldGain,
          label: `+${shieldGain} Shield`,
        });
        next.logs = appendLog(
          next.logs,
          next.turn,
          `${sideLabel} memasang Aegis Seal pada ${target.name} (+${shieldGain} Shield).`,
          'buff'
        );
        break;
      }

      case 'cleanse_and_heal_20': {
        target.debuffs = [];
        const healAmt = Math.round(target.maxHp * 0.2);
        const healed = applyHeal(next, target, healAmt, events, 'Purifying Flame');
        next.logs = appendLog(
          next.logs,
          next.turn,
          `${sideLabel} memakai Purifying Flame pada ${target.name} (Cleanse +${healed} HP).`,
          'buff'
        );
        break;
      }

      case 'double_strike_clash':
        target.buffs.push({
          id: `buf-${uidSuffix()}`,
          key: 'double_strike',
          label: '2x Clash',
          turnsLeft: 1,
        });
        events.push({ type: 'buff', targetUid: target.uid, label: '2x Strike!' });
        next.logs = appendLog(
          next.logs,
          next.turn,
          `${sideLabel} mengaktifkan Astral Acceleration pada ${target.name} (2x serang di Clash)!`,
          'buff'
        );
        break;

      case 'reflect_next_debuff':
        target.buffs.push({
          id: `buf-${uidSuffix()}`,
          key: 'mirror_ward',
          label: 'Mirror Ward',
          turnsLeft: 2,
        });
        events.push({ type: 'buff', targetUid: target.uid, label: 'Mirror Ward' });
        next.logs = appendLog(
          next.logs,
          next.turn,
          `${sideLabel} memasang Mirror Ward pada ${target.name}.`,
          'buff'
        );
        break;

      case 'add_ultimate_50':
        addUltimateGauge(target, 50);
        events.push({ type: 'buff', targetUid: target.uid, label: '+50% ULT' });
        next.logs = appendLog(
          next.logs,
          next.turn,
          `${sideLabel} mengisi +50% Ultimate Gauge ${target.name} (Emergency Energy).`,
          'buff'
        );
        break;

      default:
        break;
    }

    triggerLauraBuffPassive(next, side, events);
    triggerKarinActionPassive(next, side, events);
  } else if (card.category === 'DEBUFF') {
    const requested = targets.targetUid
      ? oppState.units.find((u) => u.uid === targets.targetUid && u.alive)
      : null;
    if (requested && hasDebuff(requested, 'terminalia')) {
      return {
        ok: false,
        error: `${requested.name} terkena status Terminalia dan tidak dapat menerima kartu jenis apapun!`,
        state,
      };
    }
    const target =
      requested ||
      (next.mode !== 'pvp' && side === 'ai'
        ? pickAiTargetWithAggro(
            getAliveUnits(oppState).filter((u) => !hasDebuff(u, 'terminalia')),
            next
          )
        : getAliveUnits(oppState).find((u) => !hasDebuff(u, 'terminalia'))) ||
      null;
    if (!target) {
      return { ok: false, error: 'Tidak ada target lawan valid.', state };
    }
    if (next.mode !== 'pvp' && side === 'ai') {
      recordAiTargetHit(next, target);
    }

    switch (card.effectKey) {
      case 'skip_clash_attack': {
        const res = inflictDebuff(
          next,
          side,
          target,
          { key: 'mugen_binding', label: 'Bound (No Atk)', turnsLeft: 1 },
          events
        );
        if (res.applied) {
          next.logs = appendLog(
            next.logs,
            next.turn,
            `${sideLabel} mengikat ${target.name} dengan Mugen Binding!`,
            'debuff'
          );
        }
        break;
      }

      case 'vulnerable_plus_40': {
        const res = inflictDebuff(
          next,
          side,
          target,
          { key: 'armor_fracture', label: '+40% Dmg Taken', turnsLeft: 2 },
          events
        );
        if (res.applied) {
          next.logs = appendLog(
            next.logs,
            next.turn,
            `${sideLabel} meretakkan pertahanan ${target.name} (Armor Fracture +40% Dmg).`,
            'debuff'
          );
        }
        break;
      }

      case 'poison_15_max_hp_2_turns': {
        const res = inflictDebuff(
          next,
          side,
          target,
          { key: 'spirit_sickness', label: 'Poison 15% (2T)', turnsLeft: 2 },
          events
        );
        if (res.applied) {
          next.logs = appendLog(
            next.logs,
            next.turn,
            `${sideLabel} menanam Spirit Sickness pada ${target.name} (2 ronde).`,
            'debuff'
          );
        }
        break;
      }

      case 'steal_incoming_heal': {
        const res = inflictDebuff(
          next,
          side,
          target,
          { key: 'parasite_tether', label: 'Heal Steal', turnsLeft: 2 },
          events
        );
        if (res.applied) {
          next.logs = appendLog(
            next.logs,
            next.turn,
            `${sideLabel} mengaitkan Parasite Tether ke ${target.name}.`,
            'debuff'
          );
        }
        break;
      }

      case 'strip_buffs_shield_ult_30': {
        const res = inflictDebuff(
          next,
          side,
          target,
          { key: 'nullified_pulse', label: 'Nullified', turnsLeft: 1 },
          events
        );
        if (res.applied) {
          const mult = res.potency ?? 1;
          target.debuffs = target.debuffs.filter((d) => d.key !== 'nullified_pulse');
          if (mult >= 1) {
            target.buffs = [];
            target.shield = 0;
          } else {
            const removeCount = Math.ceil(target.buffs.length * mult);
            target.buffs = target.buffs.slice(removeCount);
            target.shield = Math.round(target.shield * (1 - mult));
          }
          const ultDrain = Math.round(30 * mult);
          target.ultimateGauge = Math.max(0, target.ultimateGauge - ultDrain);
          events.push({
            type: 'debuff',
            targetUid: target.uid,
            label: mult >= 1 ? 'Strip + -30% ULT' : `-${ultDrain}% ULT (-50%)`,
          });
          next.logs = appendLog(
            next.logs,
            next.turn,
            `${sideLabel} mengaktifkan Contract Nullifier pada ${target.name} (${mult >= 1 ? 'hapus Buff/Shield & ' : 'kurangi 50% Buff/Shield & '}-${ultDrain}% Ult)!`,
            'debuff'
          );
        }
        break;
      }

      case 'force_ally_focus_target': {
        // Bersihkan taunt lama di tim lawan agar hanya 1 fokus utama
        oppState.units.forEach((u) => {
          u.debuffs = u.debuffs.filter((d) => d.key !== 'taunt_beacon');
        });
        const res = inflictDebuff(
          next,
          side,
          target,
          { key: 'taunt_beacon', label: 'Taunt Focus', turnsLeft: 1 },
          events
        );
        if (res.applied) {
          next.logs = appendLog(
            next.logs,
            next.turn,
            `${sideLabel} menandai ${target.name} dengan Taunt Beacon!`,
            'debuff'
          );
        }
        break;
      }

      default:
        break;
    }

    triggerKarinActionPassive(next, side, events);
  } else if (card.category === 'EFFECT') {
    switch (card.effectKey) {
      case 'astral_overclock': {
        sideState.ap += 2;
        sideState.maxAp = Math.max(sideState.maxAp, sideState.ap);

        let drawnCount = 0;
        if (sideState.hand.length < MAX_HAND_SIZE) {
          const drawRes = drawFromSharedDeck(next.deck, next.discardPile, 1);
          next.deck = drawRes.deck;
          next.discardPile = drawRes.discardPile;
          sideState.hand.push(...drawRes.drawn);
          drawnCount = drawRes.drawn.length;
        }

        const anchorUnit = getAliveUnits(sideState)[0];
        if (anchorUnit) {
          events.push({
            type: 'buff',
            targetUid: anchorUnit.uid,
            label: drawnCount > 0 ? '+2 AP · +1 Card' : '+2 AP',
          });
        }

        next.logs = appendLog(
          next.logs,
          next.turn,
          `${sideLabel} mengaktifkan Astral Overclock (+2 Astral Energy${drawnCount > 0 ? ' & +1 kartu' : ', tangan penuh'})!`,
          'buff'
        );
        break;
      }

      case 'ouroboros_ward': {
        const aliveAllies = getAliveUnits(sideState).filter(
          (u) => !hasDebuff(u, 'terminalia')
        );
        if (aliveAllies.length === 0) {
          return {
            ok: false,
            error: 'Tidak ada sekutu valid untuk menerima Ouroboros Ward.',
            state,
          };
        }

        for (const ally of aliveAllies) {
          const shieldAmt = Math.max(180, Math.round(ally.maxHp * 0.18));
          const gained = addShield(ally, shieldAmt, null, '', next);
          if (gained > 0) {
            events.push({
              type: 'shield',
              targetUid: ally.uid,
              amount: gained,
              label: `+${gained} Shield`,
            });
          }
        }

        const debuffedAllies = [...aliveAllies]
          .filter((u) => u.debuffs.length > 0)
          .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
        const cleanseTarget = debuffedAllies[0] || null;
        let cleansedLabel = '';
        if (cleanseTarget && cleanseTarget.debuffs.length > 0) {
          const removed = cleanseTarget.debuffs.shift();
          cleansedLabel = removed?.label || '1 Debuff';
          events.push({
            type: 'buff',
            targetUid: cleanseTarget.uid,
            label: 'Cleanse',
          });
        }

        next.logs = appendLog(
          next.logs,
          next.turn,
          `${sideLabel} menggelar Ouroboros Ward (+Shield seluruh tim${cleanseTarget ? ` & hapus ${cleansedLabel} dari ${cleanseTarget.name}` : ''}).`,
          'buff'
        );
        break;
      }

      case 'sunder_protocol': {
        const requested = targets.targetUid
          ? oppState.units.find((u) => u.uid === targets.targetUid && u.alive)
          : null;
        if (requested && hasDebuff(requested, 'terminalia')) {
          return {
            ok: false,
            error: `${requested.name} terkena status Terminalia dan tidak dapat ditarget kartu!`,
            state,
          };
        }
        const target =
          requested ||
          (next.mode !== 'pvp' && side === 'ai'
            ? pickAiTargetWithAggro(
                getAliveUnits(oppState).filter((u) => !hasDebuff(u, 'terminalia')),
                next,
                { preferShield: true }
              )
            : getAliveUnits(oppState).find((u) => !hasDebuff(u, 'terminalia'))) ||
          null;
        if (!target) {
          return { ok: false, error: 'Tidak ada target lawan valid.', state };
        }
        if (next.mode !== 'pvp' && side === 'ai') {
          recordAiTargetHit(next, target);
        }

        let shieldStripped = 0;
        if (target.shield > 0) {
          shieldStripped = Math.floor(target.shield * 0.5);
          target.shield = Math.max(0, target.shield - shieldStripped);
          if (target.buffs?.length > 0) {
            target.buffs = target.buffs.map((b) =>
              b.key === 'timed_shield'
                ? { ...b, amount: Math.max(0, Math.round((b.amount || 0) * 0.5)) }
                : b
            );
          }
        }

        const dmgRes = applyDamage(next, target, 320, {
          bypassShield: true,
          isSingleTarget: true,
          events,
          label: 'Sunder Protocol',
        });

        let defApplied = false;
        if (target.alive) {
          const debRes = inflictDebuff(
            next,
            side,
            target,
            { key: 'def_down', label: '-35% DEF (2T)', pct: 0.35, turnsLeft: 2 },
            events
          );
          defApplied = debRes.applied;
        }

        next.logs = appendLog(
          next.logs,
          next.turn,
          `${sideLabel} mengeksekusi Sunder Protocol pada ${target.name} (${shieldStripped > 0 ? `-${shieldStripped} Shield, ` : ''}${dmgRes.hpDamage} dmg langsung${defApplied ? ', -35% DEF 2 giliran' : ''})!`,
          'debuff'
        );
        break;
      }

      case 'soul_resonance': {
        const aliveAllies = getAliveUnits(sideState).filter(
          (u) => !hasDebuff(u, 'terminalia')
        );
        if (aliveAllies.length === 0) {
          return {
            ok: false,
            error: 'Tidak ada sekutu valid untuk menerima Soul Resonance.',
            state,
          };
        }

        let totalHealed = 0;
        for (const ally of aliveAllies) {
          const healAmt = Math.round(ally.maxHp * 0.18);
          totalHealed += applyHeal(next, ally, healAmt, events, 'Soul Resonance');
        }

        const ultPool = [...aliveAllies].filter((u) => u.ultimateGauge < 100);
        const highestEnergyAlly =
          (ultPool.length > 0 ? ultPool : [...aliveAllies]).sort(
            (a, b) => b.ultimateGauge - a.ultimateGauge || b.hp - a.hp
          )[0] || null;

        let energyBoostedName = null;
        if (highestEnergyAlly && addUltimateGauge(highestEnergyAlly, 25)) {
          energyBoostedName = highestEnergyAlly.name;
          events.push({
            type: 'buff',
            targetUid: highestEnergyAlly.uid,
            label: '+25% ULT',
          });
        }

        next.logs = appendLog(
          next.logs,
          next.turn,
          `${sideLabel} memicu Soul Resonance (Total +${totalHealed} HP tim${energyBoostedName ? ` & +25% ULT untuk ${energyBoostedName}` : ''})!`,
          'buff'
        );
        break;
      }

      default:
        break;
    }

    triggerKarinActionPassive(next, side, events);
  } else if (card.category === 'CHAOS') {
    let chaosHeadline = card.name;
    let chaosDetail = '';
    const NEGATIVE_CHAOS_EFFECTS = new Set([
      'swap_hp_percent',
      'random_unit_45_true_dmg',
      'steal_2_ap_reroll_hand',
      'swap_hands',
      'shuffle_positions_and_hp_pool',
    ]);
    const hanDefender = getAliveUnits(oppState).find(
      (u) => u.id === 'han' && !hasDebuff(u, 'terminalia')
    );
    const hanReversed = Boolean(
      hanDefender &&
        NEGATIVE_CHAOS_EFFECTS.has(card.effectKey) &&
        Math.random() < 0.5
    );
    let hanReflectTargetUid = null;

    switch (card.effectKey) {
      case 'swap_hp_percent': {
        const aliveAllies = getAliveUnits(sideState).filter(
          (u) => !hasDebuff(u, 'terminalia')
        );
        const aliveEnemies = getAliveUnits(oppState).filter(
          (u) => !hasDebuff(u, 'terminalia')
        );
        const ally = hanReversed
          ? [...aliveAllies].sort((a, b) => b.hp / b.maxHp - a.hp / a.maxHp)[0]
          : aliveAllies.find((u) => u.uid === targets.allyUid) ||
            [...aliveAllies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        const enemy = hanReversed
          ? [...aliveEnemies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]
          : aliveEnemies.find((u) => u.uid === targets.enemyUid) ||
            [...aliveEnemies].sort((a, b) => b.hp / b.maxHp - a.hp / a.maxHp)[0];

        if (ally && enemy) {
          const allyPct = ally.hp / ally.maxHp;
          const enemyPct = enemy.hp / enemy.maxHp;
          ally.hp = Math.max(1, Math.min(ally.maxHp, Math.round(enemyPct * ally.maxHp)));
          enemy.hp = Math.max(1, Math.min(enemy.maxHp, Math.round(allyPct * enemy.maxHp)));
          events.push({ type: 'chaos', targetUid: ally.uid, label: 'HP Swapped!' });
          events.push({ type: 'chaos', targetUid: enemy.uid, label: 'HP Swapped!' });
          hanReflectTargetUid = ally.uid;
          chaosDetail = hanReversed
            ? `Han membalikkan Soul Swap! ${enemy.name} (${Math.round(enemyPct * 100)}%) ⇄ ${ally.name} (${Math.round(allyPct * 100)}%) berbalik menguntungkan tim Han!`
            : `${ally.name} (${Math.round(allyPct * 100)}%) ⇄ ${enemy.name} (${Math.round(enemyPct * 100)}%) bertukar persentase HP!`;
        }
        break;
      }

      case 'random_unit_45_true_dmg': {
        const pool = (
          hanReversed
            ? getAliveUnits(sideState)
            : [...getAliveUnits(next.player), ...getAliveUnits(next.ai)]
        ).filter((u) => !hasDebuff(u, 'terminalia'));
        if (pool.length > 0) {
          const victim = pool[Math.floor(Math.random() * pool.length)];
          const trueDmg = Math.round(victim.maxHp * 0.45);
          applyDamage(next, victim, trueDmg, {
            bypassShield: true,
            ignoreDamageReduction: true,
            isSingleTarget: false,
            allowRedirect: false,
            events,
            label: 'Purgatory 45% True Dmg',
          });
          hanReflectTargetUid = victim.uid;
          chaosDetail = hanReversed
            ? `Han membalikkan Purgatory Roulette! Kutukan 45% True Damage (${trueDmg}) menghantam ${victim.name} di kubu ${sideLabel}!`
            : `Kutukan Roulette menghantam ${victim.name} (${victim.side === 'player' ? 'Timmu' : 'Lawan'}) sebesar ${trueDmg} True Damage!`;
        }
        break;
      }

      case 'swap_hands': {
        if (hanReversed) {
          if (sideState.hand.length > 0 && oppState.hand.length < MAX_HAND_SIZE) {
            const stolenIdx = Math.floor(Math.random() * sideState.hand.length);
            const [stolenCard] = sideState.hand.splice(stolenIdx, 1);
            oppState.hand.push(stolenCard);
            chaosDetail = `Han membalikkan Uno Reverse! Penukaran digagalkan & tim Han merebut 1 kartu ("${stolenCard.name}") dari tangan ${sideLabel}!`;
          } else {
            const drawRes = drawFromSharedDeck(next.deck, next.discardPile, 1);
            next.deck = drawRes.deck;
            next.discardPile = drawRes.discardPile;
            if (oppState.hand.length < MAX_HAND_SIZE) {
              oppState.hand.push(...drawRes.drawn);
            }
            chaosDetail = `Han membalikkan Uno Reverse! Tangan tim Han terlindungi & menarik 1 kartu tambahan!`;
          }
          hanReflectTargetUid = getAliveUnits(sideState)[0]?.uid ?? null;
        } else {
          const tempHand = [...sideState.hand];
          sideState.hand = [...oppState.hand];
          oppState.hand = tempHand;
          chaosDetail = `${sideLabel} menukar seluruh kartu tangan dengan lawan sekarang juga!`;
        }
        break;
      }

      case 'steal_2_ap_reroll_hand': {
        if (hanReversed) {
          oppState.bonusApNextTurn += 2;
          sideState.apPenaltyNextTurn += 2;
          hanReflectTargetUid = getAliveUnits(sideState)[0]?.uid ?? null;
        } else {
          sideState.bonusApNextTurn += 2;
          oppState.apPenaltyNextTurn += 2;
        }
        const rerollCount = sideState.hand.length;
        next.discardPile.push(...sideState.hand);
        sideState.hand = [];
        if (rerollCount > 0) {
          const res = drawFromSharedDeck(next.deck, next.discardPile, rerollCount);
          next.deck = res.deck;
          next.discardPile = res.discardPile;
          sideState.hand = res.drawn;
        }
        chaosDetail = hanReversed
          ? `Han membalikkan Tax Fraud! Tim ${sideLabel} justru kehilangan 2 AP & tim Han mendapat +2 AP di giliran berikutnya!`
          : `${sideLabel} mencuri 2 AP untuk giliran berikutnya & mengacak ulang ${rerollCount} kartu di tangan!`;
        break;
      }

      case 'shuffle_positions_and_hp_pool': {
        const redistributeSide = (targetSideState) => {
          // Acak ulang posisi slot 0..3
          const shuffledUnits = shuffleArray(targetSideState.units);
          shuffledUnits.forEach((u, idx) => {
            u.slot = idx;
          });
          targetSideState.units = shuffledUnits;

          // Distribusikan total HP unit hidup secara acak
          const alive = targetSideState.units.filter((u) => u.alive);
          if (alive.length > 1) {
            const totalHp = alive.reduce((sum, u) => sum + u.hp, 0);
            const minEach = alive.map((u) => Math.min(u.maxHp, Math.max(40, Math.round(u.maxHp * 0.12))));
            const minSum = minEach.reduce((a, b) => a + b, 0);
            let pool = Math.max(0, totalHp - minSum);
            const weights = alive.map(() => Math.random() + 0.25);
            const weightSum = weights.reduce((a, b) => a + b, 0);

            alive.forEach((u, i) => {
              const share = Math.round((weights[i] / weightSum) * pool);
              u.hp = Math.min(u.maxHp, minEach[i] + share);
            });
          }
        };

        if (hanReversed) {
          redistributeSide(sideState);
          getAliveUnits(sideState)
            .filter((u) => !hasDebuff(u, 'terminalia'))
            .forEach((u) => {
              const backlash = Math.max(1, Math.round(u.maxHp * 0.12));
              applyDamage(next, u, backlash, {
                bypassShield: true,
                ignoreDamageReduction: true,
                isSingleTarget: false,
                allowRedirect: false,
                events,
                label: 'Sky Sundered',
              });
            });
          hanReflectTargetUid = getAliveUnits(sideState)[0]?.uid ?? null;
          chaosDetail =
            `Han membalikkan Limbo Shuffle! Tim Han kebal, sementara tim ${sideLabel} teracak & terkena 12% Max HP Chaos Backlash!`;
        } else {
          redistributeSide(next.player);
          redistributeSide(next.ai);
          chaosDetail =
            'Realitas papan terpelintir! Posisi slot & total HP seluruh unit di kedua kubu diacak ulang!';
        }
        break;
      }

      case 'coinflip_double_or_wipe_buffs': {
        const isDouble = Math.random() < 0.5;
        const aliveAllies = getAliveUnits(sideState);
        if (isDouble) {
          aliveAllies.forEach((u) => {
            if (u.shield > 0) {
              const bonusShield = Math.round(u.shield * 0.5);
              addShield(u, bonusShield, null, '', next);
            }
            const clonedBuffs = u.buffs
              .filter((b) => b.key !== 'timed_shield')
              .map((b) => ({
                ...b,
                id: `buf-${uidSuffix()}`,
                turnsLeft: b.turnsLeft + 1,
              }));
            u.buffs = [...u.buffs, ...clonedBuffs];
            if (u.buffs.length === 0 && u.shield === 0) {
              // Tetap beri blessing kecil agar terasa berlipat jika belum ada buff
              u.buffs.push({
                id: `buf-${uidSuffix()}`,
                key: 'overclock',
                label: 'Jackpot +60% ATK',
                turnsLeft: 1,
              });
            }
            events.push({ type: 'buff', targetUid: u.uid, label: 'JACKPOT!' });
          });
          chaosDetail = `JACKPOT! ${sideLabel} menggandakan seluruh Buff & menambah +50% Shield timnya (maks 100% Max HP)!`;
        } else {
          aliveAllies.forEach((u) => {
            u.buffs = [];
            u.shield = 0;
            events.push({ type: 'debuff', targetUid: u.uid, label: 'BUFF WIPED!' });
          });
          chaosDetail = `ZONK! Seluruh Buff & Shield tim ${sideLabel} lenyap seketika!`;
        }
        break;
      }

      default:
        break;
    }

    if (hanReversed) {
      chaosHeadline = `${card.name} (DIBALIKKAN HAN!)`;
      events.push({
        type: 'reflect',
        fromUid: hanDefender.uid,
        toUid: hanReflectTargetUid || hanDefender.uid,
        label: 'Sky Sundered!',
      });
      next.logs = appendLog(
        next.logs,
        next.turn,
        `[PASIF HAN] The Swordbearer Who Sunders the Sky membalikkan ${card.name} kembali ke tim ${sideLabel}!`,
        'chaos'
      );
    }

    next.logs = appendLog(next.logs, next.turn, `[CHAOS] ${chaosHeadline}: ${chaosDetail}`, 'chaos');
    triggerRikuChaosPassive(next, events);
    triggerSukunaChaosPassive(next, events);

    const outcome = checkMatchOutcome(next);
    if (outcome.finished) {
      next.phase = 'FINISHED';
      next.winner = outcome.winner;
    }

    return {
      ok: true,
      state: next,
      card,
      events,
      chaosBanner: {
        title: chaosHeadline,
        detail: chaosDetail,
        playedBy: side,
      },
    };
  }

  const outcome = checkMatchOutcome(next);
  if (outcome.finished) {
    next.phase = 'FINISHED';
    next.winner = outcome.winner;
  }

  return {
    ok: true,
    state: next,
    card,
    events,
    chaosBanner: null,
  };
}

/**
 * Aktifkan Ultimate unit (tanpa biaya AP, butuh ultimateGauge >= 100 dan tidak sedang disegel).
 */
export function activateUltimate(state, casterUid, targetUid = null) {
  const next = cloneState(state);
  const caster = findUnit(next, casterUid);
  if (!caster || !caster.alive) {
    return { ok: false, error: 'Unit tidak valid.', state };
  }
  if (caster.ultimateGauge < 100) {
    return { ok: false, error: 'Ultimate Gauge belum 100%.', state };
  }
  if (hasDebuff(caster, 'terminalia')) {
    return { ok: false, error: 'Unit terkena status Terminalia dan tidak dapat menggunakan Ultimate!', state };
  }
  if (hasDebuff(caster, 'spatial_lockdown')) {
    return { ok: false, error: 'Unit sedang terkena Spatial Lockdown!', state };
  }

  const side = caster.side;
  const oppSide = getOpponentSide(side);
  const sideState = next[side];
  const oppState = next[oppSide];
  const allAliveEnemies = getAliveUnits(oppState);
  const isHanUlt = caster.ultimate.effectKey === 'terminalia';
  const explicitTarget = targetUid
    ? allAliveEnemies.find((u) => u.uid === targetUid)
    : null;
  if (explicitTarget && !isHanUlt && hasDebuff(explicitTarget, 'terminalia')) {
    return {
      ok: false,
      error: `${explicitTarget.name} terkena status Terminalia dan tidak dapat menerima serangan/kartu apapun!`,
      state,
    };
  }
  const aliveEnemies = isHanUlt
    ? allAliveEnemies
    : allAliveEnemies.filter((u) => !hasDebuff(u, 'terminalia'));
  const aliveAllies = getAliveUnits(sideState);
  const events = [];

  const hadAtkUp20 = caster.buffs.some((b) => b.key === 'atk_up_20');
  caster.ultimateGauge = 0;
  const atk = getEffectiveAtk(caster);

  switch (caster.ultimate.effectKey) {
    case 'single_nuke_burn_card': {
      // Riku Mugen: Eclipse Verdict
      const target =
        aliveEnemies.find((u) => u.uid === targetUid) ||
        (next.mode !== 'pvp' && side === 'ai'
          ? pickAiTargetWithAggro(aliveEnemies, next)
          : [...aliveEnemies].sort((a, b) => b.hp - a.hp)[0]);
      if (target) {
        if (next.mode !== 'pvp' && side === 'ai') recordAiTargetHit(next, target);
        const existingIdx = target.debuffs.findIndex((d) => d.key === 'terminalia');
        const dmg = Math.round(atk * 2.35);
        applyDamage(next, target, dmg, {
          attackerUnit: caster,
          events,
          label: 'Eclipse Verdict',
        });
      }
      let burnedName = null;
      if (oppState.hand.length > 0) {
        const burnIdx = Math.floor(Math.random() * oppState.hand.length);
        const [burned] = oppState.hand.splice(burnIdx, 1);
        next.discardPile.push(burned);
        burnedName = burned.name;
      }
      next.logs = appendLog(
        next.logs,
        next.turn,
        `[ULTIMATE] Riku Mugen melepaskan Eclipse Verdict${target ? ` ke ${target.name}` : ''}${burnedName ? ` & membakar kartu "${burnedName}"!` : '!'}`,
        'ultimate'
      );
      break;
    }

    case 'aoe_enemy_damage': {
      // Hannah: Orbital SHOE Barrage
      const dmg = Math.round(atk * 1.35);
      aliveEnemies.forEach((enemy) => {
        applyDamage(next, enemy, dmg, {
          attackerUnit: caster,
          isSingleTarget: false,
          events,
          label: 'Orbital Barrage',
        });
      });
      next.logs = appendLog(
        next.logs,
        next.turn,
        `[ULTIMATE] Hannah menembakkan Orbital SHOE Barrage ke seluruh tim lawan!`,
        'ultimate'
      );
      break;
    }

    case 'seal_two_enemies': {
      // Rihan: Spatial Lockdown (menyelipkan 2 target, plus seal burst kecil)
      const picked = [];
      const primary = aliveEnemies.find((u) => u.uid === targetUid);
      if (primary) picked.push(primary);
      const rest = shuffleArray(aliveEnemies.filter((u) => u.uid !== primary?.uid));
      while (picked.length < 2 && rest.length > 0) {
        picked.push(rest.shift());
      }
      picked.forEach((enemy) => {
        if (next.mode !== 'pvp' && side === 'ai') recordAiTargetHit(next, enemy);
        applyDamage(next, enemy, Math.round(atk * 0.65), {
          attackerUnit: caster,
          isSingleTarget: false,
          events,
          label: 'Spatial Lockdown',
        });
        if (enemy.alive) {
          inflictDebuff(
            next,
            side,
            enemy,
            { key: 'spatial_lockdown', label: 'Sealed (1T)', turnsLeft: 1 },
            events,
            caster.element
          );
        }
      });
      next.logs = appendLog(
        next.logs,
        next.turn,
        `[ULTIMATE] Rihan mengunci ${picked.map((u) => u.name).join(' & ')} dengan Spatial Lockdown (1 giliran)!`,
        'ultimate'
      );
      break;
    }

    case 'team_heavy_shield': {
      // Arthur: Unbreakable Rampart
      const shieldAmt = Math.round(caster.maxHp * 0.45);
      aliveAllies.forEach((ally) => {
        const gained = addShield(ally, shieldAmt, null, '', next);
        if (gained > 0) {
          events.push({
            type: 'shield',
            targetUid: ally.uid,
            amount: gained,
            label: `+${gained} Shield`,
          });
        }
      });
      next.logs = appendLog(
        next.logs,
        next.turn,
        `[ULTIMATE] Arthur membuka Unbreakable Rampart (+${shieldAmt} Shield untuk seluruh tim)!`,
        'ultimate'
      );
      break;
    }

    case 'team_heal_cleanse': {
      // Laura: Sacred Standard
      const healAmt = Math.round(caster.maxHp * 0.35);
      aliveAllies.forEach((ally) => {
        ally.debuffs = [];
        applyHeal(next, ally, healAmt, events, 'Sacred Standard');
      });
      next.logs = appendLog(
        next.logs,
        next.turn,
        `[ULTIMATE] Laura mengibarkan Sacred Standard (+${healAmt} HP & hapus semua Debuff tim)!`,
        'ultimate'
      );
      break;
    }

    case 'single_execute': {
      // Kaito: Crimson Horizon
      const target =
        aliveEnemies.find((u) => u.uid === targetUid) ||
        (next.mode !== 'pvp' && side === 'ai'
          ? pickAiTargetWithAggro(aliveEnemies, next)
          : [...aliveEnemies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]);
      if (target) {
        if (next.mode !== 'pvp' && side === 'ai') recordAiTargetHit(next, target);
        const existingIdx = target.debuffs.findIndex((d) => d.key === 'terminalia');
        let dmg = atk * 2.6;
        if (target.hp / target.maxHp < 0.5) {
          dmg *= 1.35;
        }
        applyDamage(next, target, Math.round(dmg), {
          attackerUnit: caster,
          events,
          label: 'Crimson Horizon',
        });
      }
      next.logs = appendLog(
        next.logs,
        next.turn,
        `[ULTIMATE] Kaito menebas ${target?.name ?? 'lawan'} dengan Crimson Horizon!`,
        'ultimate'
      );
      break;
    }

    case 'two_enemy_atk_down': {
      // Reina: Dual-Mode Suppression
      const picked = [];
      const primary = aliveEnemies.find((u) => u.uid === targetUid);
      if (primary) picked.push(primary);
      const rest = [...aliveEnemies]
        .filter((u) => u.uid !== primary?.uid)
        .sort((a, b) => getEffectiveAtk(b) - getEffectiveAtk(a));
      while (picked.length < 2 && rest.length > 0) {
        picked.push(rest.shift());
      }
      const dmg = Math.round(atk * 1.55);
      picked.forEach((enemy) => {
        if (next.mode !== 'pvp' && side === 'ai') recordAiTargetHit(next, enemy);
        applyDamage(next, enemy, dmg, {
          attackerUnit: caster,
          isSingleTarget: false,
          events,
          label: 'Dual Suppression',
        });
        if (enemy.alive) {
          inflictDebuff(
            next,
            side,
            enemy,
            { key: 'atk_down', label: '-30% ATK', turnsLeft: 2 },
            events,
            caster.element
          );
        }
      });
      next.logs = appendLog(
        next.logs,
        next.turn,
        `[ULTIMATE] Reina menekan ${picked.map((u) => u.name).join(' & ')} dengan Dual-Mode Suppression (-30% ATK)!`,
        'ultimate'
      );
      break;
    }

    case 'aoe_lifesteal': {
      // Damian: Fallen Bloodward
      const dmg = Math.round(atk * 1.15);
      let totalDealt = 0;
      aliveEnemies.forEach((enemy) => {
        const res = applyDamage(next, enemy, dmg, {
          attackerUnit: caster,
          isSingleTarget: false,
          events,
          label: 'Fallen Bloodward',
        });
        totalDealt += res.hpDamage;
      });
      const drainHeal = Math.round(totalDealt * 0.55);
      if (drainHeal > 0) {
        applyHeal(next, caster, drainHeal, events, 'Bloodward Drain');
      }
      next.logs = appendLog(
        next.logs,
        next.turn,
        `[ULTIMATE] Damian menyerap darah seluruh lawan dengan Fallen Bloodward (+${drainHeal} HP)!`,
        'ultimate'
      );
      break;
    }

    case 'hollow_purple': {
      // Gojo Satoru: Hollow Purple (abaikan 100% DEF & Shield + buang 1 kartu lawan)
      const target =
        aliveEnemies.find((u) => u.uid === targetUid) ||
        (next.mode !== 'pvp' && side === 'ai'
          ? pickAiTargetWithAggro(aliveEnemies, next)
          : [...aliveEnemies].sort((a, b) => b.hp - a.hp)[0]);
      if (target) {
        if (next.mode !== 'pvp' && side === 'ai') recordAiTargetHit(next, target);
        const existingIdx = target.debuffs.findIndex((d) => d.key === 'terminalia');
        const dmg = Math.round(atk * 2.4);
        applyDamage(next, target, dmg, {
          attackerUnit: caster,
          bypassShield: true,
          ignoreDamageReduction: true,
          allowRedirect: false,
          isSingleTarget: true,
          events,
          label: 'Hollow Purple',
        });
      }
      let discardedName = null;
      if (oppState.hand.length > 0) {
        const idx = Math.floor(Math.random() * oppState.hand.length);
        const [removed] = oppState.hand.splice(idx, 1);
        next.discardPile.push(removed);
        discardedName = removed.name;
      }
      next.logs = appendLog(
        next.logs,
        next.turn,
        `[ULTIMATE] Gojo Satoru meluncurkan Hollow Purple${target ? ` ke ${target.name} (tembus Shield/DEF!)` : ''}${discardedName ? ` & membuang kartu "${discardedName}"!` : '!'}`,
        'ultimate'
      );
      break;
    }

    case 'malevolent_shrine': {
      // Ryomen Sukuna: Malevolent Shrine (AoE 3-hit + Spirit Sickness 2 giliran)
      const perHitDmg = Math.round(atk * 0.52);
      for (let hit = 0; hit < 3; hit += 1) {
        getAliveUnits(oppState).forEach((enemy) => {
          applyDamage(next, enemy, perHitDmg, {
            attackerUnit: caster,
            isSingleTarget: false,
            events,
            label: `Shrine ${hit + 1}/3`,
          });
        });
      }
      getAliveUnits(oppState).forEach((enemy) => {
        inflictDebuff(
          next,
          side,
          enemy,
          { key: 'spirit_sickness', label: 'Poison 15% (2T)', turnsLeft: 2 },
          events,
          caster.element
        );
      });
      next.logs = appendLog(
        next.logs,
        next.turn,
        `[ULTIMATE] Ryomen Sukuna membuka Domain: Malevolent Shrine (3-hit AoE + Spirit Sickness 2 giliran)!`,
        'ultimate'
      );
      break;
    }

    case 'sword_of_extermination': {
      // Mahoraga: Sword of Extermination
      // 1) Hapus Buff/Debuff target; sebelum damage masuk, curi 100% Shield target -> Mahoraga + 35% bonus ke tiap rekan hidup
      //    (jika target tanpa Shield, Mahoraga mendapat +15% sisa HP sebagai Shield)
      // 2) Serang target sebesar 180% ATK efektif
      const target =
        aliveEnemies.find((u) => u.uid === targetUid) ||
        (next.mode !== 'pvp' && side === 'ai'
          ? pickAiTargetWithAggro(aliveEnemies, next, { preferShield: true })
          : [...aliveEnemies].sort(
              (a, b) =>
                b.shield - a.shield ||
                b.buffs.length + b.debuffs.length - (a.buffs.length + a.debuffs.length) ||
                b.hp - a.hp
            )[0]);

      if (target) {
        if (next.mode !== 'pvp' && side === 'ai') recordAiTargetHit(next, target);
        const existingIdx = target.debuffs.findIndex((d) => d.key === 'terminalia');
        const hadStatus = target.buffs.length > 0 || target.debuffs.length > 0;
        target.buffs = [];
        target.debuffs = [];
        if (hadStatus) {
          events.push({
            type: 'debuff',
            targetUid: target.uid,
            label: 'Status Purged',
          });
        }

        if (target.shield > 0) {
          const stolenShield = target.shield;
          target.shield = 0;
          const gainedSelf = addShield(caster, stolenShield, null, '', next);
          events.push({
            type: 'debuff',
            targetUid: target.uid,
            label: `-${stolenShield} Shield`,
          });
          if (gainedSelf > 0) {
            events.push({
              type: 'shield',
              targetUid: caster.uid,
              amount: gainedSelf,
              label: `+${gainedSelf} Shield`,
            });
          }

          const bonusAllyShield = Math.round(stolenShield * 0.35);
          const teammates = aliveAllies.filter(
            (u) => u.uid !== caster.uid && !hasDebuff(u, 'terminalia')
          );
          if (bonusAllyShield > 0 && teammates.length > 0) {
            teammates.forEach((ally) => {
              const gainedAlly = addShield(ally, bonusAllyShield, null, '', next);
              if (gainedAlly > 0) {
                events.push({
                  type: 'shield',
                  targetUid: ally.uid,
                  amount: gainedAlly,
                  label: `+${gainedAlly} Shield`,
                });
              }
            });
          }

          const dmg = Math.round(atk * 1.8);
          const hitRes = applyDamage(next, target, dmg, {
            attackerUnit: caster,
            isSingleTarget: true,
            events,
            label: 'Sword of Extermination',
          });

          next.logs = appendLog(
            next.logs,
            next.turn,
            `[ULTIMATE] Mahoraga menebas ${target.name} dengan Sword of Extermination: menghapus Buff/Debuff, mencuri 100% Shield (${stolenShield}, diterima +${gainedSelf})${bonusAllyShield > 0 && teammates.length > 0 ? ` + distribusi bonus 35% Shield ke tiap rekan hidup` : ''}, lalu memberi ${hitRes.hpDamage} damage!`,
            'ultimate'
          );
        } else {
          const shieldGain = addShield(
            caster,
            Math.max(1, Math.round(caster.hp * 0.15)),
            null,
            '',
            next
          );
          if (shieldGain > 0) {
            events.push({
              type: 'shield',
              targetUid: caster.uid,
              amount: shieldGain,
              label: `+${shieldGain} Shield`,
            });
          }

          const dmg = Math.round(atk * 1.8);
          const hitRes = applyDamage(next, target, dmg, {
            attackerUnit: caster,
            isSingleTarget: true,
            events,
            label: 'Sword of Extermination',
          });

          next.logs = appendLog(
            next.logs,
            next.turn,
            `[ULTIMATE] Mahoraga menebas ${target.name} dengan Sword of Extermination: menghapus Buff/Debuff, memperoleh +${shieldGain} Shield (15% sisa HP), lalu memberi ${hitRes.hpDamage} damage!`,
            'ultimate'
          );
        }
      }
      break;
    }

    case 'zaphkiel_yud_bet': {
      // Kurumi Tokisaki: Zaphkiel: Twelfth Bullet (Yud Bet)
      const target =
        aliveEnemies.find((u) => u.uid === targetUid) ||
        (next.mode !== 'pvp' && side === 'ai'
          ? pickAiTargetWithAggro(aliveEnemies, next)
          : [...aliveEnemies].sort(
              (a, b) => b.ultimateGauge - a.ultimateGauge || a.hp - b.hp
            )[0]);

      let stolenGauge = 0;
      if (target) {
        if (next.mode !== 'pvp' && side === 'ai') recordAiTargetHit(next, target);
        const existingIdx = target.debuffs.findIndex((d) => d.key === 'terminalia');
        stolenGauge = Math.min(target.ultimateGauge, 25);
        if (stolenGauge > 0) {
          target.ultimateGauge = Math.max(0, target.ultimateGauge - stolenGauge);
          addUltimateGauge(caster, stolenGauge);
          events.push({
            type: 'debuff',
            targetUid: target.uid,
            label: `-${stolenGauge}% ULT`,
          });
          events.push({
            type: 'buff',
            targetUid: caster.uid,
            label: `+${stolenGauge}% ULT`,
          });
        }

        const dmg = Math.round(atk * 2.35);
        applyDamage(next, target, dmg, {
          attackerUnit: caster,
          isSingleTarget: true,
          events,
          label: 'Zaphkiel: Yud Bet',
        });
      }

      sideState.bonusApNextTurn += 1;
      events.push({
        type: 'buff',
        targetUid: caster.uid,
        label: '+1 AP Next Turn',
      });

      next.logs = appendLog(
        next.logs,
        next.turn,
        `[ULTIMATE] Kurumi Tokisaki menembakkan Zaphkiel: Twelfth Bullet (Yud Bet)${target ? ` ke ${target.name} (curi ${stolenGauge}% ULT)` : ''}, memberi +1 AP giliran berikutnya!`,
        'ultimate'
      );
      break;
    }

    case 'ain_soph_aur': {
      // Mio Takamiya: Ain Soph Aur (AoE menembus 50% Shield + Heal 20% Max HP seluruh tim)
      const dmg = Math.round(atk * 1.4);
      aliveEnemies.forEach((enemy) => {
        applyDamage(next, enemy, dmg, {
          attackerUnit: caster,
          shieldPierceRatio: 0.5,
          isSingleTarget: false,
          events,
          label: 'Ain Soph Aur',
        });
      });

      aliveAllies.forEach((ally) => {
        const healAmt = Math.round(ally.maxHp * 0.2);
        applyHeal(next, ally, healAmt, events, 'Ain Soph Aur');
      });

      next.logs = appendLog(
        next.logs,
        next.turn,
        `[ULTIMATE] Mio Takamiya melepaskan Ain Soph Aur ke seluruh lawan (tembus 50% Shield) & memulihkan 20% Max HP seluruh tim!`,
        'ultimate'
      );
      break;
    }

    case 'metatron_artelif': {
      // Origami Tobiichi: Metatron: Artelif (laser + 350 Shield tim + +SPD tim 2 ronde)
      const target =
        next.mode !== 'pvp' && side === 'ai'
          ? pickAiTargetWithAggro(aliveEnemies, next)
          : [...aliveEnemies].sort((a, b) => a.hp - b.hp)[0];
      if (target) {
        if (next.mode !== 'pvp' && side === 'ai') recordAiTargetHit(next, target);
        const existingIdx = target.debuffs.findIndex((d) => d.key === 'terminalia');
        const dmg = Math.round(atk * 1.95);
        applyDamage(next, target, dmg, {
          attackerUnit: caster,
          isSingleTarget: true,
          events,
          label: 'Metatron: Artelif',
        });
      }

      const shieldAmt = 350;
      const spdBonus = 25;
      aliveAllies.forEach((ally) => {
        const gained = addShield(ally, shieldAmt, null, '', next);
        if (gained > 0) {
          events.push({
            type: 'shield',
            targetUid: ally.uid,
            amount: gained,
            label: `+${gained} Shield`,
          });
        }

        const existingSpd = ally.buffs.find((b) => b.key === 'speed_up');
        if (existingSpd) {
          existingSpd.turnsLeft = 2;
          existingSpd.amount = spdBonus;
          existingSpd.label = `+${spdBonus} SPD`;
        } else {
          ally.buffs.push({
            id: `buf-${uidSuffix()}`,
            key: 'speed_up',
            label: `+${spdBonus} SPD`,
            amount: spdBonus,
            turnsLeft: 2,
          });
        }
        events.push({
          type: 'buff',
          targetUid: ally.uid,
          label: `+${spdBonus} SPD (2R)`,
        });
      });

      next.logs = appendLog(
        next.logs,
        next.turn,
        `[ULTIMATE] Origami Tobiichi menembakkan Metatron: Artelif${target ? ` ke ${target.name}` : ''}, memberi +${shieldAmt} Shield & +${spdBonus} SPD seluruh tim (2 ronde)!`,
        'ultimate'
      );
      break;
    }

    case 'halvanhelev_last_sword': {
      // Tohka Yatogami: Halvanhelev: Last Sword (hancurkan seluruh Shield musuh -> Burst ke target utama + 40% splash ke sebelahnya)
      const target =
        aliveEnemies.find((u) => u.uid === targetUid) ||
        (next.mode !== 'pvp' && side === 'ai'
          ? pickAiTargetWithAggro(aliveEnemies, next, { preferShield: true })
          : [...aliveEnemies].sort((a, b) => b.shield - a.shield || b.hp - a.hp)[0]);

      // 1. Hancurkan seluruh Shield musuh terlebih dahulu
      aliveEnemies.forEach((enemy) => {
        if (enemy.shield > 0) {
          enemy.shield = 0;
          events.push({
            type: 'debuff',
            targetUid: enemy.uid,
            label: 'Shield Shattered',
          });
        }
      });

      // 2. Burst Damage masif ke target utama + 40% percikan ke musuh di sebelahnya
      if (target) {
        if (next.mode !== 'pvp' && side === 'ai') recordAiTargetHit(next, target);
        const existingIdx = target.debuffs.findIndex((d) => d.key === 'terminalia');
        const burstDmg = Math.round(atk * 2.45);
        const splashDmg = Math.round(burstDmg * 0.4);
        const adjacentEnemies = getAliveUnits(oppState).filter(
          (u) => u.uid !== target.uid && Math.abs(u.slot - target.slot) === 1
        );

        applyDamage(next, target, burstDmg, {
          attackerUnit: caster,
          isSingleTarget: true,
          events,
          label: 'Halvanhelev: Last Sword',
        });

        adjacentEnemies.forEach((adj) => {
          applyDamage(next, adj, splashDmg, {
            attackerUnit: caster,
            isSingleTarget: false,
            events,
            label: 'Halvanhelev Splash',
          });
        });

        next.logs = appendLog(
          next.logs,
          next.turn,
          `[ULTIMATE] Tohka Yatogami menghancurkan seluruh Shield lawan & menebas ${target.name} dengan Halvanhelev: Last Sword${adjacentEnemies.length > 0 ? ` (+40% percikan ke ${adjacentEnemies.map((u) => u.name).join(' & ')})` : ''}!`,
          'ultimate'
        );
      }
      break;
    }

    case 'terminalia': {
      // Han: Terminalia (abaikan semua efek/pasif/imunitas, terapkan stasis 1 Ronde)
      const target =
        aliveEnemies.find((u) => u.uid === targetUid) ||
        aliveEnemies.find((u) => !hasDebuff(u, 'terminalia')) ||
        [...aliveEnemies].sort(
          (a, b) =>
            b.ultimateGauge - a.ultimateGauge ||
            getEffectiveAtk(b) - getEffectiveAtk(a)
        )[0];

      if (target) {
        if (next.mode !== 'pvp' && side === 'ai') recordAiTargetHit(next, target);
        const existingIdx = target.debuffs.findIndex((d) => d.key === 'terminalia');
        const termDebuff = {
          id: `deb-${uidSuffix()}`,
          key: 'terminalia',
          label: 'Terminalia (1R)',
          turnsLeft: 1,
          potency: 1,
        };
        if (existingIdx !== -1) {
          target.debuffs[existingIdx] = termDebuff;
        } else {
          target.debuffs.push(termDebuff);
        }
        events.push({
          type: 'debuff',
          targetUid: target.uid,
          label: 'TERMINALIA (1R)',
        });
        next.logs = appendLog(
          next.logs,
          next.turn,
          `[ULTIMATE] Han menebas langit dengan Terminalia ke ${target.name} (abaikan pasif/imunitas — tak bisa menyerang, Ult, atau menerima kartu apapun selama 1 ronde)!`,
          'ultimate'
        );
      }
      break;
    }

    case 'covenant_of_purity': {
      // Aileen: Covenant of Purity (cleanse semua debuff tim, heal 650 HP, +300 Shield 2 ronde)
      let affectCount = 0;
      aliveAllies.forEach((ally) => {
        if (hasDebuff(ally, 'terminalia')) return;
        affectCount += 1;
        ally.debuffs = [];
        applyHeal(next, ally, 650, events, 'Covenant of Purity');
        const gained = addShield(ally, 300, 2, 'Covenant Shield (2R)', next);
        if (gained > 0) {
          events.push({
            type: 'shield',
            targetUid: ally.uid,
            amount: gained,
            label: `+${gained} Shield (2R)`,
          });
        }
      });
      next.logs = appendLog(
        next.logs,
        next.turn,
        `[ULTIMATE] Aileen mengaktifkan Covenant of Purity pada ${affectCount} rekan (Cleanse semua Debuff, +650 HP & +300 Shield selama 2 ronde)!`,
        'ultimate'
      );
      break;
    }

    case 'overdrive_relay': {
      // Karin: Overdrive Relay (+25% SPD 2 ronde, +2 Astral Energy [+40% ULT], +20% ATK aksi berikutnya)
      aliveAllies.forEach((ally) => {
        if (hasDebuff(ally, 'terminalia')) return;
        const existingSpdPct = ally.buffs.find((b) => b.key === 'speed_up_pct');
        if (existingSpdPct) {
          existingSpdPct.turnsLeft = 2;
          existingSpdPct.pct = 0.25;
          existingSpdPct.label = '+25% SPD';
        } else {
          ally.buffs.push({
            id: `buf-${uidSuffix()}`,
            key: 'speed_up_pct',
            label: '+25% SPD',
            pct: 0.25,
            turnsLeft: 2,
          });
        }

        const existingAtk20 = ally.buffs.find((b) => b.key === 'atk_up_20');
        if (existingAtk20) {
          existingAtk20.turnsLeft = 2;
          existingAtk20.pct = 0.2;
        } else {
          ally.buffs.push({
            id: `buf-${uidSuffix()}`,
            key: 'atk_up_20',
            label: '+20% ATK (Next)',
            pct: 0.2,
            turnsLeft: 2,
            consumeOnAttack: true,
          });
        }

        addUltimateGauge(ally, 40); // +2 Astral Energy (+40% Ultimate Gauge)
        events.push({
          type: 'buff',
          targetUid: ally.uid,
          label: '+25% SPD • +2 Energy',
        });
      });
      next.logs = appendLog(
        next.logs,
        next.turn,
        `[ULTIMATE] Karin mengaktifkan Overdrive Relay (+25% SPD 2 ronde, +2 Astral Energy [+40% ULT], & +20% ATK aksi berikutnya untuk seluruh tim)!`,
        'ultimate'
      );
      break;
    }

    case 'cataclysmic_cleave': {
      // Ryan: Cataclysmic Cleave (185% ATK tembus 50% Shield target utama + 85% ATK splash ke sebelahnya)
      const target =
        aliveEnemies.find((u) => u.uid === targetUid) ||
        (next.mode !== 'pvp' && side === 'ai'
          ? pickAiTargetWithAggro(aliveEnemies, next, { preferShield: true })
          : [...aliveEnemies].sort((a, b) => b.shield - a.shield || b.hp - a.hp)[0]);

      if (target) {
        if (next.mode !== 'pvp' && side === 'ai') recordAiTargetHit(next, target);
        const existingIdx = target.debuffs.findIndex((d) => d.key === 'terminalia');
        const mainMult = target.shield > 0 || target.maxHp > caster.maxHp ? 1.25 : 1;
        const mainDmg = Math.round(atk * 1.85 * mainMult);
        const adjacentEnemies = getAliveUnits(oppState).filter(
          (u) =>
            u.uid !== target.uid &&
            Math.abs(u.slot - target.slot) === 1 &&
            !hasDebuff(u, 'terminalia')
        );

        applyDamage(next, target, mainDmg, {
          attackerUnit: caster,
          shieldPierceRatio: 0.5,
          isSingleTarget: true,
          events,
          label: 'Cataclysmic Cleave',
        });

        adjacentEnemies.forEach((adj) => {
          const adjMult = adj.shield > 0 || adj.maxHp > caster.maxHp ? 1.25 : 1;
          const splashDmg = Math.round(atk * 0.85 * adjMult);
          applyDamage(next, adj, splashDmg, {
            attackerUnit: caster,
            isSingleTarget: false,
            events,
            label: 'Cataclysmic Splash',
          });
        });

        next.logs = appendLog(
          next.logs,
          next.turn,
          `[ULTIMATE] Ryan menghantam ${target.name} dengan Cataclysmic Cleave (185% ATK, tembus 50% Shield)${adjacentEnemies.length > 0 ? ` & 85% ATK splash ke ${adjacentEnemies.map((u) => u.name).join(' & ')}` : ''}!`,
          'ultimate'
        );
      }
      break;
    }

    case 'serious_punch': {
      // Saitama: Serious Punch (260% ATK tembus 50% Shield ke target utama + 40% splash ke sebelahnya)
      const target =
        aliveEnemies.find((u) => u.uid === targetUid) ||
        (next.mode !== 'pvp' && side === 'ai'
          ? pickAiTargetWithAggro(aliveEnemies, next, { preferShield: true })
          : [...aliveEnemies].sort((a, b) => a.hp - b.hp)[0]);

      if (target) {
        if (next.mode !== 'pvp' && side === 'ai') recordAiTargetHit(next, target);
        const mainDmg = Math.round(atk * 2.6);
        const adjacentEnemies = getAliveUnits(oppState).filter(
          (u) =>
            u.uid !== target.uid &&
            Math.abs(u.slot - target.slot) === 1 &&
            !hasDebuff(u, 'terminalia')
        );

        applyDamage(next, target, mainDmg, {
          attackerUnit: caster,
          shieldPierceRatio: 0.5,
          isSingleTarget: true,
          events,
          label: 'Serious Punch',
        });

        adjacentEnemies.forEach((adj) => {
          const splashDmg = Math.round(mainDmg * 0.4);
          applyDamage(next, adj, splashDmg, {
            attackerUnit: caster,
            isSingleTarget: false,
            events,
            label: 'Shockwave Splash',
          });
        });

        next.logs = appendLog(
          next.logs,
          next.turn,
          `[ULTIMATE] Saitama melepaskan Serious Punch ke ${target.name} (260% ATK, tembus 50% Shield)${adjacentEnemies.length > 0 ? ` + gelombang kejut ke ${adjacentEnemies.map((u) => u.name).join(' & ')}` : ''}!`,
          'ultimate'
        );
      }
      break;
    }

    case 'gamma_ray_burst': {
      // Cosmic Garou: Gamma Ray Burst (160% ATK AoE + DEF Down -30% 2 ronde)
      const cosmicTargets = aliveEnemies.filter((u) => !hasDebuff(u, 'terminalia'));
      cosmicTargets.forEach((enemy) => {
        if (next.mode !== 'pvp' && side === 'ai') recordAiTargetHit(next, enemy);
        const dmg = Math.round(atk * 1.6);
        applyDamage(next, enemy, dmg, {
          attackerUnit: caster,
          isSingleTarget: false,
          events,
          label: 'Gamma Ray Burst',
        });
        if (enemy.alive) {
          inflictDebuff(
            next,
            side,
            enemy,
            {
              key: 'def_down',
              name: 'Cosmic Radiation (-30% DEF)',
              pct: 0.3,
              duration: 2,
            },
            events,
            caster.element
          );
        }
      });
      next.logs = appendLog(
        next.logs,
        next.turn,
        `[ULTIMATE] Cosmic Garou memicu Gamma Ray Burst (160% ATK AoE + -30% DEF 2 ronde ke seluruh musuh)!`,
        'ultimate'
      );
      break;
    }

    case 'tyrants_rage': {
      // Khufra: Tyrant's Rage (145% ATK AoE, +35% vs Frontline slot 0-1, +20% Max HP Shield diri)
      const targets = aliveEnemies.filter((u) => !hasDebuff(u, 'terminalia'));
      targets.forEach((enemy) => {
        if (next.mode !== 'pvp' && side === 'ai') recordAiTargetHit(next, enemy);
        const frontBonus = enemy.slot < 2 ? 1.35 : 1.0;
        const dmg = Math.round(atk * 1.45 * frontBonus);
        applyDamage(next, enemy, dmg, {
          attackerUnit: caster,
          isSingleTarget: false,
          events,
          label: "Tyrant's Rage",
        });
      });
      const selfShd = addShield(caster, Math.round(caster.maxHp * 0.2), null, '', next);
      if (selfShd > 0) {
        events.push({ type: 'shield', targetUid: caster.uid, amount: selfShd });
      }
      next.logs = appendLog(
        next.logs,
        next.turn,
        `[ULTIMATE] Khufra melepaskan Tyrant's Rage (145% ATK AoE, +35% ke Frontline) & memasang ${selfShd} Shield!`,
        'ultimate'
      );
      break;
    }

    case 'fracture_nexus': {
      // Nolan: Fracture: Nexus (235% ATK tembus 60% Shield + Executor Execution Instinct)
      const target =
        aliveEnemies.find((u) => u.uid === targetUid) ||
        (next.mode !== 'pvp' && side === 'ai'
          ? pickAiTargetWithAggro(aliveEnemies, next, { preferShield: true })
          : [...aliveEnemies].sort((a, b) => a.hp - b.hp)[0]);
      if (target) {
        if (next.mode !== 'pvp' && side === 'ai') recordAiTargetHit(next, target);
        const dmg = Math.round(atk * 2.35);
        applyDamage(next, target, dmg, {
          attackerUnit: caster,
          shieldPierceRatio: 0.6,
          isSingleTarget: true,
          events,
          label: 'Fracture: Nexus',
        });
        next.logs = appendLog(
          next.logs,
          next.turn,
          `[ULTIMATE] Nolan menebas ${target.name} dengan Fracture: Nexus (235% ATK, tembus 60% Shield)!`,
          'ultimate'
        );
      }
      break;
    }

    default:
      break;
  }

  if (hadAtkUp20 && caster.alive && caster.ultimate.effectKey !== 'overdrive_relay') {
    caster.buffs = caster.buffs.filter((b) => b.key !== 'atk_up_20');
  }

  const outcome = checkMatchOutcome(next);
  if (outcome.finished) {
    next.phase = 'FINISHED';
    next.winner = outcome.winner;
  }

  return {
    ok: true,
    state: next,
    caster,
    events,
  };
}

/**
 * Susun urutan serangan Clash secara konsisten: SPD efektif tertinggi ke terendah,
 * jika seri dahulukan kubu Pemain/Host lalu urutan slot (Slot 1 -> 4).
 */
export function getClashOrderPreview(state) {
  if (!state?.player?.units || !state?.ai?.units) return [];
  const allAlive = [...getAliveUnits(state.player), ...getAliveUnits(state.ai)];
  return allAlive
    .sort((a, b) => {
      const spdA = getEffectiveSpeed(a);
      const spdB = getEffectiveSpeed(b);
      if (spdB !== spdA) return spdB - spdA;
      if (a.side !== b.side) return a.side === 'player' ? -1 : 1;
      return (a.slot ?? 0) - (b.slot ?? 0);
    })
    .map((u, idx) => ({
      order: idx + 1,
      uid: u.uid,
      name: u.name,
      side: u.side,
      slot: u.slot ?? 0,
      speed: getEffectiveSpeed(u),
    }));
}

export function buildClashQueue(state) {
  return getClashOrderPreview(state).map((entry) => entry.uid);
}

/**
 * Catat ringkasan urutan serangan Clash (berdasarkan SPD & slot) ke Battle Log.
 */
export function appendClashOrderLog(state) {
  const orderList = getClashOrderPreview(state);
  if (orderList.length === 0) return state;
  const next = cloneState(state);
  const summary = orderList
    .map(
      (u) =>
        `${u.order}. ${u.name.split(' ')[0]} (SPD ${u.speed})`
    )
    .join(' → ');
  next.logs = appendLog(
    next.logs,
    next.turn,
    `Urutan Clash R${next.turn}: ${summary}`,
    'system'
  );
  return next;
}

/**
 * Eksekusi aksi 1 unit dalam fase Clash.
 */
export function resolveSingleClashActor(state, actorUid) {
  const next = cloneState(state);
  const actor = findUnit(next, actorUid);
  const events = [];

  if (!actor || !actor.alive) {
    return { state: next, skipped: true, events };
  }

  const terminaliaDebuff = actor.debuffs.find((d) => d.key === 'terminalia');
  const bindingDebuff = actor.debuffs.find((d) => d.key === 'mugen_binding');
  const lockdownDebuff = actor.debuffs.find((d) => d.key === 'spatial_lockdown');
  const fullSkipReason = terminaliaDebuff
    ? 'Terminalia'
    : lockdownDebuff && (lockdownDebuff.potency ?? 1) >= 1
      ? 'Spatial Lockdown'
      : bindingDebuff && (bindingDebuff.potency ?? 1) >= 1
        ? 'Mugen Binding'
        : null;

  if (fullSkipReason) {
    events.push({ type: 'skip', actorUid: actor.uid, reason: fullSkipReason });
    next.logs = appendLog(
      next.logs,
      next.turn,
      `${actor.name} tidak dapat menyerang karena ${fullSkipReason}!`,
      'debuff'
    );
    return { state: next, skipped: true, events };
  }

  const reducedBindMult =
    (bindingDebuff && (bindingDebuff.potency ?? 1) < 1) ||
    (lockdownDebuff && (lockdownDebuff.potency ?? 1) < 1)
      ? 0.5
      : 1;

  const oppSide = getOpponentSide(actor.side);
  const strikes = hasBuff(actor, 'double_strike') ? 2 : 1;
  const hasOverclock = hasBuff(actor, 'overclock');

  for (let s = 0; s < strikes; s += 1) {
    const aliveEnemies = getAliveUnits(next[oppSide]).filter(
      (e) => !hasDebuff(e, 'terminalia')
    );
    if (aliveEnemies.length === 0 || !actor.alive) break;

    const isSoloAi = next.mode !== 'pvp' && actor.side === 'ai';
    let target = null;
    if (isSoloAi) {
      target = pickAiTargetWithAggro(aliveEnemies, next);
      if (target) recordAiTargetHit(next, target);
    } else {
      // Player / PvP: Cek Taunt Beacon terlebih dahulu, lalu terendah HP%
      const tauntTarget = aliveEnemies.find((e) => hasDebuff(e, 'taunt_beacon'));
      target =
        tauntTarget ||
        [...aliveEnemies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    }
    if (!target) break;

    let rawDmg = Math.round(getEffectiveAtk(actor) * reducedBindMult);
    if (actor.id === 'kaito' && target.hp / target.maxHp < 0.5) {
      rawDmg = Math.round(rawDmg * 1.35);
    }
    if (actor.id === 'ryan' && (target.shield > 0 || target.maxHp > actor.maxHp)) {
      rawDmg = Math.round(rawDmg * 1.25);
    }

    const hitRes = applyDamage(next, target, rawDmg, {
      attackerUnit: actor,
      events,
      label: strikes === 2 ? `Strike ${s + 1}/2` : '',
    });

    addUltimateGauge(actor, 15);

    events.push({
      type: 'clash_strike',
      attackerUid: actor.uid,
      targetUid: target.uid,
      damage: hitRes.hpDamage,
      shieldAbsorbed: hitRes.shieldAbsorbed,
      strikeIndex: s + 1,
      totalStrikes: strikes,
    });

    next.logs = appendLog(
      next.logs,
      next.turn,
      `${actor.name} menyerang ${target.name} (${hitRes.hpDamage} HP${hitRes.shieldAbsorbed > 0 ? `, ${hitRes.shieldAbsorbed} Shield` : ''})${hitRes.killed ? ' — KO!' : '.'}`,
      'clash'
    );

    // Pasif Damian: membalas 40% damage tiap kali diserang
    if (target.id === 'damian' && target.alive && actor.alive) {
      const totalIncoming = hitRes.hpDamage + hitRes.shieldAbsorbed;
      if (totalIncoming > 0) {
        const counterDmg = Math.max(1, Math.round(totalIncoming * 0.4));
        applyDamage(next, actor, counterDmg, {
          attackerUnit: target,
          allowRedirect: false,
          events,
          label: 'Damian Counter',
        });
        next.logs = appendLog(
          next.logs,
          next.turn,
          `Pasif Damian membalas ${counterDmg} damage ke ${actor.name}!`,
          'debuff'
        );
      }
    }
  }

  // Konsumsi buff sekali pakai aksi berikutnya (mis. Overdrive Relay +20% ATK)
  if (actor.alive) {
    actor.buffs = actor.buffs.filter((b) => !b.consumeOnAttack);
  }

  // Recoil SHOE Overclock (10% Max HP setelah menyerang)
  if (hasOverclock && actor.alive) {
    const recoil = Math.max(1, Math.round(actor.maxHp * 0.1));
    applyDamage(next, actor, recoil, {
      bypassShield: true,
      ignoreDamageReduction: true,
      isSingleTarget: false,
      allowRedirect: false,
      events,
      label: 'Overclock Recoil',
    });
  }

  const outcome = checkMatchOutcome(next);
  if (outcome.finished) {
    next.phase = 'FINISHED';
    next.winner = outcome.winner;
  }

  return { state: next, skipped: false, events };
}

/**
 * Resolusi akhir ronde: Spirit Sickness, decrement durasi status, refill hand & AP ronde baru.
 */
export function resolveEndTurnPhase(state) {
  const next = cloneState(state);
  const events = [];

  if (next.phase === 'FINISHED') {
    return { state: next, events };
  }

  const allUnits = [...next.player.units, ...next.ai.units];

  for (const unit of allUnits) {
    if (!unit.alive) continue;

    // Tick Spirit Sickness (15% Max HP True Damage, dikurangi potency jika ada)
    const poisonStacks = unit.debuffs.filter((d) => d.key === 'spirit_sickness');
    if (poisonStacks.length > 0) {
      const poisonRatio = poisonStacks.reduce(
        (sum, d) => sum + 0.15 * (d.potency ?? 1),
        0
      );
      const poisonDmg = Math.round(unit.maxHp * poisonRatio);
      applyDamage(next, unit, poisonDmg, {
        bypassShield: true,
        ignoreDamageReduction: true,
        isSingleTarget: false,
        allowRedirect: false,
        events,
        label: 'Spirit Sickness',
      });
      next.logs = appendLog(
        next.logs,
        next.turn,
        `Spirit Sickness melukai ${unit.name} sebesar ${poisonDmg} HP.`,
        'debuff'
      );
    }

    if (!unit.alive) continue;

    unit.infinityDebuffBlockedThisTurn = false;

    // Kurangi durasi Buff & Debuff (lepas sisa timed_shield jika kedaluwarsa)
    const nextBuffs = [];
    for (const b of unit.buffs) {
      const nextTurns = b.turnsLeft - 1;
      if (nextTurns > 0) {
        nextBuffs.push({ ...b, turnsLeft: nextTurns });
      } else if (b.key === 'timed_shield' && (b.amount || 0) > 0 && unit.shield > 0) {
        unit.shield = Math.max(0, unit.shield - b.amount);
      }
    }
    unit.buffs = nextBuffs;

    unit.debuffs = unit.debuffs
      .map((d) => ({ ...d, turnsLeft: d.turnsLeft - 1 }))
      .filter((d) => d.turnsLeft > 0);
  }

  // Trigger Pasif Aileen (Benediction of Dawn) di setiap akhir ronde
  for (const sideKey of ['player', 'ai']) {
    const sideAlive = getAliveUnits(next[sideKey]);
    const aileen = sideAlive.find(
      (u) => u.id === 'aileen' && !hasDebuff(u, 'terminalia')
    );
    if (!aileen) continue;
    const healCandidates = sideAlive.filter((u) => !hasDebuff(u, 'terminalia'));
    if (healCandidates.length === 0) continue;
    const lowestAlly = [...healCandidates].sort(
      (a, b) => a.hp / a.maxHp - b.hp / b.maxHp
    )[0];
    const healAmt = Math.round(aileen.maxHp * 0.12);
    const actual = applyHeal(next, lowestAlly, healAmt, events, 'Benediction of Dawn');
    if (actual > 0) {
      next.logs = appendLog(
        next.logs,
        next.turn,
        `Pasif Aileen (Benediction of Dawn): memulihkan +${actual} HP ke ${lowestAlly.name}!`,
        'buff'
      );
    }
  }

  const outcome = checkMatchOutcome(next);
  if (outcome.finished) {
    next.phase = 'FINISHED';
    next.winner = outcome.winner;
    return { state: next, events };
  }

  // Masuk ke ronde berikutnya
  next.turn += 1;
  next.phase = 'PLAYER_ACTION';
  next.aiTurnTargetCounts = {};

  // Shield Decay per Ronde: kurangi sisa Shield seluruh unit hidup sebesar 25%
  for (const unit of [...next.player.units, ...next.ai.units]) {
    if (!unit.alive || unit.shield <= 0) continue;
    unit.shield = Math.floor(unit.shield * 0.75);
    if (unit.buffs?.length > 0) {
      unit.buffs = unit.buffs
        .map((b) =>
          b.key === 'timed_shield'
            ? { ...b, amount: Math.floor((b.amount || 0) * 0.75) }
            : b
        )
        .filter((b) => b.key !== 'timed_shield' || b.amount > 0);
    }
  }
  if (next.mode === 'pvp') {
    next.pvpTurnSide = 'player';
    next.activeTurn = 'HOST';
  }

  const prepareSideForNewTurn = (sideState, isHardAiSide = false) => {
    const baseAp = isHardAiSide ? MAX_AP_PER_TURN + 1 : MAX_AP_PER_TURN;
    const rawAp =
      baseAp + sideState.bonusApNextTurn - sideState.apPenaltyNextTurn;
    sideState.ap = Math.max(0, rawAp);
    sideState.maxAp = Math.max(baseAp, sideState.ap);
    sideState.bonusApNextTurn = 0;
    sideState.apPenaltyNextTurn = 0;
    sideState.usedFirstBuffDiscount = false;

    const needed = Math.max(0, HAND_LIMIT - sideState.hand.length);
    let newlyDrawnStartIdx = sideState.hand.length;
    if (needed > 0) {
      const res = drawFromSharedDeck(next.deck, next.discardPile, needed);
      next.deck = res.deck;
      next.discardPile = res.discardPile;
      sideState.hand.push(...res.drawn);
    }
    return newlyDrawnStartIdx;
  };

  const playerNewStartIdx = prepareSideForNewTurn(next.player, false);
  const aiNewStartIdx = prepareSideForNewTurn(
    next.ai,
    next.mode !== 'pvp' && next.aiDifficulty === 'hard'
  );

  // Atur kemunculan Chaos Card sesuai nomor ronde (R1: 0, R2: tepat 1, R3+: 2-3 dengan batas maks 3)
  let spawnedChaosCount = 0;
  if (next.turn >= 2 && CHAOS_CARDS.length > 0) {
    const existingChaosCount = [...next.player.hand, ...next.ai.hand].filter(
      (c) => c.category === 'CHAOS'
    ).length;

    const desiredTotalForRound =
      next.turn === 2 ? 1 : 2 + Math.floor(Math.random() * 2); // R2: 1, R3+: 2 atau 3
    const spawnTarget =
      next.turn === 2
        ? existingChaosCount === 0
          ? 1
          : 0
        : Math.min(desiredTotalForRound, Math.max(0, 3 - existingChaosCount));

    if (spawnTarget > 0) {
      const chaosPool = shuffleArray(CHAOS_CARDS);
      let firstSide = Math.random() < 0.5 ? 'player' : 'ai';

      const injectChaosIntoSide = (sideKey, chaosTemplate) => {
        const sideState = next[sideKey];
        const newStartIdx = sideKey === 'player' ? playerNewStartIdx : aiNewStartIdx;

        // Prioritaskan mengganti kartu yang baru ditarik ronde ini (non-Chaos), jika tidak ada cari slot non-Chaos di tangan
        let candidateIndices = sideState.hand
          .map((c, idx) => (idx >= newStartIdx && c.category !== 'CHAOS' ? idx : -1))
          .filter((idx) => idx !== -1);
        if (candidateIndices.length === 0) {
          candidateIndices = sideState.hand
            .map((c, idx) => (c.category !== 'CHAOS' ? idx : -1))
            .filter((idx) => idx !== -1);
        }
        if (candidateIndices.length === 0) return false;

        const replaceIdx =
          candidateIndices[Math.floor(Math.random() * candidateIndices.length)];
        const displaced = sideState.hand[replaceIdx];
        if (displaced) {
          next.deck.push(displaced);
        }
        sideState.hand[replaceIdx] = {
          ...chaosTemplate,
          instanceId: `${chaosTemplate.id}-${uidSuffix()}`,
        };
        return true;
      };

      for (let i = 0; i < spawnTarget; i += 1) {
        const chaosTemplate = chaosPool[i % chaosPool.length];
        const preferredSide = i % 2 === 0 ? firstSide : getOpponentSide(firstSide);
        const fallbackSide = getOpponentSide(preferredSide);
        if (
          injectChaosIntoSide(preferredSide, chaosTemplate) ||
          injectChaosIntoSide(fallbackSide, chaosTemplate)
        ) {
          spawnedChaosCount += 1;
        }
      }
      if (spawnedChaosCount > 0) {
        next.deck = shuffleArray(next.deck);
      }
    }
  }

  if (next.mode === 'pvp') {
    syncCanonicalPvpFields(next);
  }

  const chaosNote =
    spawnedChaosCount > 0 ? ` (${spawnedChaosCount} Chaos Card muncul!)` : '';

  next.logs = appendLog(
    next.logs,
    next.turn,
    next.mode === 'pvp'
      ? `Ronde ${next.turn} dimulai! Giliran ${next.hostName || 'Host'} (${next.player.ap} AP).${chaosNote}`
      : `Ronde ${next.turn} dimulai! Pemain (${next.player.ap} AP) vs Enemy (${next.ai.ap} AP).${chaosNote}`,
    'system'
  );

  const fatigueInfo = getAstralFatigueInfo(next.turn);
  if (fatigueInfo.active) {
    next.logs = appendLog(
      next.logs,
      next.turn,
      fatigueInfo.stacks === 1
        ? `⚡ ASTRAL FATIGUE AKTIF (Ronde ${next.turn} · x1): Sudden Death dimulai! +15% Damage serangan semua unit & -12% efektivitas Heal/Shield (menumpuk tiap ronde).`
        : `⚡ Astral Fatigue x${fatigueInfo.stacks}: +${fatigueInfo.damageBonusPct}% Damage serangan unit, -${fatigueInfo.healShieldReductionPct}% efektivitas Heal & Shield.`,
      'chaos'
    );
  }

  return { state: next, events };
}

/**
 * AI Pintar: memilih 1 aksi terbaik (Ultimate siap pakai atau 1 kartu di tangan).
 * Mengembalikan null jika AI sudah selesai memainkan aksi pada giliran ini.
 */
export function planAiAction(state) {
  if (state.phase === 'FINISHED') return null;

  const aiUnits = getAliveUnits(state.ai);
  const playerUnits = getAliveUnits(state.player);
  if (aiUnits.length === 0 || playerUnits.length === 0) return null;

  // 1. Prioritas: Ultimate yang sudah 100% dan tidak tersegel / Terminalia
  const readyUlt = aiUnits.find(
    (u) =>
      u.ultimateGauge >= 100 &&
      !hasDebuff(u, 'spatial_lockdown') &&
      !hasDebuff(u, 'terminalia')
  );
  const targetablePlayers = playerUnits.filter((u) => !hasDebuff(u, 'terminalia'));
  if (readyUlt) {
    let targetUid = null;
    if (readyUlt.ultimate.targetType === 'single_enemy') {
      const ultPool =
        readyUlt.ultimate.effectKey === 'terminalia'
          ? targetablePlayers.length > 0
            ? targetablePlayers
            : playerUnits
          : targetablePlayers;
      const picked =
        readyUlt.ultimate.effectKey === 'sword_of_extermination' ||
        readyUlt.ultimate.effectKey === 'halvanhelev_last_sword' ||
        readyUlt.ultimate.effectKey === 'cataclysmic_cleave'
          ? pickAiTargetWithAggro(ultPool, state, { preferShield: true })
          : pickAiTargetWithAggro(ultPool, state);
      targetUid = picked?.uid ?? null;
    } else if (readyUlt.ultimate.targetType === 'two_enemies') {
      const picked = pickAiTargetWithAggro(targetablePlayers, state, {
        preferBuffed: true,
      });
      targetUid = picked?.uid ?? null;
    }
    if (
      (readyUlt.ultimate.targetType !== 'single_enemy' &&
        readyUlt.ultimate.targetType !== 'two_enemies') ||
      targetUid
    ) {
      return {
        type: 'ULTIMATE',
        casterUid: readyUlt.uid,
        targetUid,
      };
    }
  }

  // 2. Pilih kartu yang mampu dibayar AP AI
  const playableCards = state.ai.hand.filter(
    (c) => getEffectiveApCost(state, 'ai', c) <= state.ai.ap
  );
  if (playableCards.length === 0) return null;

  const buffableAiUnits = aiUnits.filter(
    (u) => u.id !== 'gojo' && !hasDebuff(u, 'terminalia')
  );
  const lowestAi = [...aiUnits]
    .filter((u) => !hasDebuff(u, 'terminalia'))
    .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  const lowestBuffableAi = [...buffableAiUnits].sort(
    (a, b) => a.hp / a.maxHp - b.hp / b.maxHp
  )[0];
  const highestAtkBuffableAi = [...buffableAiUnits].sort(
    (a, b) => getEffectiveAtk(b) - getEffectiveAtk(a)
  )[0];
  const highestUltBuffableAi = [...buffableAiUnits]
    .filter((u) => u.ultimateGauge < 100)
    .sort((a, b) => b.ultimateGauge - a.ultimateGauge)[0];

  const highestHpPctPlayer = [...targetablePlayers].sort(
    (a, b) => b.hp / b.maxHp - a.hp / a.maxHp
  )[0];

  // Evaluasi skor taktis untuk tiap kartu
  let bestAction = null;
  let bestScore = -1;

  for (const card of playableCards) {
    let score = 20;
    let targets = {};

    if (card.category === 'BUFF') {
      if (buffableAiUnits.length === 0) continue;

      if (card.effectKey === 'cleanse_and_heal_20') {
        const injuredOrDebuffed = buffableAiUnits.find(
          (u) => u.debuffs.length > 0 || u.hp / u.maxHp < 0.75
        );
        if (!injuredOrDebuffed) continue;
        score = injuredOrDebuffed.debuffs.length > 0 ? 85 : 70;
        targets = { targetUid: injuredOrDebuffed.uid };
      } else if (card.effectKey === 'shield_25_max_hp') {
        score = lowestBuffableAi.hp / lowestBuffableAi.maxHp < 0.65 ? 78 : 52;
        targets = { targetUid: lowestBuffableAi.uid };
      } else if (card.effectKey === 'add_ultimate_50') {
        if (!highestUltBuffableAi) continue;
        score = highestUltBuffableAi.ultimateGauge >= 50 ? 88 : 60;
        targets = { targetUid: highestUltBuffableAi.uid };
      } else if (card.effectKey === 'double_strike_clash') {
        score = 82;
        targets = { targetUid: highestAtkBuffableAi.uid };
      } else if (card.effectKey === 'overclock_atk_60_recoil_10') {
        if (highestAtkBuffableAi.hp / highestAtkBuffableAi.maxHp < 0.25) continue;
        score = 72;
        targets = { targetUid: highestAtkBuffableAi.uid };
      } else {
        score = 48;
        targets = { targetUid: highestAtkBuffableAi.uid };
      }
    } else if (card.category === 'DEBUFF') {
      if (targetablePlayers.length === 0) continue;
      if (card.effectKey === 'strip_buffs_shield_ult_30') {
        const picked = pickAiTargetWithAggro(targetablePlayers, state, {
          preferBuffed: true,
        });
        if (!picked) continue;
        const hasBuffOrShield =
          picked.buffs.length > 0 || picked.shield > 0 || picked.ultimateGauge >= 60;
        score = hasBuffOrShield ? 84 : 26;
        targets = { targetUid: picked.uid };
      } else if (card.effectKey === 'skip_clash_attack') {
        const picked = pickAiTargetWithAggro(targetablePlayers, state);
        if (!picked) continue;
        score = 80;
        targets = { targetUid: picked.uid };
      } else if (card.effectKey === 'vulnerable_plus_40') {
        const picked = pickAiTargetWithAggro(targetablePlayers, state);
        if (!picked) continue;
        score = 68;
        targets = { targetUid: picked.uid };
      } else if (card.effectKey === 'force_ally_focus_target') {
        const picked = pickAiTargetWithAggro(targetablePlayers, state);
        if (!picked) continue;
        score = 66;
        targets = { targetUid: picked.uid };
      } else {
        const picked = pickAiTargetWithAggro(targetablePlayers, state);
        if (!picked) continue;
        score = 62;
        targets = { targetUid: picked.uid };
      }
    } else if (card.category === 'EFFECT') {
      if (card.effectKey === 'astral_overclock') {
        if (aiUnits.length === 0) continue;
        score =
          state.ai.ap <= 1
            ? 88
            : state.ai.hand.length <= 3
              ? 80
              : 66;
      } else if (card.effectKey === 'ouroboros_ward') {
        const validAllies = aiUnits.filter((u) => !hasDebuff(u, 'terminalia'));
        if (validAllies.length === 0) continue;
        const hasDebuffed = validAllies.some((u) => u.debuffs.length > 0);
        const avgHpPct =
          validAllies.reduce((sum, u) => sum + u.hp / u.maxHp, 0) / validAllies.length;
        score = hasDebuffed ? 86 : avgHpPct < 0.72 ? 78 : 62;
      } else if (card.effectKey === 'sunder_protocol') {
        if (targetablePlayers.length === 0) continue;
        const bestTarget = pickAiTargetWithAggro(targetablePlayers, state, {
          preferShield: true,
        });
        if (!bestTarget) continue;
        targets = { targetUid: bestTarget.uid };
        score =
          bestTarget.shield > 0 || bestTarget.hp <= 340
            ? 89
            : 72;
      } else if (card.effectKey === 'soul_resonance') {
        const validAllies = aiUnits.filter((u) => !hasDebuff(u, 'terminalia'));
        if (validAllies.length === 0) continue;
        const avgHpPct =
          validAllies.reduce((sum, u) => sum + u.hp / u.maxHp, 0) / validAllies.length;
        const nearUltAlly = validAllies.some(
          (u) => u.ultimateGauge >= 65 && u.ultimateGauge < 100
        );
        if (avgHpPct > 0.94 && !nearUltAlly) continue;
        score = avgHpPct < 0.72 || nearUltAlly ? 87 : 64;
      }
    } else if (card.category === 'CHAOS') {
      if (card.effectKey === 'swap_hp_percent') {
        if (!lowestAi || !highestHpPctPlayer) continue;
        const aiPct = lowestAi.hp / lowestAi.maxHp;
        const playerPct = highestHpPctPlayer.hp / highestHpPctPlayer.maxHp;
        if (playerPct - aiPct < 0.15) continue; // Hanya swap kalau menguntungkan AI
        score = 92;
        targets = { allyUid: lowestAi.uid, enemyUid: highestHpPctPlayer.uid };
      } else if (card.effectKey === 'coinflip_double_or_wipe_buffs') {
        const totalBuffs = aiUnits.reduce((s, u) => s + u.buffs.length + (u.shield > 0 ? 1 : 0), 0);
        score = totalBuffs >= 2 ? 75 : 40;
      } else if (card.effectKey === 'swap_hands') {
        score = state.player.hand.length > state.ai.hand.length ? 70 : 30;
      } else if (card.effectKey === 'steal_2_ap_reroll_hand') {
        score = 74;
      } else {
        score = 58;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestAction = {
        type: 'CARD',
        cardInstanceId: card.instanceId,
        targets,
      };
    }
  }

  return bestAction;
}

/**
 * Sinkronkan field canonical PvP eksplisit (hostTeam, guestTeam, hostHand, guestHand, hostAp, guestAp, activeTurn).
 */
export function syncCanonicalPvpFields(state) {
  state.hostTeam = state.player.units;
  state.guestTeam = state.ai.units;
  state.hostHand = state.player.hand;
  state.guestHand = state.ai.hand;
  state.hostAp = state.player.ap;
  state.hostMaxAp = state.player.maxAp;
  state.guestAp = state.ai.ap;
  state.guestMaxAp = state.ai.maxAp;
  state.activeTurn = state.pvpTurnSide === 'ai' ? 'GUEST' : 'HOST';
  return state;
}

/**
 * Inisialisasi match 4v4 PvP antara Host ('HOST' / 'player') dan Guest ('GUEST' / 'ai').
 */
export function createPvpDuelState(
  hostCharIds,
  guestCharIds,
  hostName = 'Host',
  guestName = 'Guest',
  hostEquippedSkins = {},
  guestEquippedSkins = {}
) {
  const validHostIds =
    Array.isArray(hostCharIds) && hostCharIds.length >= 1
      ? hostCharIds.filter((id) => Boolean(getCharacterById(id))).slice(0, 4)
      : pickRandomDraftIds().playerIds;
  const validGuestIds =
    Array.isArray(guestCharIds) && guestCharIds.length >= 1
      ? guestCharIds.filter((id) => Boolean(getCharacterById(id))).slice(0, 4)
      : pickRandomDraftIds().aiIds;

  const hostUnits = validHostIds.map((id, idx) =>
    createUnitState(getCharacterById(id), 'player', idx, hostEquippedSkins)
  );
  const guestUnits = validGuestIds.map((id, idx) =>
    createUnitState(getCharacterById(id), 'ai', idx, guestEquippedSkins)
  );

  let deck = shuffleArray(buildActionDeck(2));
  let discardPile = [];

  const hostDraw = drawFromSharedDeck(deck, discardPile, HAND_LIMIT);
  deck = hostDraw.deck;
  discardPile = hostDraw.discardPile;

  const guestDraw = drawFromSharedDeck(deck, discardPile, HAND_LIMIT);
  deck = guestDraw.deck;
  discardPile = guestDraw.discardPile;

  const state = {
    mode: 'pvp',
    pvpTurnSide: 'player', // 'player' = HOST, 'ai' = GUEST
    activeTurn: 'HOST',
    hostName,
    guestName,
    turn: 1,
    phase: 'PLAYER_ACTION',
    winner: null,
    deck,
    discardPile,
    player: {
      units: hostUnits,
      hand: hostDraw.drawn,
      ap: MAX_AP_PER_TURN,
      maxAp: MAX_AP_PER_TURN,
      bonusApNextTurn: 0,
      apPenaltyNextTurn: 0,
      usedFirstBuffDiscount: false,
    },
    ai: {
      units: guestUnits,
      hand: guestDraw.drawn,
      ap: MAX_AP_PER_TURN,
      maxAp: MAX_AP_PER_TURN,
      bonusApNextTurn: 0,
      apPenaltyNextTurn: 0,
      usedFirstBuffDiscount: false,
    },
    logs: [
      {
        id: `log-pvp-init-${uidSuffix()}`,
        turn: 1,
        tone: 'system',
        text: `Duel PvP dimulai! ${hostName} vs ${guestName}. Giliran ${hostName} (3 AP).`,
      },
    ],
  };

  return syncCanonicalPvpFields(state);
}

/**
 * Akhiri giliran Host di PvP dan serahkan giliran taktis ke Guest ('GUEST').
 */
export function passPvpTurnToGuest(state) {
  const next = cloneState(state);
  next.pvpTurnSide = 'ai';
  next.activeTurn = 'GUEST';
  next.logs = appendLog(
    next.logs,
    next.turn,
    `${next.hostName || 'Host'} mengakhiri giliran. Giliran ${next.guestName || 'Guest'} (${next.ai.ap} AP).`,
    'system'
  );
  return syncCanonicalPvpFields(next);
}

/**
 * Pre-komputasi seluruh langkah fase Clash + End-Turn untuk disinkronkan di PvP.
 */
export function buildFullClashResolution(state) {
  let working = appendClashOrderLog(cloneState(state));
  working.phase = 'CLASH';
  const queue = buildClashQueue(working);
  const steps = [];

  for (const actorUid of queue) {
    if (working.phase === 'FINISHED') break;
    const actorBefore = findUnit(working, actorUid);
    if (!actorBefore || !actorBefore.alive) continue;

    const prevState = working;
    const clashRes = resolveSingleClashActor(prevState, actorUid);
    working = syncCanonicalPvpFields(clashRes.state);
    steps.push({
      actorUid,
      actorName: actorBefore.name,
      actorSpeed: getEffectiveSpeed(actorBefore),
      skipped: clashRes.skipped,
      events: clashRes.events,
      hostTeam: working.hostTeam,
      guestTeam: working.guestTeam,
    });
  }

  let endTurn = null;
  if (working.phase !== 'FINISHED') {
    const endRes = resolveEndTurnPhase(working);
    working = syncCanonicalPvpFields(endRes.state);
    endTurn = {
      events: endRes.events,
    };
  }

  return { steps, endTurn, finalState: working };
}

/**
 * Eksekutor Host-Authoritative untuk semua aksi PvP ('HOST' | 'GUEST').
 * Memastikan hanya Host yang memproses engine dan menghasilkan STATE_UPDATE canonical.
 */
export function executeHostAuthoritativeAction(currentState, actorRole, action) {
  if (!currentState || currentState.mode !== 'pvp') {
    return { ok: false, error: 'Bukan match PvP.' };
  }

  if (action?.type === 'REMATCH') {
    const hostTeam = currentState.hostTeam || currentState.player.units;
    const guestTeam = currentState.guestTeam || currentState.ai.units;
    const hostIds = hostTeam.map((u) => u.id);
    const guestIds = guestTeam.map((u) => u.id);
    const hostSkins = Object.fromEntries(
      hostTeam.filter((u) => u.skinId).map((u) => [u.id, u.skinId])
    );
    const guestSkins = Object.fromEntries(
      guestTeam.filter((u) => u.skinId).map((u) => [u.id, u.skinId])
    );
    const nextState = createPvpDuelState(
      hostIds,
      guestIds,
      currentState.hostName,
      currentState.guestName,
      hostSkins,
      guestSkins
    );
    return {
      ok: true,
      nextState,
      animation: { kind: 'REMATCH', actorRole },
    };
  }

  const activeTurn =
    currentState.activeTurn || (currentState.pvpTurnSide === 'ai' ? 'GUEST' : 'HOST');

  if (currentState.phase !== 'PLAYER_ACTION' || activeTurn !== actorRole) {
    return { ok: false, error: `Bukan giliran ${actorRole}.` };
  }

  const side = actorRole === 'HOST' ? 'player' : 'ai';

  if (action?.type === 'PLAY_CARD') {
    const hand = currentState[side].hand || [];
    const card =
      (typeof action.cardIndex === 'number' ? hand[action.cardIndex] : null) ||
      hand.find((c) => c.instanceId === action.cardInstanceId);

    if (!card) {
      return { ok: false, error: 'Kartu tidak ditemukan di tangan.' };
    }

    const targets = { ...(action.targets || {}) };
    if (action.targetId && !targets.targetUid) {
      targets.targetUid = action.targetId;
    }

    const res = playCard(currentState, side, card.instanceId, targets);
    if (!res.ok) return { ok: false, error: res.error };

    const nextState = syncCanonicalPvpFields(res.state);
    return {
      ok: true,
      nextState,
      animation: {
        kind: 'CARD',
        actorRole,
        cardEffectKey: card.effectKey,
        cardCategory: card.category,
        cardName: card.name,
        cardDesc: card.desc,
        events: res.events,
        chaosBanner: res.chaosBanner,
      },
    };
  }

  if (action?.type === 'USE_ULTIMATE') {
    const caster = findUnit(currentState, action.casterUid);
    if (!caster || caster.side !== side) {
      return { ok: false, error: 'Unit Ultimate tidak valid untuk giliran ini.' };
    }

    const targetUid = action.targetId ?? action.targetUid ?? null;
    const res = activateUltimate(currentState, caster.uid, targetUid);
    if (!res.ok) return { ok: false, error: res.error };

    const nextState = syncCanonicalPvpFields(res.state);
    return {
      ok: true,
      nextState,
      animation: {
        kind: 'ULTIMATE',
        actorRole,
        casterUnit: caster,
        events: res.events,
      },
    };
  }

  if (action?.type === 'END_TURN') {
    if (actorRole === 'HOST') {
      const nextState = passPvpTurnToGuest(currentState);
      return {
        ok: true,
        nextState,
        animation: {
          kind: 'PASS_TURN',
          actorRole: 'HOST',
        },
      };
    }

    // Guest selesai giliran -> jalankan Clash dan kembalikan activeTurn ke 'HOST'
    const resolution = buildFullClashResolution(currentState);
    return {
      ok: true,
      nextState: resolution.finalState,
      animation: {
        kind: 'CLASH_AND_END_TURN',
        actorRole: 'GUEST',
        clashSteps: resolution.steps,
        endTurnEvents: resolution.endTurn?.events || [],
      },
    };
  }

  return { ok: false, error: 'Aksi PvP tidak dikenal.' };
}
