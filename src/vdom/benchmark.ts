import { h, mount, patch, resetNodeIndex, resetVDOMCallbacks, type VirtElem } from './vdom';

type ScenarioId = 'create' | 'update' | 'partial' | 'append' | 'remove' | 'reorder';
type Strategy = 'dom' | 'vdom';

interface Scenario {
  id: ScenarioId;
  label: string;
  baseSize: number;
  appendSize?: number;
  partialSize?: number;
  iterations?: number;
  removeSize?: number;
}

interface ScenarioStats {
  dom: number[];
  vdom: number[];
}

const SCENARIOS: Scenario[] = [
  { id: 'create', label: 'Crear 80000 nodos', baseSize: 80000 },
  { id: 'update', label: 'Actualizar 80000 textos (todos)', baseSize: 80000 },
  { id: 'partial', label: '50 cambios parciales (5000 c/u)', baseSize: 80000, partialSize: 5000, iterations: 50 },
  { id: 'append', label: 'Append 40000 nodos', baseSize: 60000, appendSize: 40000 },
  { id: 'remove', label: 'Eliminar 30000 nodos', baseSize: 50000, removeSize: 30000 },
  { id: 'reorder', label: 'Reordenar 10000 nodos (reverse)', baseSize: 10000 }
];

const statsByScenario: Record<ScenarioId, ScenarioStats> = {
  create: { dom: [], vdom: [] },
  update: { dom: [], vdom: [] },
  partial: { dom: [], vdom: [] },
  append: { dom: [], vdom: [] },
  remove: { dom: [], vdom: [] },
  reorder: { dom: [], vdom: [] }
};

let totalRuns = 0;
let controlsBound = false;
let isRunning = false;

function nextTick(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  });
}

function buildList(size: number, prefix: string): VirtElem {
  const children: VirtElem[] = [];
  for (let i = 0; i < size; i++) {
    children.push(h('li', { 'data-index': String(i) }, `${prefix} ${i}`));
  }

  return h('ul', { class: 'bench-list' }, children);
}

function queryElement<T extends Element>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function formatMs(value: number): string {
  return `${value.toFixed(2)}ms`;
}

function average(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  const total = values.reduce((acc, current) => acc + current, 0);
  return total / values.length;
}

function setRunningState(running: boolean): void {
  const runButton = queryElement<HTMLButtonElement>('benchmark-run');
  const resetButton = queryElement<HTMLButtonElement>('benchmark-reset');

  if (runButton) {
    runButton.disabled = running;
    runButton.textContent = running ? 'Corriendo...' : 'Correr benchmark';
  }

  if (resetButton) {
    resetButton.disabled = running;
  }
}

function clearStage(stage: HTMLElement): void {
  stage.innerHTML = '';
}

function cleanupBenchmarkStages(): void {
  const domStage = queryElement<HTMLElement>('benchmark-dom-stage');
  const vdomStage = queryElement<HTMLElement>('benchmark-vdom-stage');

  if (domStage) clearStage(domStage);
  if (vdomStage) clearStage(vdomStage);

  updateLiveLabel('dom', 'Ejecución finalizada');
  updateLiveLabel('vdom', 'Ejecución finalizada');
}

function updateLiveLabel(strategy: Strategy, text: string): void {
  const labelId = strategy === 'dom' ? 'benchmark-dom-live' : 'benchmark-vdom-live';
  const label = queryElement<HTMLElement>(labelId);
  if (label) {
    label.textContent = text;
  }
}

