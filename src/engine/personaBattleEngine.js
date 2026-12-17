import { AVAILABLE_CHARACTERS, ELEMENTS, getCharacterById } from '../data/characters.js';
import { resolveCharacterVisuals } from '../data/skins.js';

export const ELEMENT_WEAKNESS = {
  PUR: 'ABY', // Purity lemah terhadap Abyss
  ABY: 'PUR', // Abyss lemah terhadap Purity
  ARC: 'TEC', // Arcane lemah terhadap Tech
  TEC: 'ARC', // Tech lemah terhadap Arcane
};

export const MAX_PERSONA_AP = 6;
export const STARTING_PERSONA_AP = 4;

let seqCounter = 1;
const nextUid = (prefix = 'pb') => `${prefix}-${Date.now()}-${seqCounter++}`;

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

export function getUnitWeaknessElement(char) {
  if (!char) return 'ABY';
  return ELEMENT_WEAKNESS[char.element] || 'ABY';
}

export function createPersonaUnit(char, side, slotIdx, equippedSkins = {}, aiDifficulty = 'normal') {
  const visuals = side === 'player' ? resolveCharacterVisuals(char, equippedSkins) : resolveCharacterVisuals(char, {});
  const mult = side === 'ai' && aiDifficulty === 'hard' ? 1.15 : 1;
  const maxHp = Math.round(char.maxHp * mult);
  const atk = Math.round(char.baseAtk * mult);

  return {
    uid: `${side}-${char.id}-${slotIdx}`,
    id: char.id,
    side,
    slot: slotIdx,
    name: char.name,
    title: char.title,
    roleClass: char.roleClass || 'striker',
    element: char.element,
    weaknessElement: getUnitWeaknessElement(char),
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
    guarding: false,
    isDown: false,
    ultimateGauge: 0,
    batonPassStacks: 0,
    actedThisRound: false,
    alive: true,
  };
}

function cloneState(state) {
  return {
    ...state,
    playerUnits: state.playerUnits.map((u) => ({ ...u })),
    enemyUnits: state.enemyUnits.map((u) => ({ ...u })),
    turnQueue: [...state.turnQueue],
    logs: [...state.logs],
    batonUsedUids: [...(state.batonUsedUids || [])],
    enemyHitsInRound: { ...(state.enemyHitsInRound || {}) },
  };
}

function findUnit(state, uid) {
  return (
    state.playerUnits.find((u) => u.uid === uid) ||
    state.enemyUnits.find((u) => u.uid === uid) ||
    null
  );
}

function buildRoundTurnQueue(playerUnits, enemyUnits) {
  const alive = [...playerUnits, ...enemyUnits].filter((u) => u.alive);
  alive.sort((a, b) => {
    if (b.speed !== a.speed) return b.speed - a.speed;
    if (a.side !== b.side) return a.side === 'player' ? -1 : 1;
    return a.slot - b.slot;
  });
  return alive.map((u) => u.uid);
}

function pushLog(state, text, tone = 'system') {
  state.logs = [
    { id: nextUid('log'), round: state.round, tone, text },
    ...state.logs,
  ].slice(0, 60);
}

export function createPersonaBattleState(
  playerCharIds,
  aiDifficulty = 'normal',
  equippedSkins = {}
) {
  const validIds = Array.isArray(playerCharIds)
    ? playerCharIds.filter((id) => Boolean(getCharacterById(id))).slice(0, 4)
    : [];
  const finalPlayerIds =
    validIds.length >= 1
      ? validIds
      : AVAILABLE_CHARACTERS.slice(0, 4).map((c) => c.id);

  const enemyPool = shuffleArray(
    AVAILABLE_CHARACTERS.filter((c) => !finalPlayerIds.includes(c.id))
  );
  const enemyIds = (enemyPool.length >= 4 ? enemyPool : AVAILABLE_CHARACTERS)
    .slice(0, 4)
    .map((c) => c.id);

  const playerUnits = finalPlayerIds.map((id, idx) =>
    createPersonaUnit(getCharacterById(id), 'player', idx, equippedSkins, aiDifficulty)
  );
  const enemyUnits = enemyIds.map((id, idx) =>
    createPersonaUnit(getCharacterById(id), 'ai', idx, {}, aiDifficulty)
  );

  const queue = buildRoundTurnQueue(playerUnits, enemyUnits);
  const firstUid = queue[0] || null;
  const firstUnit = [...playerUnits, ...enemyUnits].find((u) => u.uid === firstUid);

  return {
    mode: 'astral_break',
    aiDifficulty,
    round: 1,
    phase: 'ACTIVE', // 'ACTIVE' | 'FINISHED'
    winner: null,
    playerAp: STARTING_PERSONA_AP,
    enemyAp: STARTING_PERSONA_AP,
    maxAp: MAX_PERSONA_AP,
    playerUnits,
    enemyUnits,
    turnQueue: queue.slice(1),
    activeUid: firstUid,
    oneMoreActive: false,
    batonUsedUids: [],
    enemyHitsInRound: {},
    logs: [
      {
        id: nextUid('log'),
        round: 1,
        tone: 'system',
        text: `Astral Break dimulai! Serang kelemahan elemen lawan untuk memicu WEAK!, DOWN!, 1 MORE!, dan All-Out Attack. Giliran pertama: ${firstUnit?.name || 'Unit'}.`,
      },
    ],
  };
}

