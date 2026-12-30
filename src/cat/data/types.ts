// Shared cat model types.

export interface KeyEntry {
  x: number;
  y: number;
  el: SVGGElement;
  t: ReturnType<typeof setTimeout> | number;
  m?: string;
  down?: SVGGElement | null;
}

export interface TodoItem {
  id: string;
  t: string;
  done?: number;
}

export interface LogEntry {
  at: number;
  d: string;
  h: number;
  m: number;
  t: string;
  ok?: boolean;
}

export interface NipParticle {
  type: 'Leaf' | 'Leaf2' | 'Heart' | 'Spark' | 'Zee';
  t0: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  g: number;
  drag: number;
  s: number;
  life: number;
  sway: number;
  swayF: number;
  fade: number;
  pop?: boolean;
  twinkle?: boolean;
  nap?: boolean;
  el?: SVGUseElement;
}