function runDOMScenario(scenario: Scenario, stage: HTMLElement): number {
  clearStage(stage);

  if (scenario.id === 'create') {
    const start = performance.now();
    const list = document.createElement('ul');
    for (let i = 0; i < scenario.baseSize; i++) {
      const item = document.createElement('li');
      item.textContent = `dom ${i}`;
      list.appendChild(item);
    }
    stage.appendChild(list);
    return performance.now() - start;
  }

  if (scenario.id === 'update') {
    const list = document.createElement('ul');
    for (let i = 0; i < scenario.baseSize; i++) {
      const item = document.createElement('li');
      item.textContent = `before ${i}`;
      list.appendChild(item);
    }
    stage.appendChild(list);

    const start = performance.now();
    const children = list.children;
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      child.textContent = `after ${i}`;
    }
    return performance.now() - start;
  }

  if (scenario.id === 'partial') {
    const list = document.createElement('ul');
    for (let i = 0; i < scenario.baseSize; i++) {
      const item = document.createElement('li');
      item.textContent = `item ${i}`;
      list.appendChild(item);
    }
    stage.appendChild(list);

    const partialSize = scenario.partialSize ?? 100;
    const iterations = scenario.iterations ?? 10;
    const start = performance.now();
    for (let iter = 0; iter < iterations; iter++) {
      for (let i = 0; i < partialSize; i++) {
        const idx = (iter * 7 + i * 13) % scenario.baseSize;
        const child = list.children[idx];
        if (child) {
          child.textContent = `iter${iter} ${idx}`;
        }
      }
    }
    return performance.now() - start;
  }

  if (scenario.id === 'append') {
    const appendSize = scenario.appendSize ?? 0;
    const list = document.createElement('ul');
    for (let i = 0; i < scenario.baseSize; i++) {
      const item = document.createElement('li');
      item.textContent = `dom ${i}`;
      list.appendChild(item);
    }
    stage.appendChild(list);

    const start = performance.now();
    for (let i = 0; i < appendSize; i++) {
      const item = document.createElement('li');
      item.textContent = `dom new ${i}`;
      list.appendChild(item);
    }
    return performance.now() - start;
  }

  if (scenario.id === 'remove') {
    const removeSize = scenario.removeSize ?? 10000;
    const list = document.createElement('ul');
    for (let i = 0; i < scenario.baseSize; i++) {
      const item = document.createElement('li');
      item.textContent = `dom ${i}`;
      list.appendChild(item);
    }
    stage.appendChild(list);

    const start = performance.now();
    for (let i = 0; i < removeSize; i++) {
      const idx = scenario.baseSize - 1 - i;
      if (list.children[idx]) {
        list.removeChild(list.children[idx]);
      }
    }
    return performance.now() - start;
  }

  if (scenario.id === 'reorder') {
    const list = document.createElement('ul');
    const items: HTMLElement[] = [];
    for (let i = 0; i < scenario.baseSize; i++) {
      const item = document.createElement('li');
      item.textContent = `dom ${i}`;
      list.appendChild(item);
      items.push(item);
    }
    stage.appendChild(list);

    const start = performance.now();
    items.reverse();
    items.forEach(item => list.appendChild(item));
    return performance.now() - start;
  }

  return 0;
}