export function canAllOutAttack(state) {
  if (!state || state.phase === 'FINISHED') return false;
  const actor = findUnit(state, state.activeUid);
  if (!actor || actor.side !== 'player' || !actor.alive) return false;
  const aliveEnemies = state.enemyUnits.filter((u) => u.alive);
  return aliveEnemies.length > 0 && aliveEnemies.every((u) => u.isDown);
}

export function getBatonPassCandidates(state) {
  if (!state || !state.oneMoreActive || state.phase === 'FINISHED') return [];
  const actor = findUnit(state, state.activeUid);
  if (!actor || actor.side !== 'player') return [];
  const usedSet = new Set([...(state.batonUsedUids || []), actor.uid]);
  return state.playerUnits.filter((u) => u.alive && !usedSet.has(u.uid));
}

export function getTurnOrderPreview(state) {
  if (!state || state.phase === 'FINISHED') return [];
  const orderedUids = [state.activeUid, ...(state.turnQueue || [])].filter(Boolean);
  const items = [];
  for (const uid of orderedUids) {
    const unit = findUnit(state, uid);
    if (unit && unit.alive) {
      items.push(unit);
    }
  }
  return items;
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
    pushLog(state, 'VICTORY! Seluruh musuh telah ditumbangkan di Astral Break.', 'system');
    return true;
  }
  if (!playerAlive) {
    state.phase = 'FINISHED';
    state.winner = 'ai';
    pushLog(state, 'DEFEAT! Seluruh unit pemain gugur.', 'system');
    return true;
  }
  return false;
}

function advanceTurn(state) {
  if (checkWinner(state)) return;

  // Bersihkan antrean dari unit yang sudah KO
  const queue = state.turnQueue.filter((uid) => {
    const u = findUnit(state, uid);
    return u && u.alive;
  });

  if (queue.length > 0) {
    const nextUid = queue.shift();
    const nextUnit = findUnit(state, nextUid);
    if (nextUnit) {
      nextUnit.guarding = false;
      nextUnit.isDown = false;
    }
    state.activeUid = nextUid;
    state.turnQueue = queue;
    state.oneMoreActive = false;
    state.batonUsedUids = [];
    return;
  }

  // Mulai ronde baru
  state.round += 1;
  state.playerAp = Math.min(state.maxAp, state.playerAp + 2);
  state.enemyAp = Math.min(state.maxAp, state.enemyAp + 2);
  state.enemyHitsInRound = {};
  state.oneMoreActive = false;
  state.batonUsedUids = [];

  for (const u of [...state.playerUnits, ...state.enemyUnits]) {
    if (!u.alive) continue;
    u.actedThisRound = false;
    u.batonPassStacks = 0;
    // Shield decay 25% antar ronde
    if (u.shield > 0) {
      u.shield = Math.floor(u.shield * 0.75);
    }
  }

  const freshQueue = buildRoundTurnQueue(state.playerUnits, state.enemyUnits);
  const nextUid = freshQueue.shift() || null;
  const firstUnit = findUnit(state, nextUid);
  if (firstUnit) {
    firstUnit.guarding = false;
    firstUnit.isDown = false;
  }
  state.activeUid = nextUid;
  state.turnQueue = freshQueue;
  pushLog(
    state,
    `Ronde ${state.round} dimulai (+2 AP untuk kedua kubu). Giliran: ${firstUnit?.name || '-'}.`,
    'system'
  );
}

