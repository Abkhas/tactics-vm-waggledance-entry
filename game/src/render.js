// WAGGLEDANCE renderer: bright midday apiary, frame-filling hex board,
// headline fork on top, priced abilities + complete forecast on the right,
// turn-order column, audited count strip at the bottom. 1024x640 logical.

import { BOARD_W, BOARD_H, TERRAIN_BY_ID, CLASS_BY_ID, FOE_BY_ID,
  BOSS_BY_ID, MAPS, RELICS } from './data.js';
import { tileAt, bees, foesAlive, bossUnit, byId, forecast, turnOrder,
  auditCounts, key } from './sim.js';

export const W = 1024, H = 640;
const HEX_R = 27, BOARD_X = 34, BOARD_Y = 104;
export const END_TURN_RECT = { x: 872, y: 566, w: 140, h: 52 };
export const CAMPAIGN_RECT = { x: 716, y: 566, w: 144, h: 52 };

export function hexCenter(x, y) {
  return { cx: BOARD_X + HEX_R * 1.5 * x,
           cy: BOARD_Y + HEX_R * Math.sqrt(3) * (y + 0.5 * (x & 1)) };
}
export function hexAtPixel(px, py) {
  let best = null, bestD = 1e9;
  for (let y = 0; y < BOARD_H; y++) for (let x = 0; x < BOARD_W; x++) {
    const { cx, cy } = hexCenter(x, y);
    const d = (px - cx) ** 2 + (py - cy) ** 2;
    if (d < bestD) { bestD = d; best = { x, y }; }
  }
  return bestD <= HEX_R * HEX_R ? best : null;
}
export function abilityRect(i) { return { x: 628, y: 252 + i * 47, w: 384, h: 43 }; }
export function mapRect(i) {
  return { x: 24 + (i % 6) * 164, y: 118 + Math.floor(i / 6) * 118, w: 154, h: 108 };
}

const TERRAIN_COLORS = {
  flower: '#ffe066', comb: '#e8a317', wax: '#f6d365', smoke: '#b8c4c4',
  water: '#7fd4e8', clover: '#8ed081', earth: '#e6c98a', gate: '#ffb703',
  egg: '#f4e1c1', pool: '#ffcf3f', thorn: '#5a9367', wind: '#cfe8d8',
  scorch: '#c9b8a3', queen: '#ffd166',
};
const TERRAIN_GLYPH = {
  flower: '✿', comb: '⬡', wax: '=', smoke: '≋', water: '~', clover: '♣',
  earth: '·', gate: '⌂', egg: '◯', pool: '◆', thorn: '✦', wind: '»',
  scorch: '░', queen: '♛',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function box(ctx, x, y, w, h, fill, stroke) {
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size, color, lineH) {
  ctx.font = 'bold ' + size + 'px system-ui, sans-serif';
  const words = s.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + ' ' + word).width > maxW && line) {
      text(ctx, line, x, yy, size, color); line = word; yy += lineH;
    } else line = line ? line + ' ' + word : word;
  }
  if (line) text(ctx, line, x, yy, size, color);
  return yy;
}

function drawHex(ctx, cx, cy, r, fill, stroke, width) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 3 * i;
    const px = cx + r * Math.cos(a), py = cy + r * Math.sin(a);
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = width || 1.5; ctx.stroke();
}

