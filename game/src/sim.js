// WAGGLEDANCE simulation: hex board, priced abilities, forecast math,
// pheromone trails, smoke, waggle marks, nectar race, morale, permadeath.
// Pure state transitions; render.js only draws what is here.

import { BOARD_W, BOARD_H, MAP_TURNS, NECTAR_GOAL, TERRAIN_BY_ID, CLASSES,
  CLASS_BY_ID, FOES, FOE_BY_ID, BOSSES, BOSS_BY_ID, MAPS, RELICS } from './data.js';

export function auditCounts() {
  return {
    classes: CLASSES.length,
    abilities: CLASSES.reduce((n, c) => n + c.abilities.length, 0),
    foes: FOES.length, bosses: BOSSES.length, maps: MAPS.length,
    terrains: Object.keys(TERRAIN_BY_ID).length, relics: RELICS.length,
    hexes: BOARD_W * BOARD_H,
  };
}

// Deterministic RNG so screenshots and replays match the printed rolls.
export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export const key = (x, y) => x + ',' + y;
export function hexDist(a, b) {
  // offset coordinates, odd rows shifted right
  const ax = a.x - ((a.y - (a.y & 1)) >> 1), az = a.y, ay = -ax - az;
  const bx = b.x - ((b.y - (b.y & 1)) >> 1), bz = b.y, by = -bx - bz;
  return Math.max(Math.abs(ax - bx), Math.abs(ay - by), Math.abs(az - bz));
}
export function neighbours(x, y) {
  const odd = y & 1;
  const d = odd ? [[1,0],[-1,0],[1,-1],[0,-1],[1,1],[0,1]]
                : [[1,0],[-1,0],[0,-1],[-1,-1],[0,1],[-1,1]];
  return d.map(([dx, dy]) => ({ x: x + dx, y: y + dy }))
    .filter((p) => p.x >= 0 && p.y >= 0 && p.x < BOARD_W && p.y < BOARD_H);
}

const TERRAIN_LAYOUT = [
  'flower flower clover earth wind flower thorn flower pool flower earth flower',
  'clover earth flower smoke earth clover earth flower wax flower clover earth',
  'earth flower thorn earth flower smoke flower earth comb flower water clover',
  'flower wax earth flower gate gate smoke thorn flower earth flower pool',
  'pool flower earth clover gate queen egg smoke earth flower thorn flower',
  'earth clover flower smoke gate egg earth flower wax clover earth flower',
  'flower earth water flower earth smoke clover thorn flower scorch earth clover',
  'clover flower earth wind flower earth smoke flower earth flower wax earth',
  'flower pool clover earth flower wind earth clover flower earth flower flower',
];

export function buildBoard(mapIndex) {
  const shift = mapIndex % 3;
  const board = [];
  for (let y = 0; y < BOARD_H; y++) {
    const row = TERRAIN_LAYOUT[y].split(' ');
    for (let x = 0; x < BOARD_W; x++) {
      board.push({ x, y, terrain: row[(x + shift * ((y % 2) + 1)) % BOARD_W] });
    }
  }
  return board;
}

let nextId = 1;
function bee(classId, x, y, name) {
  const c = CLASS_BY_ID[classId];
  return { id: nextId++, side: 'bee', kind: classId, name: name || c.name,
    hp: c.hp, maxHp: c.hp, x, y, ap: 2, moveLeft: c.move, shield: 0,
    acted: false, dead: false, wound: 0, perk: '' };
}
function foe(foeId, x, y) {
  const f = FOE_BY_ID[foeId];
  return { id: nextId++, side: 'foe', kind: foeId, name: f.name, hp: f.hp,
    maxHp: f.hp, x, y, ap: 2, moveLeft: f.move, shield: 0, acted: false,
    dead: false, calm: 0, venom: 0, intent: f.intent };
}
function boss(bossId, x, y) {
  const b = BOSS_BY_ID[bossId];
  return { id: nextId++, side: 'foe', kind: bossId, boss: true, name: b.name,
    hp: b.hp, maxHp: b.hp, x, y, ap: 2, moveLeft: b.move, shield: 0,
    acted: false, dead: false, calm: 0, venom: 0, intent: b.intent };
}