function runVDOMScenario(scenario: Scenario, stage: HTMLElement): number {
  clearStage(stage);
  resetNodeIndex();
  resetVDOMCallbacks();

  if (scenario.id === 'create') {
    const tree = buildList(scenario.baseSize, 'vdom');
    const start = performance.now();
    mount(tree, stage);
    return performance.now() - start;
  }

  if (scenario.id === 'update') {
    const previous = buildList(scenario.baseSize, 'before');
    mount(previous, stage);

    const next = buildList(scenario.baseSize, 'after');
    resetNodeIndex();
    const start = performance.now();
    patch(previous, next);
    return performance.now() - start;
  }

  if (scenario.id === 'partial') {
    const partialSize = scenario.partialSize ?? 100;
    const iterations = scenario.iterations ?? 10;

    let previous = buildList(scenario.baseSize, 'item');
    mount(previous, stage);

    const start = performance.now();
    for (let iter = 0; iter < iterations; iter++) {
      const nextChildren: VirtElem[] = [];
      for (let i = 0; i < scenario.baseSize; i++) {
        const shouldUpdate = (iter * 7 + i * 13) % scenario.baseSize < partialSize;
        if (shouldUpdate) {
          nextChildren.push(h('li', { 'data-index': String(i) }, `iter${iter} ${i}`));
        } else {
          nextChildren.push(h('li', { 'data-index': String(i) }, `item ${i}`));
        }
      }
      const next = h('ul', { class: 'bench-list' }, nextChildren);
      resetNodeIndex();
      patch(previous, next);
      previous = next;
    }
    return performance.now() - start;
  }

  if (scenario.id === 'append') {
    const appendSize = scenario.appendSize ?? 0;
    const previous = buildList(scenario.baseSize, 'vdom');
    mount(previous, stage);

    const next = buildList(scenario.baseSize + appendSize, 'vdom');
    resetNodeIndex();
    const start = performance.now();
    patch(previous, next);
    return performance.now() - start;
  }

  if (scenario.id === 'remove') {
    const removeSize = scenario.removeSize ?? 10000;
    const previous = buildList(scenario.baseSize, 'vdom');
    mount(previous, stage);

    const remainingSize = scenario.baseSize - removeSize;
    const nextChildren: VirtElem[] = [];
    for (let i = 0; i < remainingSize; i++) {
      nextChildren.push(h('li', { 'data-index': String(i) }, `vdom ${i}`));
    }
    const next = h('ul', { class: 'bench-list' }, nextChildren);
    resetNodeIndex();
    const start = performance.now();
    patch(previous, next);
    return performance.now() - start;
  }

  if (scenario.id === 'reorder') {
    const previous = buildList(scenario.baseSize, 'vdom');
    mount(previous, stage);

    const reversedChildren: VirtElem[] = [];
    for (let i = scenario.baseSize - 1; i >= 0; i--) {
      reversedChildren.push(h('li', { 'data-index': String(i) }, `vdom ${i}`));
    }
    const next = h('ul', { class: 'bench-list' }, reversedChildren);
    resetNodeIndex();
    const start = performance.now();
    patch(previous, next);
    return performance.now() - start;
  }

  return 0;
}

function updateRowStats(scenarioId: ScenarioId): void {
  const scenarioStats = statsByScenario[scenarioId];
  const domLatest = scenarioStats.dom[scenarioStats.dom.length - 1] ?? 0;
  const vdomLatest = scenarioStats.vdom[scenarioStats.vdom.length - 1] ?? 0;
  const domAvg = average(scenarioStats.dom);
  const vdomAvg = average(scenarioStats.vdom);
  const ratio = vdomAvg > 0 ? domAvg / vdomAvg : 0;

  const domLatestEl = queryElement<HTMLElement>(`bench-${scenarioId}-dom-latest`);
  const vdomLatestEl = queryElement<HTMLElement>(`bench-${scenarioId}-vdom-latest`);
  const domAvgEl = queryElement<HTMLElement>(`bench-${scenarioId}-dom-avg`);
  const vdomAvgEl = queryElement<HTMLElement>(`bench-${scenarioId}-vdom-avg`);
  const ratioEl = queryElement<HTMLElement>(`bench-${scenarioId}-ratio`);

  if (domLatestEl) domLatestEl.textContent = formatMs(domLatest);
  if (vdomLatestEl) vdomLatestEl.textContent = formatMs(vdomLatest);
  if (domAvgEl) domAvgEl.textContent = formatMs(domAvg);
  if (vdomAvgEl) vdomAvgEl.textContent = formatMs(vdomAvg);
  if (ratioEl) ratioEl.textContent = ratio > 0 ? `${ratio.toFixed(2)}x` : '-';
}