function drawUnit(ctx, u, selected) {
  const { cx, cy } = hexCenter(u.x, u.y);
  const big = u.boss ? 1.35 : 1;
  // shadow + selection ring
  ctx.beginPath(); ctx.ellipse(cx, cy + 15 * big, 17 * big, 6, 0, 0, 7);
  ctx.fillStyle = 'rgba(60,40,0,.25)'; ctx.fill();
  if (selected) {
    ctx.beginPath(); ctx.arc(cx, cy, 25, 0, 7);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 25, 0, 7);
    ctx.strokeStyle = '#111111'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  const body = u.side === 'bee' ? CLASS_BY_ID[u.kind].color
    : u.boss ? BOSS_BY_ID[u.kind].color : FOE_BY_ID[u.kind].color;
  // wings
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + s * 11 * big, cy - 13 * big, 11 * big, 6 * big, s * -0.6, 0, 7);
    ctx.fill();
  }
  // body with stripes
  ctx.beginPath(); ctx.ellipse(cx, cy, 16 * big, 13 * big, 0, 0, 7);
  ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = '#1a1200'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, cy, 16 * big, 13 * big, 0, 0, 7); ctx.clip();
  ctx.fillStyle = '#1a1200';
  for (const off of [-8, 0, 8]) ctx.fillRect(cx + off * big - 2.5, cy - 14 * big, 5, 28 * big);
  ctx.restore();
  // head + eyes + stinger
  ctx.beginPath(); ctx.arc(cx + 15 * big, cy - 3 * big, 7 * big, 0, 7);
  ctx.fillStyle = '#1a1200'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 17 * big, cy - 5 * big, 2, 0, 7);
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 16 * big, cy); ctx.lineTo(cx - 24 * big, cy + 2); ctx.lineTo(cx - 16 * big, cy + 5);
  ctx.fillStyle = '#1a1200'; ctx.fill();
  if (u.boss) text(ctx, '♛', cx, cy - 26, 22, '#ffd700', 'center');
  // glyph + HP
  const glyph = u.side === 'bee' ? CLASS_BY_ID[u.kind].glyph
    : u.boss ? 'VESPA' : u.name.split(' ').map((w) => w[0]).join('');
  ctx.shadowColor = '#000'; ctx.shadowBlur = 3;
  text(ctx, glyph, cx, cy + 1, u.boss ? 10 : 12, '#ffffff', 'center');
  ctx.shadowBlur = 0;
  const bw = 38 * big;
  box(ctx, cx - bw / 2, cy + 16 * big, bw, 9, '#3a2a00');
  box(ctx, cx - bw / 2 + 1, cy + 17 * big, (bw - 2) * Math.max(0, u.hp / u.maxHp), 7,
    u.side === 'bee' ? '#57cc4a' : '#e53935');
  text(ctx, u.hp + '/' + u.maxHp, cx, cy + 20.5 * big, 9, '#ffffff', 'center');
  if (u.side === 'foe') {
    const dmg = u.boss ? BOSS_BY_ID[u.kind].dmg : FOE_BY_ID[u.kind].dmg;
    box(ctx, cx - 19, cy - 34 * big, 38, 15, u.calm ? '#90a4ae' : '#b71c1c');
    text(ctx, u.calm ? 'CALM' : '⚔' + dmg, cx, cy - 26.5 * big, 10, '#fff', 'center');
  }
  if (u.shield > 0) text(ctx, '🛡' + u.shield, cx + 18, cy - 14, 11, '#1565c0', 'center');
}

export function headlineFork(state) {
  const hornets = foesAlive(state).filter((u) => !u.boss).length;
  return 'TURN ' + state.turn + ' — SMOKE GATE: calm ' + hornets
    + ' hornets −6 nectar — OR STING 11–14, stinger dies';
}