export function newGame(mapIndex = 0, seed = 1407) {
  nextId = 1;
  const map = MAPS[mapIndex];
  const state = {
    mapIndex, map, board: buildBoard(mapIndex), rng: makeRng(seed),
    turn: 1, maxTurns: MAP_TURNS, nectar: 12, vespaNectar: 8,
    goal: NECTAR_GOAL, morale: 5, smokeWallX: -1, smokeWallTurn: 10,
    trail: new Map(), marked: null, log: [], units: [], over: null,
    relics: [], stars: {}, selectedId: null, abilityIndex: 0,
    deadBees: 0, kills: 0,
  };
  const roster = ['stinger', 'scout', 'smoker', 'nurse', 'guard', 'dancer', 'forager', 'champion'];
  roster.forEach((c, i) => state.units.push(bee(c, 1 + (i % 2), 1 + i)));
  map.foes.forEach((f, i) => state.units.push(foe(f, 8 + (i % 3), 1 + i * 2)));
  state.units.push(boss(map.boss, 9, 4));
  log(state, map.name + ': race Vespa to ' + state.goal + ' nectar in ' + MAP_TURNS + ' turns.');
  log(state, 'Sting kills its bee. Smoke calms hornets and blinds your own hit.');
  return state;
}

export function log(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}
export const tileAt = (state, x, y) => state.board[y * BOARD_W + x];
export const unitAt = (state, x, y) =>
  state.units.find((u) => !u.dead && u.x === x && u.y === y);
export const byId = (state, id) => state.units.find((u) => u.id === id);
export const bees = (state) => state.units.filter((u) => u.side === 'bee' && !u.dead);
export const foesAlive = (state) => state.units.filter((u) => u.side === 'foe' && !u.dead);
export const bossUnit = (state) => state.units.find((u) => u.boss && !u.dead);

// The exact cover state: turn 7, the smoke-vs-sting fork, all numbers live.
export function coverState() {
  const s = newGame(0, 1407);
  s.turn = 7; s.nectar = 34; s.vespaNectar = 29; s.morale = 4;
  s.smokeWallX = 0; s.smokeWallTurn = 10;
  const place = (kind, x, y, hp) => {
    const u = s.units.find((v) => v.kind === kind);
    u.x = x; u.y = y; if (hp) u.hp = hp; return u;
  };
  const stinger = place('stinger', 6, 4, 12);
  place('dancer', 4, 5, 8); place('smoker', 5, 6, 13);
  place('guard', 5, 3, 14); place('forager', 3, 4, 11);
  place('nurse', 3, 6, 9); place('scout', 5, 2, 10);
  place('champion', 4, 3, 13);
  // Gate hornet at 9 HP in smoke drift, stinger on trail + downwind of it.
  tileAt(s, 7, 4).terrain = 'smoke';
  tileAt(s, 6, 4).terrain = 'wind';
  const hornets = s.units.filter((u) => u.kind === 'hornet');
  hornets[0].x = 7; hornets[0].y = 4; hornets[0].hp = 9;
  if (hornets[1]) { hornets[1].x = 7; hornets[1].y = 3; hornets[1].hp = 7; }
  const wasp = s.units.find((u) => u.kind === 'wasp');
  wasp.x = 8; wasp.y = 5; wasp.hp = 8;
  const ant = s.units.find((u) => u.kind === 'ant');
  ant.x = 8; ant.y = 3; ant.hp = 7;
  const vespa = bossUnit(s);
  vespa.x = 9; vespa.y = 4; vespa.hp = 28;
  // Pheromone trail from dancer to stinger.
  [[4,5],[5,5],[5,4],[6,4]].forEach(([x, y]) => s.trail.set(key(x, y), 3));
  s.selectedId = stinger.id; s.abilityIndex = 0;
  s.log = [
    'T6 Dancer laid trail: +15 hit along gold hexes.',
    'T6 Vespa laid egg on gate hex (6,3).',
    'T7 Smoke wall reaches hive TURN 10.',
    'T7 Nectar race 34/60 — Vespa 29/60.',
  ];
  return s;
}

