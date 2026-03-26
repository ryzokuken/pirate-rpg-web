import type { World } from '../ecs/types.ts';
import { getComponent } from '../ecs/world.ts';
import type { SurvivalComponent } from '../components/survival.ts';

function statClass(v: number): string {
  if (v < 25) return 'critical';
  if (v < 50) return 'low';
  return 'healthy';
}

function makeStatGroup(label: string, value: number): HTMLElement {
  const group = document.createElement('span');
  group.className = 'stat-group';
  const lbl = document.createElement('span');
  lbl.className = 'stat-label';
  lbl.textContent = label;
  const val = document.createElement('span');
  val.className = `stat-value ${statClass(value)}`;
  val.textContent = String(Math.round(value));
  group.appendChild(lbl);
  group.appendChild(val);
  return group;
}

function makeSep(): HTMLElement {
  const sep = document.createElement('span');
  sep.className = 'stat-sep';
  sep.textContent = '|';
  return sep;
}

export function renderStatsBar(world: World): void {
  const el = document.getElementById('stats-bar');
  if (!el) return;
  el.replaceChildren();
  const s = getComponent(world, 'survival', world.playerId) as SurvivalComponent | undefined;
  if (!s) return;
  const stats: [string, number][] = [
    ['Belly', s.belly], ['Hydration', s.hydration],
    ['Vigor', s.vigor], ['Nerve', s.nerve], ['Sobriety', s.sobriety],
  ];
  stats.forEach(([label, value], i) => {
    if (i > 0) el.appendChild(makeSep());
    el.appendChild(makeStatGroup(label, value));
  });
  const info = document.createElement('span');
  info.className = 'world-info';
  const { state } = world;
  info.textContent = `Day ${state.day} · Watch ${state.watch} · ${state.heading} · ${state.wind} wind`;
  el.appendChild(info);
}