export function drawGame(ctx, state, ui) {
  // sky-meadow background, bright and frame-filling
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#aee3ff'); grad.addColorStop(0.35, '#d8f3b0');
  grad.addColorStop(1, '#9ed36a');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // flower speckle
  for (let i = 0; i < 90; i++) {
    const x = (i * 137) % W, y = 70 + (i * 89) % 480;
    ctx.fillStyle = ['#ffffff', '#ffd54f', '#ff8a80'][i % 3];
    ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill();
  }

  // headline fork bar
  box(ctx, 6, 6, W - 12, 58, '#1a1200');
  text(ctx, 'WAGGLEDANCE', 16, 24, 24, '#ffd54f');
  text(ctx, state.map.name + ' · TURN ' + state.turn + '/' + state.maxTurns
    + ' · SMOKE WALL → HIVE T' + state.smokeWallTurn, 16, 50, 13, '#ffffff');
  wrap(ctx, headlineFork(state), 310, 20, 705, 15, '#ffffff', 19);

  // board
  for (const tile of state.board) {
    const { cx, cy } = hexCenter(tile.x, tile.y);
    const smoked = tile.x <= state.smokeWallX;
    drawHex(ctx, cx, cy, HEX_R - 1.5,
      smoked ? '#9db3b3' : TERRAIN_COLORS[tile.terrain], '#5d7a2a');
    text(ctx, TERRAIN_GLYPH[tile.terrain], cx, cy - 14, 13,
      tile.terrain === 'smoke' ? '#455a64' : 'rgba(60,40,0,.55)', 'center');
    if (state.trail.has(key(tile.x, tile.y))) {
      ctx.beginPath(); ctx.arc(cx, cy + 12, 6, 0, 7);
      ctx.fillStyle = '#ff8f00'; ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    }
    if (state.marked === key(tile.x, tile.y)) {
      ctx.beginPath(); ctx.arc(cx, cy, 20, 0, 7);
      ctx.strokeStyle = '#d500f9'; ctx.lineWidth = 4; ctx.stroke();
      text(ctx, 'WAGGLE +15', cx, cy - 24, 10, '#6a0080', 'center');
    }
  }
  // reachable + smoke drift puffs
  if (ui.reachable) for (const k of ui.reachable.keys()) {
    const [x, y] = k.split(',').map(Number);
    const { cx, cy } = hexCenter(x, y);
    drawHex(ctx, cx, cy, HEX_R - 4, 'rgba(255,255,255,.35)', '#ffffff', 2.5);
  }
  for (const tile of state.board) if (tile.terrain === 'smoke' || tile.x <= state.smokeWallX) {
    const { cx, cy } = hexCenter(tile.x, tile.y);
    ctx.fillStyle = 'rgba(240,245,245,.55)';
    for (const [ox, oy, r] of [[-10, 4, 11], [6, -4, 13], [12, 8, 9]]) {
      ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r, 0, 7); ctx.fill();
    }
  }
  // hive towers left, Vespa court right
  text(ctx, '⌂ HIVE', 58, 74, 13, '#6d4c00', 'center');
  text(ctx, 'VESPA COURT ♛', 438, 74, 13, '#8e0000', 'center');
  for (const u of state.units) if (!u.dead) drawUnit(ctx, u, u.id === state.selectedId);
  if (ui.targetId) {
    const t = byId(state, ui.targetId);
    if (t) {
      const { cx, cy } = hexCenter(t.x, t.y);
      ctx.beginPath(); ctx.arc(cx, cy, 29, 0, 7);
      ctx.strokeStyle = '#d50000'; ctx.lineWidth = 4; ctx.stroke();
    }
  }

  drawTurnOrder(ctx, state);
  drawPanel(ctx, state, ui);
  drawBottomStrip(ctx, state, ui);
  if (state.over) drawDebrief(ctx, state);
}

function drawTurnOrder(ctx, state) {
  box(ctx, 524, 72, 96, 482, 'rgba(255,248,225,.94)', '#8d6e00');
  text(ctx, 'TURN ORDER', 572, 88, 12, '#4e342e', 'center');
  text(ctx, state.morale === 0 ? 'morale 0: bees last' : 'morale ' + state.morale,
    572, 105, 10, '#b71c1c', 'center');
  turnOrder(state).slice(0, 13).forEach((u, i) => {
    const y = 128 + i * 32;
    box(ctx, 530, y - 13, 84, 27, u.side === 'bee' ? '#fff3c4' : '#ffcdd2',
      u.id === state.selectedId ? '#111' : null);
    text(ctx, (i + 1) + ' ' + (u.boss ? 'VESPA' : u.name.split(' ').slice(-1)[0]),
      534, y - 4, 10, '#1a1200');
    text(ctx, u.side === 'bee' ? 'AP ' + u.ap + ' · HP ' + u.hp
      : (u.calm ? 'CALM' : u.intent.slice(0, 16)), 534, y + 7, 8.5, '#555555');
  });
}