export function midBattleState() {
  const s = coverState();
  s.turn = 8; s.nectar = 41; s.vespaNectar = 37; s.smokeWallX = 1;
  // A bald hornet breaks the trail: the interconnection line, live in log.
  s.trail.delete(key(5, 4)); s.trail.delete(key(6, 4));
  const wasp = s.units.find((u) => u.kind === 'wasp');
  wasp.x = 5; wasp.y = 4;
  s.log = [
    'T8 Smoke wall column 2: hive falls TURN 10.',
    'T8 Forager banked +6 nectar on pool hex.',
    'T8 Bald Hornet intent: break pheromone trail.',
    'TRAIL BROKEN — 3 bees lose +15 hit.',
  ];
  const smoker = s.units.find((u) => u.kind === 'smoker');
  s.selectedId = smoker.id; s.abilityIndex = 0;
  return s;
}

export function bossPhaseState() {
  const s = coverState();
  s.turn = 10; s.nectar = 52; s.vespaNectar = 49; s.smokeWallX = 3;
  const vespa = bossUnit(s);
  vespa.hp = 15; // <= 50% of 34: phase 2
  vespa.intent = BOSS_BY_ID.vespa.phase2;
  const champ = s.units.find((u) => u.kind === 'champion');
  champ.x = 8; champ.y = 4; champ.hp = 11;
  s.selectedId = champ.id; s.abilityIndex = 0;
  s.log = [
    'T10 VESPA PHASE 2 at 15/34 HP.',
    'T10 Intent: lays 3 eggs, +3 dmg.',
    'T10 Race 52/60 — Vespa 49/60, 2 turns left.',
    'T10 Royal Sting forecast: no bee dies.',
  ];
  return s;
}

// Forecast: every modifier signed and printed, counter and tempo included.
export function forecast(state, attacker, ability, target) {
  const mods = [['base', 70]];
  const aTile = tileAt(state, attacker.x, attacker.y);
  const tTile = tileAt(state, target.x, target.y);
  if (state.trail.has(key(attacker.x, attacker.y))) mods.push(['pheromone trail', 15]);
  if (aTile.terrain === 'wind' || attacker.x < target.x) mods.push(['downwind', 10]);
  if (tTile.terrain === 'smoke') mods.push(['smoke', -10]);
  if (state.marked === key(target.x, target.y)) mods.push(['waggle mark', 15]);
  const cover = TERRAIN_BY_ID[tTile.terrain].cover;
  if (cover) mods.push([TERRAIN_BY_ID[tTile.terrain].name + ' cover', -cover]);
  if (attacker.side === 'bee' && state.morale === 0) mods.push(['morale 0: acts last', -10]);
  const hit = Math.max(5, Math.min(98, mods.reduce((n, m) => n + m[1], 0)));
  const lo = Math.max(1, ability.power - 1), hi = ability.power + 2;
  const counter = target.dead ? 0 : (target.boss ? BOSS_BY_ID[target.kind].dmg
    : FOE_BY_ID[target.kind] ? FOE_BY_ID[target.kind].dmg : 4);
  const kills = hi >= target.hp;
  return { hit, mods, lo, hi, counter, kills,
    text: 'HIT ' + hit + '% = ' + mods.map((m, i) =>
      (i === 0 ? m[0] + ' ' + m[1] : (m[1] >= 0 ? '+' : '') + m[1] + ' ' + m[0])).join(' ')
      + ' · DMG ' + lo + '–' + hi + ' → HP ' + target.hp + '→'
      + Math.max(0, target.hp - hi) + (kills ? ' KILL' : '')
      + ' · COUNTER ' + counter + ' if it survives · acts 2 later'
      + (ability.kind === 'sting' ? ' · stinger dies either way' : '') };
}