function updateSummary(progress?: string): void {
  const summaryEl = queryElement<HTMLElement>('benchmark-summary');
  if (!summaryEl) {
    return;
  }

  const averages = SCENARIOS.map((scenario) => {
    const scenarioStats = statsByScenario[scenario.id];
    const domAvg = average(scenarioStats.dom);
    const vdomAvg = average(scenarioStats.vdom);
    return vdomAvg > 0 ? domAvg / vdomAvg : 0;
  }).filter((ratio) => ratio > 0);

  const globalRatio = averages.length > 0
    ? averages.reduce((acc, ratio) => acc + ratio, 0) / averages.length
    : 0;

  const ratioText = globalRatio > 0 ? `${globalRatio.toFixed(2)}x` : '-';
  
  if (progress) {
    summaryEl.textContent = `${progress} | Runs: ${totalRuns} | Mejora: ${ratioText}`;
  } else {
    summaryEl.textContent = `Runs: ${totalRuns} | Mejora promedio: ${ratioText}`;
  }
}

function resetAllStats(): void {
  (Object.keys(statsByScenario) as ScenarioId[]).forEach((id) => {
    statsByScenario[id].dom = [];
    statsByScenario[id].vdom = [];
    const domLatest = queryElement<HTMLElement>(`bench-${id}-dom-latest`);
    const vdomLatest = queryElement<HTMLElement>(`bench-${id}-vdom-latest`);
    const domAvg = queryElement<HTMLElement>(`bench-${id}-dom-avg`);
    const vdomAvg = queryElement<HTMLElement>(`bench-${id}-vdom-avg`);
    const ratio = queryElement<HTMLElement>(`bench-${id}-ratio`);

    if (domLatest) domLatest.textContent = '-';
    if (vdomLatest) vdomLatest.textContent = '-';
    if (domAvg) domAvg.textContent = '-';
    if (vdomAvg) vdomAvg.textContent = '-';
    if (ratio) ratio.textContent = '-';
  });

  totalRuns = 0;
  updateSummary();

  const domStage = queryElement<HTMLElement>('benchmark-dom-stage');
  const vdomStage = queryElement<HTMLElement>('benchmark-vdom-stage');

  if (domStage) clearStage(domStage);
  if (vdomStage) clearStage(vdomStage);

  updateLiveLabel('dom', 'Esperando ejecución...');
  updateLiveLabel('vdom', 'Esperando ejecución...');
}

async function runBenchmark(): Promise<void> {
  if (isRunning) {
    return;
  }

  const domStage = queryElement<HTMLElement>('benchmark-dom-stage');
  const vdomStage = queryElement<HTMLElement>('benchmark-vdom-stage');
  if (!domStage || !vdomStage) {
    return;
  }

  isRunning = true;
  setRunningState(true);

  for (let i = 0; i < SCENARIOS.length; i++) {
    const scenario = SCENARIOS[i];
    const progress = `${i + 1}/${SCENARIOS.length}`;

    updateSummary(`Ejecutando: ${progress}`);
    updateLiveLabel('dom', `${progress} - DOM: ${scenario.label}`);
    const domMs = runDOMScenario(scenario, domStage);
    statsByScenario[scenario.id].dom.push(domMs);
    updateRowStats(scenario.id);
    await nextTick();

    updateLiveLabel('vdom', `${progress} - VDOM: ${scenario.label}`);
    const vdomMs = runVDOMScenario(scenario, vdomStage);
    statsByScenario[scenario.id].vdom.push(vdomMs);
    updateRowStats(scenario.id);
    await nextTick();
  }

  totalRuns += 1;
  updateSummary();

  cleanupBenchmarkStages();

  isRunning = false;
  setRunningState(false);
}

export function initBenchmarkOnSlide(): void {
  if (controlsBound) {
    return;
  }

  const runButton = queryElement<HTMLButtonElement>('benchmark-run');
  const resetButton = queryElement<HTMLButtonElement>('benchmark-reset');
  if (!runButton || !resetButton) {
    return;
  }

  runButton.addEventListener('click', runBenchmark);
  resetButton.addEventListener('click', resetAllStats);
  controlsBound = true;

  updateSummary();
}
