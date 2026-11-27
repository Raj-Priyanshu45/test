import { useEffect, useState } from 'react';

const intervals = new Float64Array(600);
const diveIntervals = new Float64Array(600);
let diveCount = 0,
  renderer = '',
  optics = '';
type Change = { at: number; tier: string; scale: number };
let samples = 0,
  lastUpdate = 0,
  longCount = 0,
  longMs = 0,
  active = false,
  lastQuality = '',
  changes: Change[] = [];
let gpu = { geometries: 0, textures: 0, calls: 0, triangles: 0 };
export function recordFrame(
  ms: number,
  tier: string,
  scale: number,
  gpuName: string,
  pass: string,
  highFocus: boolean,
  info: {
    memory: { geometries: number; textures: number };
    render: { calls: number; triangles: number };
  },
) {
  if (!active) return;
  renderer = gpuName;
  optics = pass;
  if (ms > 0 && highFocus) diveIntervals[diveCount++ % diveIntervals.length] = ms;
  const now = performance.now();
  if (ms > 0) intervals[samples++ % intervals.length] = ms;
  const key = `${tier}/${scale}`;
  if (key !== lastQuality) {
    changes.push({ at: Math.round(now), tier, scale });
    if (changes.length > 100) changes.shift();
    lastQuality = key;
  }
  if (now - lastUpdate > 750) {
    lastUpdate = now;
    gpu = { ...info.memory, calls: info.render.calls, triangles: info.render.triangles };
    window.dispatchEvent(new Event('hv-frame-report'));
  }
}
function stats(buffer: Float64Array, count: number) {
  const list = Array.from(buffer.subarray(0, Math.min(buffer.length, count))).sort(
    (left, right) => left - right,
  );
  return {
    samples: count,
    window: list.length,
    averageMs: list.length ? list.reduce((sum, value) => sum + value, 0) / list.length : null,
    p95Ms: list.length ? list[Math.ceil(list.length * 0.95) - 1] : null,
  };
}
function snapshot() {
  const memory = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
  return {
    ...stats(intervals, samples),
    highFocus: stats(diveIntervals, diveCount),
    renderer: renderer || null,
    optics: optics || null,
    viewport: [innerWidth, innerHeight],
    devicePixelRatio,
    scene: document.documentElement.dataset.scene ?? 'poster / paused',
    tier: changes.at(-1)?.tier ?? null,
    scale: changes.at(-1)?.scale ?? null,
    tierChanges: changes.slice(),
    longTasks: PerformanceObserver.supportedEntryTypes?.includes('longtask')
      ? { count: longCount, totalMs: longMs }
      : null,
    jsHeapBytes: memory?.usedJSHeapSize ?? null,
    gpu: { ...gpu },
    measuredAt: new Date().toISOString(),
  };
}
export function PerfPanel() {
  const [value, set] = useState(snapshot);
  useEffect(() => {
    active = true;
    samples = diveCount = lastUpdate = longCount = longMs = 0;
    renderer = optics = '';
    changes = [];
    lastQuality = '';
    const refresh = () => set(snapshot());
    let observer: PerformanceObserver | undefined;
    if (PerformanceObserver.supportedEntryTypes?.includes('longtask')) {
      observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          longCount++;
          longMs += entry.duration;
        }
      });
      observer.observe({ type: 'longtask', buffered: true });
    }
    window.addEventListener('hv-frame-report', refresh);
    return () => {
      active = false;
      observer?.disconnect();
      window.removeEventListener('hv-frame-report', refresh);
    };
  }, []);
  function save() {
    const link = document.createElement('a');
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(snapshot(), null, 2)], { type: 'application/json' }),
    );
    link.href = url;
    link.download = 'halden-voss-perf.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <aside className="perf-panel" aria-label="Performance measurements">
      <strong>
        {value.tier ?? 'Static'} · {value.scale ?? '—'}×
      </strong>
      <div>
        Avg {value.averageMs?.toFixed(1) ?? '—'} / p95 {value.p95Ms?.toFixed(1) ?? '—'} ms
      </div>
      <div>
        Long tasks {value.longTasks?.count ?? 'n/a'} · Heap{' '}
        {value.jsHeapBytes ? `${Math.round(value.jsHeapBytes / 1048576)} MB` : 'n/a'}
      </div>
      <button onClick={save}>Export performance JSON ↓</button>
    </aside>
  );
}