function drawPanel(ctx, state, ui) {
  const boss = bossUnit(state);
  // nectar race
  box(ctx, 628, 72, 384, 62, '#1a1200');
  text(ctx, 'NECTAR RACE — first to ' + state.goal + ', or lead at turn 12 · morale ' + state.morale, 640, 86, 13, '#ffd54f');
  const bar = (y, label, val, color) => {
    text(ctx, label, 640, y, 14, '#ffffff');
    box(ctx, 730, y - 8, 190, 16, '#444444');
    box(ctx, 731, y - 7, 188 * Math.min(1, val / state.goal), 14, color);
    text(ctx, val + '/' + state.goal, 930, y, 15, '#ffffff');
  };
  bar(106, 'HIVE', state.nectar, '#ffb300');
  bar(126, 'VESPA', state.vespaNectar, '#e53935');
  // boss intent
  box(ctx, 628, 140, 384, 52, '#ffebee', '#b71c1c');
  if (boss) {
    text(ctx, '♛ ' + boss.name.toUpperCase() + '  ' + boss.hp + '/' + boss.maxHp
      + (boss.hp <= boss.maxHp / 2 ? '  PHASE 2' : ''), 640, 156, 15, '#8e0000');
    wrap(ctx, 'intent: ' + boss.intent, 640, 176, 360, 13, '#4e342e', 16);
  } else text(ctx, 'BOSS DEAD — hive holds', 640, 166, 16, '#2e7d32');

  const sel = byId(state, state.selectedId);
  box(ctx, 628, 198, 384, 48, '#fff8e1', '#8d6e00');
  if (sel && sel.side === 'bee') {
    const c = CLASS_BY_ID[sel.kind];
    text(ctx, sel.name + ' · HP ' + sel.hp + '/' + sel.maxHp + ' · AP ' + sel.ap
      + ' · move ' + sel.moveLeft, 640, 214, 16, '#1a1200');
    text(ctx, c.role + ' · ' + TERRAIN_BY_ID[tileAt(state, sel.x, sel.y).terrain].name
      + ': ' + TERRAIN_BY_ID[tileAt(state, sel.x, sel.y).terrain].note,
      640, 234, 11.5, '#5d4037');
    c.abilities.forEach((ab, i) => {
      const r = abilityRect(i);
      const active = i === state.abilityIndex;
      box(ctx, r.x, r.y, r.w, r.h, active ? '#ffd54f' : '#ffffff',
        active ? '#111111' : '#bcaaa4');
      text(ctx, (i + 1) + ' ' + ab.name, r.x + 10, r.y + 14, 16, '#1a1200');
      text(ctx, 'AP ' + ab.ap + ' · rng ' + ab.range
        + (ab.power ? ' · ' + (ab.kind === 'heal' ? 'heal ' : 'dmg ') + ab.power : '')
        + ' · cost: ' + ab.cost, r.x + 10, r.y + 32, 12,
        ab.kind === 'sting' ? '#b71c1c' : '#4e342e');
    });
  } else {
    text(ctx, 'Click a bee (or Tab) — then move / ability 1–4', 640, 222, 15, '#1a1200');
  }

  // forecast / log
  box(ctx, 628, 446, 384, 108, '#e3f2fd', '#1565c0');
  const target = ui.targetId ? byId(state, ui.targetId) : defaultTarget(state);
  if (sel && sel.side === 'bee' && target && target.side === 'foe') {
    const ab = CLASS_BY_ID[sel.kind].abilities[state.abilityIndex];
    const f = forecast(state, sel, ab, target);
    text(ctx, 'FORECAST — ' + ab.name + ' vs ' + target.name, 640, 462, 14, '#0d47a1');
    if (ab.power > 0) {
      wrap(ctx, f.text, 640, 482, 360, 13.5, '#1a1200', 18);
    } else {
      wrap(ctx, ab.name + ': cost ' + ab.cost + ' · AP ' + ab.ap + ' · range '
        + ab.range + ' · no damage roll, effect is guaranteed, tempo: foes act after',
        640, 482, 360, 13.5, '#1a1200', 18);
    }
  } else {
    text(ctx, 'FORECAST — pick a foe to price the hit', 640, 462, 14, '#0d47a1');
  }
  const last = state.log.slice(-1);
  last.forEach((line) => wrap(ctx, line, 640, 540, 360, 11.5, '#37474f', 14));
}

export function defaultTarget(state) {
  const foes = foesAlive(state);
  const boss = bossUnit(state);
  if (boss && boss.hp <= boss.maxHp / 2) return boss; // phase-2 forecast vs boss
  return foes.find((u) => u.kind === 'hornet' && u.hp === 9) || boss || foes[0];
}

function drawBottomStrip(ctx, state, ui) {
  const c = auditCounts();
  box(ctx, 6, 560, W - 12, 74, '#1a1200');
  text(ctx, c.classes + ' classes · ' + c.abilities + ' abilities · ' + c.foes
    + ' foes · ' + c.bosses + ' bosses · ' + c.maps + ' maps · ' + c.terrains
    + ' terrains · ' + c.relics + ' relics · ' + c.hexes + ' hexes',
    16, 580, 15.5, '#ffd54f');
  text(ctx, 'Click bee → move → ability 1–4 → click foe · Space end · M campaign · R restart'
    + ' · ' + bees(state).length + ' bees, ' + state.deadBees + ' permadead',
    16, 606, 12.5, '#ffffff');
  box(ctx, CAMPAIGN_RECT.x, CAMPAIGN_RECT.y, CAMPAIGN_RECT.w, CAMPAIGN_RECT.h, '#fff8e1');
  text(ctx, 'CAMPAIGN (M)', CAMPAIGN_RECT.x + CAMPAIGN_RECT.w / 2,
    CAMPAIGN_RECT.y + 26, 15, '#1a1200', 'center');
  box(ctx, END_TURN_RECT.x, END_TURN_RECT.y, END_TURN_RECT.w, END_TURN_RECT.h, '#ffb300');
  text(ctx, 'END TURN ▸', END_TURN_RECT.x + END_TURN_RECT.w / 2,
    END_TURN_RECT.y + 26, 19, '#1a1200', 'center');
}

