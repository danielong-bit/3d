/**
 * Headless Node DOM/localStorage shims and deterministic Mulberry32
 * property-based testing harness shared by all invariant suites.
 */

export function installHeadlessShims() {
  const mem = new Map<string, string>();
  (globalThis as Record<string, unknown>).localStorage = {
    get length() { return mem.size; },
    clear: () => mem.clear(),
    getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
    key: (i: number) => Array.from(mem.keys())[i] ?? null,
    removeItem: (k: string) => { mem.delete(k); },
    setItem: (k: string, v: string) => { mem.set(String(k), String(v)); },
  };

  if (typeof (globalThis as Record<string, unknown>).document === 'undefined') {
    const noop = () => {};
    const makeCtx = () => ({
      fillStyle: '#000',
      strokeStyle: '#000',
      lineWidth: 1,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      globalAlpha: 1,
      shadowColor: '',
      shadowBlur: 0,
      fillRect: noop,
      strokeRect: noop,
      clearRect: noop,
      fillText: noop,
      strokeText: noop,
      beginPath: noop,
      closePath: noop,
      moveTo: noop,
      lineTo: noop,
      arc: noop,
      ellipse: noop,
      quadraticCurveTo: noop,
      bezierCurveTo: noop,
      fill: noop,
      stroke: noop,
      save: noop,
      restore: noop,
      translate: noop,
      rotate: noop,
      scale: noop,
      drawImage: noop,
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
      getImageData: (_x: number, _y: number, w: number, h: number) => ({
        data: new Uint8ClampedArray(w * h * 4),
        width: w,
        height: h,
      }),
      putImageData: noop,
    });
    (globalThis as Record<string, unknown>).document = {
      createElement: (tag: string) => {
        if (tag === 'canvas') {
          return {
            width: 0,
            height: 0,
            getContext: () => makeCtx(),
            toDataURL: () => 'data:image/png;base64,',
          };
        }
        return {};
      },
    };
  }
}

export class PRNG {
  private s: number;
  constructor(seed: number) { this.s = seed >>> 0; }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.s ^ (this.s >>> 15), 1 | this.s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(lo: number, hi: number): number {
    return lo + Math.floor(this.next() * (hi - lo + 1));
  }
  bool(p = 0.5): boolean { return this.next() < p; }
  pick<T>(arr: readonly T[]): T { return arr[Math.floor(this.next() * arr.length)]; }
  subset<T>(arr: readonly T[], p = 0.4): T[] { return arr.filter(() => this.bool(p)); }
}

let passedTests = 0;
let failedTests = 0;
const failures: string[] = [];

export function check(name: string, fn: () => void) {
  try {
    fn();
    passedTests++;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    failedTests++;
    const msg = err instanceof Error ? err.message : String(err);
    failures.push(`${name}: ${msg}`);
    console.error(`  [FAIL] ${name}\n         ${msg}`);
  }
}

export function forAll<T>(
  name: string,
  trials: number,
  seed: number,
  gen: (r: PRNG) => T,
  prop: (val: T, trial: number) => void
) {
  check(`${name} (${trials} trials)`, () => {
    const r = new PRNG(seed);
    for (let i = 0; i < trials; i++) {
      const sample = gen(r);
      try {
        prop(sample, i);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(
          `Counterexample at trial #${i}: ${msg}\nSample=${JSON.stringify(sample, (_, v) => (typeof v === 'number' && !Number.isFinite(v) ? String(v) : v)).slice(0, 320)}`
        );
      }
    }
  });
}

export function reportAndExit() {
  console.log(`\n=============================================================`);
  console.log(`Property & Invariant Suite: ${passedTests} passed, ${failedTests} failed`);
  console.log(`=============================================================`);
  if (failedTests > 0) {
    console.error('\nFailures:\n - ' + failures.join('\n - '));
    process.exit(1);
  }
}
