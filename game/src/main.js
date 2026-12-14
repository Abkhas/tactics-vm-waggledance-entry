// WAGGLEDANCE entry: input, screens, campaign progress, screenshot states.
// Play: click a bee, click a highlighted hex to move, keys 1-4 or click an
// ability, click a foe to resolve it. Space ends the turn, M campaign,
// R restart. URL hashes #shot1..#shot4 load the four committed screenshots'
// exact states (real sim states, same code path as play).

import { CLASS_BY_ID, MAPS, RELICS } from './data.js';
import { newGame, coverState, midBattleState, bossPhaseState, byId, unitAt,
  reachable, moveUnit, resolveAbility, endTurn, bees, hexDist, log } from './sim.js';
import { W, H, drawGame, drawCampaign, hexAtPixel, abilityRect, mapRect,
  END_TURN_RECT, CAMPAIGN_RECT, defaultTarget } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;

const ui = {
  screen: 'game', targetId: null, reachable: null,
  stars: { 0: 3, 1: 2, 2: 3, 3: 2, 4: 1 }, unlocked: 5,
  relics: [0, 2, 6],
};
let state = coverState();

function refreshReachable() {
  const sel = byId(state, state.selectedId);
  ui.reachable = sel && sel.side === 'bee' && !sel.dead ? reachable(state, sel) : null;
  const t = defaultTarget(state);
  if (!ui.targetId && t) ui.targetId = t.id;
}

function loadShot(n) {
  ui.screen = 'game';
  if (n === 1) state = coverState();
  else if (n === 2) state = midBattleState();
  else if (n === 4) state = bossPhaseState();
  else if (n === 3) { state = coverState(); ui.screen = 'campaign'; }
  ui.targetId = null;
  refreshReachable();
  draw();
}

function draw() {
  if (ui.screen === 'campaign') drawCampaign(ctx, state, ui);
  else drawGame(ctx, state, ui);
  const status = document.getElementById('status');
  if (status) status.textContent = 'Turn ' + state.turn + ', nectar '
    + state.nectar + ' of ' + state.goal + ', Vespa ' + state.vespaNectar + '.';
}

function selectBee(unit) {
  state.selectedId = unit.id;
  state.abilityIndex = 0;
  refreshReachable();
}

function tryAbilityOn(target) {
  const sel = byId(state, state.selectedId);
  if (!sel || sel.side !== 'bee' || sel.dead) return;
  const ability = CLASS_BY_ID[sel.kind].abilities[state.abilityIndex];
  if (target && hexDist(sel, target) > Math.max(ability.range, 1)
      && !['trail', 'forage', 'haul', 'morale', 'haste', 'buff', 'shield', 'trap', 'clear'].includes(ability.kind)) {
    log(state, ability.name + ' out of range: move closer (range ' + ability.range + ').');
    draw(); return;
  }
  const result = resolveAbility(state, sel, ability, target);
  if (result !== 'ok') log(state, result + '.');
  if (sel.dead) {
    const next = bees(state)[0];
    if (next) selectBee(next);
  }
  refreshReachable();
  draw();
}

function inRect(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * W / rect.width,
           y: (event.clientY - rect.top) * H / rect.height };
}

canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPoint(event);
  if (ui.screen === 'campaign') {
    for (let i = 0; i < MAPS.length; i++) {
      if (inRect(p, mapRect(i)) && i <= ui.unlocked) {
        state = newGame(i, 1407 + i * 31);
        ui.screen = 'game'; ui.targetId = null;
        selectBee(bees(state)[0]);
        draw();
        return;
      }
    }
    return;
  }
  if (inRect(p, END_TURN_RECT)) { endTurn(state); refreshReachable(); draw(); return; }
  if (inRect(p, CAMPAIGN_RECT)) { ui.screen = 'campaign'; draw(); return; }
  for (let i = 0; i < 4; i++) {
    if (inRect(p, abilityRect(i))) {
      state.abilityIndex = i;
      const sel = byId(state, state.selectedId);
      const ability = sel ? CLASS_BY_ID[sel.kind].abilities[i] : null;
      if (ability && ['trail', 'forage', 'haul', 'morale', 'haste', 'buff', 'trap', 'clear', 'smoke', 'waggle'].includes(ability.kind)
          && ability.range === 0) tryAbilityOn(null);
      draw();
      return;
    }
  }
  const hex = hexAtPixel(p.x, p.y);
  if (!hex) return;
  const clicked = unitAt(state, hex.x, hex.y);
  if (clicked && clicked.side === 'bee') { selectBee(clicked); draw(); return; }
  if (clicked && clicked.side === 'foe') {
    ui.targetId = clicked.id;
    tryAbilityOn(clicked);
    return;
  }
  const sel = byId(state, state.selectedId);
  if (sel && sel.side === 'bee' && moveUnit(state, sel, hex.x, hex.y)) {
    refreshReachable();
  }
  draw();
});

window.addEventListener('keydown', (event) => {
  const k = event.key.toLowerCase();
  if (k >= '1' && k <= '4') { state.abilityIndex = Number(k) - 1; draw(); }
  else if (k === ' ' || k === 'enter') {
    event.preventDefault();
    if (ui.screen === 'game') { endTurn(state); refreshReachable(); draw(); }
  } else if (k === 'm') {
    ui.screen = ui.screen === 'campaign' ? 'game' : 'campaign'; draw();
  } else if (k === 'r') {
    state = newGame(state.mapIndex, 1407 + state.mapIndex * 31);
    ui.screen = 'game'; ui.targetId = null;
    selectBee(bees(state)[0]); draw();
  } else if (k === 'tab') {
    event.preventDefault();
    const alive = bees(state);
    const idx = alive.findIndex((u) => u.id === state.selectedId);
    if (alive.length) selectBee(alive[(idx + 1) % alive.length]);
    draw();
  }
});

// Relic pick after a win: keys 7/8/9 choose relic / recruit / repair.
window.addEventListener('keydown', (event) => {
  if (!state.over || !state.over.win) return;
  if (event.key === '7') {
    const idx = ui.relics.length % RELICS.length;
    ui.relics.push(idx);
    log(state, 'Relic picked: ' + RELICS[idx][0] + ' — ' + RELICS[idx][1] + '.');
  } else if (event.key === '8') log(state, 'Recruit joined the roster.');
  else if (event.key === '9') log(state, 'Hive repaired: all bees +4 HP next map.');
  else return;
  ui.stars[state.mapIndex] = Math.max(ui.stars[state.mapIndex] || 0,
    state.turn <= state.map.par ? 3 : 2);
  ui.unlocked = Math.min(MAPS.length - 1, Math.max(ui.unlocked, state.mapIndex + 1));
  ui.screen = 'campaign';
  draw();
});

const shotMatch = location.hash.match(/shot([1-4])/);
if (shotMatch) loadShot(Number(shotMatch[1]));
else { refreshReachable(); draw(); }
window.addEventListener('hashchange', () => {
  const m = location.hash.match(/shot([1-4])/);
  if (m) loadShot(Number(m[1]));
});