function drawDebrief(ctx, state) {
  box(ctx, 212, 190, 600, 240, 'rgba(26,18,0,.96)', '#ffd54f');
  text(ctx, state.over.win ? '★ HIVE WINS ★' : 'VESPA TAKES THE HIVE',
    512, 240, 34, state.over.win ? '#ffd54f' : '#ef9a9a', 'center');
  wrap(ctx, state.over.why, 262, 292, 500, 18, '#ffffff', 24);
  text(ctx, 'Nectar ' + state.nectar + ' — Vespa ' + state.vespaNectar
    + ' · kills ' + state.kills + ' · bees permadead ' + state.deadBees
    + ' · morale ' + state.morale, 512, 350, 16, '#ffe082', 'center');
  text(ctx, 'Pick 1 of 3: relic / recruit / repair — then next map (M). R restarts.',
    512, 392, 15, '#ffffff', 'center');
}

export function drawCampaign(ctx, state, ui) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#aee3ff'); grad.addColorStop(1, '#9ed36a');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  box(ctx, 6, 6, W - 12, 64, '#1a1200');
  const earned = Object.values(ui.stars).reduce((n, v) => n + v, 0);
  text(ctx, 'WAGGLEDANCE CAMPAIGN — 18 maps', 16, 28, 26, '#ffd54f');
  text(ctx, 'Stars ' + earned + '/' + (MAPS.length * 3) + ' · next: '
    + MAPS[ui.unlocked].name + ' (par ' + MAPS[ui.unlocked].par + ' turns) · boss '
    + BOSS_BY_ID[MAPS[ui.unlocked].boss].name + ' · click a map, M back',
    16, 54, 15, '#ffffff');
  MAPS.forEach((map, i) => {
    const r = mapRect(i);
    const locked = i > ui.unlocked;
    box(ctx, r.x, r.y, r.w, r.h, locked ? 'rgba(120,120,120,.75)' : '#fff8e1',
      i === ui.unlocked ? '#d50000' : '#8d6e00');
    text(ctx, (i + 1) + '. ' + map.name, r.x + 8, r.y + 16, 13, '#1a1200');
    const stars = ui.stars[i] || 0;
    text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars) + '  par ' + map.par,
      r.x + 8, r.y + 38, 15, '#e65100');
    wrap(ctx, 'boss: ' + BOSS_BY_ID[map.boss].name, r.x + 8, r.y + 58, r.w - 14, 11, '#4e342e', 14);
    wrap(ctx, 'foes: ' + map.foes.map((f) => FOE_BY_ID[f].name.split(' ').slice(-1)[0]).join(', '),
      r.x + 8, r.y + 86, r.w - 14, 10.5, '#555555', 13);
  });
  // roster + relics strip
  box(ctx, 6, 486, W - 12, 148, '#1a1200');
  text(ctx, 'ROSTER — wounds and permadeath persist between maps', 16, 506, 16, '#ffd54f');
  bees(state).concat(state.units.filter((u) => u.side === 'bee' && u.dead))
    .slice(0, 8).forEach((u, i) => {
      const x = 16 + i * 124;
      box(ctx, x, 522, 116, 52, u.dead ? '#616161' : '#fff3c4');
      text(ctx, u.name, x + 6, 536, 11.5, '#1a1200');
      text(ctx, u.dead ? 'PERMADEAD' : 'HP ' + u.hp + '/' + u.maxHp
        + (u.hp < u.maxHp ? ' · wounded' : ' · fresh'), x + 6, 554, 11,
        u.dead ? '#ffcdd2' : '#33691e');
    });
  text(ctx, 'Relics owned: ' + (ui.relics.length
    ? ui.relics.map((r) => RELICS[r][0]).join(' · ') : 'none yet — win a map, pick 1 of 3')
    + '   ·   16 relics in the pool', 16, 600, 14, '#ffffff');
}