export function reachable(state, unit) {
  const seen = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    const cur = queue.shift();
    for (const n of neighbours(cur.x, cur.y)) {
      const t = TERRAIN_BY_ID[tileAt(state, n.x, n.y).terrain];
      const cost = cur.cost + t.move + (state.trail.has(key(n.x, n.y)) ? -0 : 0);
      if (t.move >= 99 || cost > unit.moveLeft) continue;
      if (unitAt(state, n.x, n.y)) continue;
      if (seen.has(key(n.x, n.y)) && seen.get(key(n.x, n.y)) <= cost) continue;
      seen.set(key(n.x, n.y), cost);
      queue.push({ x: n.x, y: n.y, cost });
    }
  }
  seen.delete(key(unit.x, unit.y));
  return seen;
}

export function moveUnit(state, unit, x, y) {
  const reach = reachable(state, unit);
  const cost = reach.get(key(x, y));
  if (cost === undefined) return false;
  unit.x = x; unit.y = y; unit.moveLeft -= cost;
  const t = tileAt(state, x, y).terrain;
  if (t === 'thorn') { unit.hp -= 1; log(state, unit.name + ' thorn hedge: -1 HP.'); }
  if (t === 'flower' || t === 'pool') {
    const gain = t === 'pool' ? 5 : 3;
    state.nectar += gain;
    log(state, unit.name + ' foraged +' + gain + ' nectar (' + state.nectar + '/' + state.goal + ').');
  }
  if (state.trail.has(key(x, y))) unit.moveLeft += 1;
  checkEnd(state);
  return true;
}

function damage(state, target, amount, sourceName) {
  const blocked = Math.min(target.shield, amount);
  target.shield -= blocked;
  target.hp -= amount - blocked;
  if (target.hp <= 0 && !target.dead) {
    target.dead = true; target.hp = 0;
    if (target.side === 'bee') { state.deadBees++; state.morale = Math.max(0, state.morale - 1); }
    else state.kills++;
    log(state, target.name + ' dies' + (sourceName ? ' to ' + sourceName : '') + '.');
  }
}