function applyDamageToUnit(target, rawDamage) {
  let dmg = Math.max(1, Math.round(rawDamage));
  if (target.guarding) {
    dmg = Math.max(1, Math.round(dmg * 0.5));
  }
  if (target.isDown) {
    dmg = Math.max(1, Math.round(dmg * 1.25));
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
    target.isDown = false;
    target.guarding = false;
  }

  return { hpDamage: dmg, shieldBlocked };
}

function addUnitShield(unit, rawAmount) {
  const cap = unit.maxHp;
  const next = Math.min(cap, unit.shield + Math.round(rawAmount));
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

/**
 * Eksekusi aksi unit aktif: 'ATTACK' | 'SKILL' | 'GUARD' | 'ULTIMATE'
 */
export function performPersonaAction(state, { actionType, targetUid = null }) {
  if (!state || state.phase === 'FINISHED') {
    return { ok: false, error: 'Pertempuran sudah selesai.' };
  }

  const next = cloneState(state);
  const actor = findUnit(next, next.activeUid);
  if (!actor || !actor.alive) {
    return { ok: false, error: 'Unit aktif tidak valid.' };
  }

  const isPlayer = actor.side === 'player';
  const allies = isPlayer ? next.playerUnits : next.enemyUnits;
  const enemies = isPlayer ? next.enemyUnits : next.playerUnits;
  const aliveEnemies = enemies.filter((u) => u.alive);
  const aliveAllies = allies.filter((u) => u.alive);
  const batonMult = 1 + (actor.batonPassStacks || 0) * 0.2;
  const events = [];

  if (actionType === 'GUARD') {
    actor.guarding = true;
    const regen = healUnit(actor, actor.maxHp * 0.08);
    if (isPlayer) {
      next.playerAp = Math.min(next.maxAp, next.playerAp + 1);
    } else {
      next.enemyAp = Math.min(next.maxAp, next.enemyAp + 1);
    }
    actor.ultimateGauge = clamp(actor.ultimateGauge + 15, 0, 100);
    events.push({ uid: actor.uid, type: 'guard', label: 'GUARD (-50% DMG)' });
    if (regen > 0) events.push({ uid: actor.uid, type: 'heal', label: `+${regen} HP` });
    pushLog(
      next,
      `${actor.name} mengambil posisi Guard (-50% DMG, +${regen} HP, +1 AP).`,
      'buff'
    );
    actor.actedThisRound = true;
    actor.batonPassStacks = 0;
    advanceTurn(next);
    return { ok: true, state: next, events, sfx: 'shield_buff', triggeredOneMore: false };
  }

  if (actionType === 'ATTACK') {
    const target = enemies.find((u) => u.uid === targetUid && u.alive) || aliveEnemies[0];
    if (!target) return { ok: false, error: 'Target tidak valid.' };

    const raw = actor.atk * 1.0 * batonMult;
    const wasDown = target.isDown;
    const { hpDamage, shieldBlocked } = applyDamageToUnit(target, raw);
    actor.ultimateGauge = clamp(actor.ultimateGauge + 20, 0, 100);
    target.ultimateGauge = clamp(target.ultimateGauge + 10, 0, 100);
    if (isPlayer) {
      next.playerAp = Math.min(next.maxAp, next.playerAp + 1);
    } else {
      next.enemyAp = Math.min(next.maxAp, next.enemyAp + 1);
      next.enemyHitsInRound[target.uid] = (next.enemyHitsInRound[target.uid] || 0) + 1;
    }

    events.push({
      uid: target.uid,
      type: 'damage',
      label: `-${hpDamage}${shieldBlocked > 0 ? ` (${shieldBlocked} SHD)` : ''}${wasDown ? ' DOWN!' : ''}`,
    });
    pushLog(
      next,
      `${actor.name} menyerang ${target.name} sebesar ${hpDamage} damage (+1 AP).`,
      isPlayer ? 'clash' : 'debuff'
    );

    actor.actedThisRound = true;
    actor.batonPassStacks = 0;
    advanceTurn(next);
    return { ok: true, state: next, events, sfx: 'attack_slash', triggeredOneMore: false };
  }

  if (actionType === 'SKILL') {
    const apPool = isPlayer ? next.playerAp : next.enemyAp;
    if (apPool < 1) {
      return { ok: false, error: 'Astral Energy (AP) tidak cukup (butuh 1 AP).' };
    }
    const target = enemies.find((u) => u.uid === targetUid && u.alive) || aliveEnemies[0];
    if (!target) return { ok: false, error: 'Target tidak valid.' };

    if (isPlayer) next.playerAp -= 1;
    else next.enemyAp -= 1;

    const scale =
      actor.roleClass === 'striker'
        ? 1.55
        : actor.roleClass === 'tactician'
          ? 1.35
          : 1.3;
    const raw = actor.atk * scale * batonMult;
    const hitsWeakness = target.element && actor.element === target.weaknessElement;
    const knockedDownNow = hitsWeakness && !target.guarding && !target.isDown;
    if (hitsWeakness && !target.guarding) {
      target.isDown = true;
    }

    const { hpDamage, shieldBlocked } = applyDamageToUnit(target, raw);
    actor.ultimateGauge = clamp(
      actor.ultimateGauge + (actor.roleClass === 'tactician' ? 32 : 24),
      0,
      100
    );
    target.ultimateGauge = clamp(target.ultimateGauge + 12, 0, 100);
    if (!isPlayer) {
      next.enemyHitsInRound[target.uid] = (next.enemyHitsInRound[target.uid] || 0) + 1;
    }

    events.push({
      uid: target.uid,
      type: hitsWeakness ? 'weak' : 'damage',
      label: `${hitsWeakness && !target.guarding ? 'WEAK! ' : ''}-${hpDamage}${shieldBlocked > 0 ? ` (${shieldBlocked} SHD)` : ''}`,
    });

    // Bonus peran Skill
    if (actor.roleClass === 'vanguard') {
      const shd = addUnitShield(actor, actor.maxHp * 0.14);
      if (shd > 0) events.push({ uid: actor.uid, type: 'shield', label: `+${shd} SHD` });
    } else if (actor.roleClass === 'support') {
      const lowest = [...aliveAllies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (lowest) {
        const h = healUnit(lowest, lowest.maxHp * 0.14 * batonMult);
        if (h > 0) events.push({ uid: lowest.uid, type: 'heal', label: `+${h} HP` });
      }
    }

    const elName = ELEMENTS[actor.element]?.name || actor.element;
    pushLog(
      next,
      `${actor.name} memakai Skill [${elName}] ke ${target.name} (${hpDamage} damage)${
        hitsWeakness && !target.guarding
          ? knockedDownNow
            ? ' — WEAK! Target DOWN & 1 MORE!'
            : ' — WEAK!'
          : ''
      }.`,
      hitsWeakness ? 'ultimate' : isPlayer ? 'clash' : 'debuff'
    );

    actor.actedThisRound = true;
    actor.batonPassStacks = 0;

    if (checkWinner(next)) {
      return { ok: true, state: next, events, sfx: 'skill_cast', triggeredOneMore: false };
    }

    if (knockedDownNow && target.alive) {
      next.oneMoreActive = true;
      return { ok: true, state: next, events, sfx: 'skill_cast', triggeredOneMore: true };
    }

    advanceTurn(next);
    return { ok: true, state: next, events, sfx: 'skill_cast', triggeredOneMore: false };
  }

  if (actionType === 'ULTIMATE') {
    if (actor.ultimateGauge < 100) {
      return { ok: false, error: 'Ultimate Gauge belum penuh (100%).' };
    }

    actor.ultimateGauge = 0;
    const ultType = actor.ultimate?.targetType || 'single_enemy';
    let anyKnockdown = false;

    if (ultType === 'all_allies') {
      for (const ally of aliveAllies) {
        const h = healUnit(ally, ally.maxHp * 0.28 * batonMult);
        const s = addUnitShield(ally, ally.maxHp * 0.22);
        if (h > 0) events.push({ uid: ally.uid, type: 'heal', label: `+${h} HP` });
        else if (s > 0) events.push({ uid: ally.uid, type: 'shield', label: `+${s} SHD` });
      }
      pushLog(
        next,
        `[ULTIMATE] ${actor.name} melancarkan ${actor.ultimate?.name}: pemulihan & Shield untuk seluruh tim!`,
        'ultimate'
      );
    } else if (ultType === 'all_enemies') {
      for (const enemy of aliveEnemies) {
        const weak = actor.element === enemy.weaknessElement && !enemy.guarding;
        if (weak && !enemy.isDown) anyKnockdown = true;
        if (weak) enemy.isDown = true;
        const { hpDamage } = applyDamageToUnit(enemy, actor.atk * 1.45 * batonMult);
        events.push({
          uid: enemy.uid,
          type: weak ? 'weak' : 'damage',
          label: `${weak ? 'WEAK! ' : ''}-${hpDamage}`,
        });
      }
      pushLog(
        next,
        `[ULTIMATE] ${actor.name} mengaktifkan ${actor.ultimate?.name} ke seluruh musuh!`,
        'ultimate'
      );
    } else {
      const target =
        ultType === 'lowest_enemy'
          ? [...aliveEnemies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]
          : enemies.find((u) => u.uid === targetUid && u.alive) || aliveEnemies[0];
      if (!target) return { ok: false, error: 'Target tidak valid.' };

      const weak = actor.element === target.weaknessElement && !target.guarding;
      if (weak && !target.isDown && target.hp > 0) anyKnockdown = true;
      if (weak) target.isDown = true;

      // Penetrasi Shield untuk attacker / halvanhelev / hollow purple / sword of extermination
      const shieldStolen = target.shield;
      if (
        actor.id === 'mahoraga' ||
        actor.id === 'tohka' ||
        actor.id === 'gojo'
      ) {
        target.shield = 0;
        if (actor.id === 'mahoraga' && shieldStolen > 0) {
          addUnitShield(actor, shieldStolen);
          aliveAllies
            .filter((u) => u.uid !== actor.uid)
            .forEach((ally) => addUnitShield(ally, shieldStolen * 0.35));
        }
      }

      const { hpDamage } = applyDamageToUnit(target, actor.atk * 2.05 * batonMult);
      events.push({
        uid: target.uid,
        type: weak ? 'weak' : 'damage',
        label: `${weak ? 'WEAK! ' : ''}-${hpDamage}`,
      });
      pushLog(
        next,
        `[ULTIMATE] ${actor.name} melancarkan ${actor.ultimate?.name} ke ${target.name} (${hpDamage} damage)!`,
        'ultimate'
      );
      if (actor.id === 'mio') {
        aliveAllies.forEach((ally) => healUnit(ally, ally.maxHp * 0.2));
      }
      if (actor.id === 'origami') {
        aliveAllies.forEach((ally) => addUnitShield(ally, 320));
      }
      if (!target.alive) anyKnockdown = false;
    }

    actor.actedThisRound = true;
    actor.batonPassStacks = 0;

    if (checkWinner(next)) {
      return { ok: true, state: next, events, sfx: 'ultimate_cutin', triggeredOneMore: false };
    }

    if (anyKnockdown && aliveEnemies.some((e) => e.alive && e.isDown)) {
      next.oneMoreActive = true;
      return { ok: true, state: next, events, sfx: 'ultimate_cutin', triggeredOneMore: true };
    }

    advanceTurn(next);
    return { ok: true, state: next, events, sfx: 'ultimate_cutin', triggeredOneMore: false };
  }

  return { ok: false, error: 'Aksi tidak dikenali.' };
}

/**
 * Baton Pass saat 1 MORE! aktif ke rekan tim yang masih hidup & belum menerima pass.
 */
export function performBatonPass(state, recipientUid) {
  if (!state || !state.oneMoreActive || state.phase === 'FINISHED') {
    return { ok: false, error: 'Baton Pass hanya tersedia saat 1 MORE! aktif.' };
  }

  const next = cloneState(state);
  const actor = findUnit(next, next.activeUid);
  const recipient = next.playerUnits.find((u) => u.uid === recipientUid && u.alive);
  if (!actor || !recipient || recipient.uid === actor.uid) {
    return { ok: false, error: 'Penerima Baton Pass tidak valid.' };
  }
  if ((next.batonUsedUids || []).includes(recipient.uid)) {
    return { ok: false, error: `${recipient.name} sudah menerima Baton Pass pada rantai ini.` };
  }

  next.batonUsedUids = Array.from(new Set([...(next.batonUsedUids || []), actor.uid]));
  recipient.batonPassStacks = Math.min(2, (actor.batonPassStacks || 0) + 1);
  recipient.guarding = false;
  next.activeUid = recipient.uid;
  next.oneMoreActive = false;

  // Beri +1 AP bonus ringan jika giliran ter-pass agar penerima selalu leluasa bertindak
  next.playerAp = Math.min(next.maxAp, next.playerAp + 1);
  pushLog(
    next,
    `BATON PASS! ${actor.name} menyerahkan momentum ke ${recipient.name} (+${recipient.batonPassStacks * 20}% DMG/Heal, +1 AP)!`,
    'buff'
  );

  return {
    ok: true,
    state: next,
    events: [{ uid: recipient.uid, type: 'buff', label: `BATON +${recipient.batonPassStacks * 20}%` }],
  };
}

/**
 * Eksekusi ALL-OUT ATTACK saat seluruh musuh hidup berstatus DOWN!
 */
export function performAllOutAttack(state) {
  if (!canAllOutAttack(state)) {
    return { ok: false, error: 'Semua musuh hidup harus berstatus DOWN untuk All-Out Attack.' };
  }

  const next = cloneState(state);
  const alivePlayers = next.playerUnits.filter((u) => u.alive);
  const aliveEnemies = next.enemyUnits.filter((u) => u.alive);
  const totalTeamAtk = alivePlayers.reduce((sum, u) => sum + u.atk, 0);
  const rawPerEnemy = Math.max(460, Math.round(totalTeamAtk * 0.62));
  const events = [];

  for (const enemy of aliveEnemies) {
    const { hpDamage } = applyDamageToUnit(enemy, rawPerEnemy);
    enemy.isDown = false;
    events.push({ uid: enemy.uid, type: 'weak', label: `ALL-OUT -${hpDamage}` });
  }

  for (const ally of alivePlayers) {
    ally.ultimateGauge = clamp(ally.ultimateGauge + 25, 0, 100);
    ally.batonPassStacks = 0;
  }

  pushLog(
    next,
    `ALL-OUT ATTACK!! Serangan gabungan ${alivePlayers.length} operatif menghantam seluruh musuh (${rawPerEnemy} base AoE)!`,
    'ultimate'
  );

  if (checkWinner(next)) {
    return { ok: true, state: next, events, sfx: 'all_out_attack' };
  }

  advanceTurn(next);
  return { ok: true, state: next, events, sfx: 'all_out_attack' };
}

/**
 * AI Taktis Astral Break:
 * - Menyerang kelemahan tim pemain secara terukur (60% prioritas pada unit lemah elemen)
 * - Membatasi focus-fire di Round 1–2 (maksimal 2 hit pada target yang sama)
 */
export function planPersonaAiAction(state) {
  if (!state || state.phase === 'FINISHED') return null;
  const actor = findUnit(state, state.activeUid);
  if (!actor || actor.side !== 'ai' || !actor.alive) return null;

  const alivePlayers = state.playerUnits.filter((u) => u.alive);
  if (alivePlayers.length === 0) return null;

  // Anti-focus fire di R1-R2
  let pool = alivePlayers;
  if (state.round <= 2 && alivePlayers.length > 1) {
    const capped = alivePlayers.filter((u) => (state.enemyHitsInRound?.[u.uid] || 0) < 2);
    if (capped.length > 0) pool = capped;
  }

  if (actor.ultimateGauge >= 100) {
    const weakTarget = pool.find((u) => actor.element === u.weaknessElement && !u.guarding);
    const chosen = weakTarget || pool[Math.floor(Math.random() * pool.length)];
    return { actionType: 'ULTIMATE', targetUid: chosen.uid };
  }

  if (actor.hp / actor.maxHp < 0.28 && state.enemyAp === 0) {
    return { actionType: 'GUARD', targetUid: null };
  }

  if (state.enemyAp >= 1) {
    const weakCandidates = pool.filter(
      (u) => actor.element === u.weaknessElement && !u.guarding && !u.isDown
    );
    if (weakCandidates.length > 0 && Math.random() < 0.7) {
      const pick = weakCandidates[Math.floor(Math.random() * weakCandidates.length)];
      return { actionType: 'SKILL', targetUid: pick.uid };
    }
    if (Math.random() < 0.55) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      return { actionType: 'SKILL', targetUid: pick.uid };
    }
  }

  const fallbackTarget = pool[Math.floor(Math.random() * pool.length)];
  return { actionType: 'ATTACK', targetUid: fallbackTarget.uid };
}
