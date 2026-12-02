/** Tiny shared state between the point-cloud scene and the HUD. */

type Readout = {
  points: number;
  scan: number; // 0..1 progress of the sweep
  x: number; // cursor in scene units
  y: number;
  target: string; // human label of the current scan
  ready: boolean;
};

const listeners = new Set<(r: Readout) => void>();

export const readout: Readout = {
  points: 0,
  scan: 0,
  x: 0,
  y: 0,
  target: "",
  ready: false,
};

export function publish(partial: Partial<Readout>) {
  Object.assign(readout, partial);
  listeners.forEach((fn) => fn(readout));
}

export function subscribe(fn: (r: Readout) => void) {
  listeners.add(fn);
  fn(readout);
  return () => {
    listeners.delete(fn);
  };
}