export function resolveAbility(state, unit, ability, target) {
  if (unit.ap < ability.ap) return 'not enough AP';
  if (ability.kind === 'sting' && tileAt(state, unit.x, unit.y).terrain === 'smoke')
    return 'smoked bees cannot sting';
  unit.ap -= ability.ap;
  const roll = state.rng();
  switch (ability.kind) {
    case 'sting': case 'dmg': case 'venom': case 'push': {
      if (!target) return 'pick a foe';
      const f = forecast(state, unit, ability, target);
      if (roll * 100 < f.hit) {
        const dmg = f.lo + Math.floor(state.rng() * (f.hi - f.lo + 1));
        log(state, unit.name + ' ' + ability.name + ': roll ' + Math.round(roll * 100)
          + ' vs ' + f.hit + '% HIT, ' + dmg + ' dmg.');
        damage(state, target, dmg, ability.name);
        if (ability.kind === 'venom') target.venom += 2;
        if (ability.kind === 'push' && !target.dead) {
          const dx = Math.sign(target.x - unit.x), dy = Math.sign(target.y - unit.y);
          const nx = target.x + dx, ny = target.y + dy;
          if (nx >= 0 && ny >= 0 && nx < BOARD_W && ny < BOARD_H && !unitAt(state, nx, ny)) {
            target.x = nx; target.y = ny;
            log(state, target.name + ' pushed to (' + nx + ',' + ny + ').');
          }
        }
        if (!target.dead && hexDist(unit, target) <= 1 && f.counter) {
          damage(state, unit, f.counter, target.name + ' counter');
          log(state, 'Counter: ' + target.name + ' hits back ' + f.counter + '.');
        }
      } else {
        log(state, unit.name + ' ' + ability.name + ': roll ' + Math.round(roll * 100)
          + ' vs ' + f.hit + '% MISS.');
      }
      if (ability.kind === 'sting') {
        unit.dead = true; unit.hp = 0; state.deadBees++;
        state.morale = Math.max(0, state.morale - 1);
        log(state, 'Stinger dies. Morale ' + state.morale + '. Permadeath, roster shrinks.');
      }
      break;
    }
    case 'heal': if (target) { target.hp = Math.min(target.maxHp, target.hp + ability.power);
      state.nectar -= 3; log(state, unit.name + ' heals ' + target.name + ' +' + ability.power + ' (3 nectar).'); } break;
    case 'shield': { const t = target || unit; t.shield += 8; state.nectar -= 2;
      log(state, t.name + ' shielded: block ' + t.shield + '.'); } break;
    case 'smoke': {
      state.nectar -= ability.name === 'Smoke Gate' ? 6 : 3;
      let calmed = 0;
      for (const u of foesAlive(state)) {
        if (hexDist(unit, u) <= ability.range + 1) { u.calm = 1; calmed++; }
      }
      const tx = target ? target.x : unit.x + 2, ty = target ? target.y : unit.y;
      if (tx < BOARD_W) tileAt(state, tx, ty).terrain = 'smoke';
      log(state, unit.name + ' ' + ability.name + ': calmed ' + calmed
        + ' foes, nectar drift lost (race ' + state.nectar + '/' + state.goal + ').');
      break;
    }
    case 'calm': if (target) { target.calm = 1; state.nectar -= 2;
      log(state, target.name + ' calmed: skips its intent.'); } break;
    case 'clear': tileAt(state, unit.x, unit.y).terrain = 'earth';
      log(state, unit.name + ' clears smoke: sting legal again.'); break;
    case 'trail': for (let i = 0; i < 4; i++) {
        const x = Math.min(BOARD_W - 1, unit.x + i);
        state.trail.set(key(x, unit.y), 3);
      } log(state, unit.name + ' lays pheromone trail: +15 hit, +1 move along it.'); break;
    case 'waggle': case 'mark': {
      const tx = target ? target.x : unit.x + 3, ty = target ? target.y : unit.y;
      state.marked = key(tx, ty);
      log(state, unit.name + ' waggle-marks (' + tx + ',' + ty + '): all bees +15 hit there.');
      const b = bossUnit(state);
      if (b) { b.x = Math.min(BOARD_W - 1, b.x + 1);
        log(state, 'Vespa read the dance and repositions. Priced information.'); }
      break;
    }
    case 'forage': { const t = tileAt(state, unit.x, unit.y).terrain;
      const gain = t === 'pool' ? 8 : t === 'flower' ? 6 : 2;
      state.nectar += gain; log(state, unit.name + ' deep forage +' + gain + ' nectar.'); } break;
    case 'haul': state.nectar += 4; log(state, unit.name + ' hauls home: +4 nectar banked.'); break;
    case 'morale': state.morale = Math.min(8, state.morale + 2); state.nectar -= 3;
      log(state, unit.name + ' rallies: morale ' + state.morale + '.'); break;
    case 'haste': bees(state).forEach((b) => { b.moveLeft += 2; }); state.nectar -= 2;
      log(state, unit.name + ': all bees +2 move.'); break;
    case 'buff': state.morale = Math.min(8, state.morale + 1); state.nectar -= 3;
      log(state, unit.name + ' alarm pheromone: hive alert, morale ' + state.morale + '.'); break;
    case 'order': if (target) { target.ap += 1; state.nectar -= 2;
      log(state, unit.name + ' orders ' + target.name + ': +1 AP.'); } break;
    case 'taunt': log(state, unit.name + ' challenges: foes target the Herald.'); break;
    case 'trap': state.trail.set(key(unit.x, unit.y), 9);
      log(state, unit.name + ' sets propolis trap on its hex.'); break;
    default: log(state, unit.name + ' uses ' + ability.name + '.');
  }
  state.nectar = Math.max(0, state.nectar);
  checkEnd(state);
  return 'ok';
}

export function enemyPhase(state) {
  for (const foeUnit of foesAlive(state)) {
    if (foeUnit.calm > 0) {
      foeUnit.calm--;
      log(state, foeUnit.name + ' calm in smoke: intent skipped.');
      continue;
    }
    const targets = bees(state);
    if (!targets.length) break;
    targets.sort((a, b) => hexDist(foeUnit, a) - hexDist(foeUnit, b));
    const target = targets[0];
    const range = foeUnit.boss ? BOSS_BY_ID[foeUnit.kind].range : FOE_BY_ID[foeUnit.kind].range;
    const dmg = Math.max(1, (foeUnit.boss ? BOSS_BY_ID[foeUnit.kind].dmg
      : FOE_BY_ID[foeUnit.kind].dmg) - foeUnit.venom);
    if (foeUnit.boss && state.turn % 2 === 1) {
      const eggs = foeUnit.hp <= foeUnit.maxHp / 2 ? 3 : 2;
      log(state, foeUnit.name + ' intent: lay ' + eggs + ' hornet eggs on the gate hexes.');
      state.vespaNectar += 3;
    } else if (hexDist(foeUnit, target) <= range) {
      damage(state, target, dmg, foeUnit.name);
      log(state, foeUnit.name + ' ' + foeUnit.intent + ': ' + dmg + ' dmg to ' + target.name + '.');
    } else {
      // step toward nearest bee, breaking trails it crosses
      const steps = neighbours(foeUnit.x, foeUnit.y)
        .filter((p) => !unitAt(state, p.x, p.y)
          && TERRAIN_BY_ID[tileAt(state, p.x, p.y).terrain].move < 99)
        .sort((a, b) => hexDist(a, target) - hexDist(b, target));
      if (steps.length) {
        foeUnit.x = steps[0].x; foeUnit.y = steps[0].y;
        if (state.trail.has(key(foeUnit.x, foeUnit.y))) {
          state.trail.delete(key(foeUnit.x, foeUnit.y));
          log(state, 'TRAIL BROKEN — bees on it lose +15 hit.');
        }
      }
    }
    if (foeUnit.kind === 'ant' || foeUnit.kind === 'robber' || foeUnit.kind === 'beetle') {
      state.vespaNectar += 2;
      log(state, foeUnit.name + ' steals nectar for Vespa (' + state.vespaNectar + '/' + state.goal + ').');
    }
  }
}

export function endTurn(state) {
  enemyPhase(state);
  state.turn++;
  // smoke wall loss clock: one column a turn from turn 4
  if (state.turn >= 4) state.smokeWallX = Math.min(BOARD_W - 1, state.turn - 4);
  // trail decay
  for (const [k, v] of [...state.trail]) {
    if (v <= 1) state.trail.delete(k); else state.trail.set(k, v - 1);
  }
  state.marked = null;
  for (const u of bees(state)) {
    const c = CLASS_BY_ID[u.kind];
    u.ap = 2; u.moveLeft = c.move; u.acted = false;
  }
  log(state, 'TURN ' + state.turn + '/' + state.maxTurns + ' — nectar '
    + state.nectar + '/' + state.goal + ', Vespa ' + state.vespaNectar + '/' + state.goal
    + ', smoke wall column ' + (state.smokeWallX + 1) + '.');
  checkEnd(state);
}

export function checkEnd(state) {
  if (state.over) return;
  const bossGone = !bossUnit(state);
  if (state.nectar >= state.goal && state.nectar > state.vespaNectar) {
    state.over = { win: true, why: 'Nectar race won ' + state.nectar + ' to ' + state.vespaNectar + '.' };
  } else if (bossGone) {
    state.over = { win: true, why: 'Boss dead. The hive keeps its nectar.' };
  } else if (!bees(state).length) {
    state.over = { win: false, why: 'Every bee is dead. Permadeath is permanent.' };
  } else if (state.turn > state.maxTurns) {
    state.over = state.nectar > state.vespaNectar
      ? { win: true, why: 'Turn 12: nectar lead held ' + state.nectar + ' to ' + state.vespaNectar + '.' }
      : { win: false, why: 'Turn 12: Vespa wins the race ' + state.vespaNectar + ' to ' + state.nectar + '.' };
  }
  if (state.over) log(state, (state.over.win ? 'WIN — ' : 'LOSS — ') + state.over.why);
}

export function turnOrder(state) {
  const order = state.units.filter((u) => !u.dead)
    .sort((a, b) => (b.boss ? 3 : 0) - (a.boss ? 3 : 0)
      || (a.side === b.side ? a.id - b.id : a.side === 'bee' ? -1 : 1));
  if (state.morale === 0) {
    const beeUnits = order.filter((u) => u.side === 'bee');
    const foeUnits = order.filter((u) => u.side === 'foe');
    return [...foeUnits, ...beeUnits];
  }
  return order;
}
