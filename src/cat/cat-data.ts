// Cat coats, dialogue lines, and persisted model types.

export interface CoatSpec {
  name: string;
  sheen: string;
  leg: string;
  irisLight: string;
  irisDark: string;
  lid: string;
  earin: string;
  coat: string;
  belly: string;
  mask: string;
  paw: string;
  earout: string;
  tail: string;
  iris: string;
  pupil: string;
  nose: string;
  line: string;
  stripe: string;
  rim: string;
  stripeO: number;
}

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

export const COATS: Record<string, CoatSpec> = {
  black:   { name: 'Black',        sheen: 'rgba(255, 255, 255, .14)', leg: '#141318', irisLight: '#F1FFA8', irisDark: '#5E8A0C', lid: '#050407', earin: '#3A2A30', coat: '#141318', belly: '#141318', mask: '#141318', paw: '#141318', earout: '#141318', tail: '#141318', iris: '#C6EE3A', pupil: '#0B0A0D', nose: '#2A2830', line: '#F2EFE9', stripe: '#141318', rim: 'rgba(255, 255, 255, .2)', stripeO: 0 },
  tuxedo:  { name: 'Tuxedo',       sheen: 'rgba(255, 255, 255, .14)', leg: '#141318', irisLight: '#F1FFA8', irisDark: '#5E8A0C', lid: '#050407', earin: '#E9A8B2', coat: '#141318', belly: '#F7F5F0', mask: '#F7F5F0', paw: '#F7F5F0', earout: '#141318', tail: '#141318', iris: '#C6EE3A', pupil: '#0B0A0D', nose: '#F29BA9', line: '#F2EFE9', stripe: '#141318', rim: 'rgba(255, 255, 255, .2)', stripeO: 0 },
  ginger:  { name: 'Ginger',       sheen: 'rgba(255, 236, 210, .5)',  leg: '#E58A3A', irisLight: '#E4F7A6', irisDark: '#4E7A1A', lid: '#6E3A14', earin: '#F5A9A0', coat: '#E58A3A', belly: '#FFF1E0', mask: '#FFF1E0', paw: '#E58A3A', earout: '#E58A3A', tail: '#E58A3A', iris: '#A6D84A', pupil: '#2A1A0E', nose: '#F08C98', line: '#FFF6EA', stripe: '#C26A22', rim: 'rgba(20, 18, 24, .16)',  stripeO: 0.85 },
  tabby:   { name: 'Grey tabby',   sheen: 'rgba(255, 255, 255, .4)',  leg: '#8C939E', irisLight: '#FFF4A8', irisDark: '#8C7A12', lid: '#3E424A', earin: '#F0B2BC', coat: '#8C939E', belly: '#E9ECF0', mask: '#E9ECF0', paw: '#8C939E', earout: '#8C939E', tail: '#8C939E', iris: '#E8D64A', pupil: '#1E1F22', nose: '#E88E9C', line: '#FFFFFF', stripe: '#5C626C', rim: 'rgba(20, 18, 24, .16)',  stripeO: 0.8 },
  white:   { name: 'White',        sheen: 'rgba(140, 125, 110, .3)',  leg: '#F6F3EE', irisLight: '#D4EEFF', irisDark: '#2E6FA8', lid: '#8A7E74', earin: '#F7B3C0', coat: '#F6F3EE', belly: '#F6F3EE', mask: '#F6F3EE', paw: '#F6F3EE', earout: '#F6F3EE', tail: '#F6F3EE', iris: '#7CC3F2', pupil: '#1C2B3A', nose: '#F4A0AE', line: '#A69C92', stripe: '#F6F3EE', rim: 'rgba(20, 18, 24, .16)',  stripeO: 0 },
  siamese: { name: 'Siamese',      sheen: 'rgba(255, 255, 255, .35)', leg: '#4E3A2F', irisLight: '#D2EDFF', irisDark: '#2563A0', lid: '#3A2A21', earin: '#7A5A4A', coat: '#EFE3D2', belly: '#F8F1E6', mask: '#4E3A2F', paw: '#4E3A2F', earout: '#4E3A2F', tail: '#4E3A2F', iris: '#79C1F5', pupil: '#14202C', nose: '#2E2019', line: '#8A7362', stripe: '#EFE3D2', rim: 'rgba(20, 18, 24, .16)',  stripeO: 0 },
  blue:    { name: 'Russian Blue', sheen: 'rgba(255, 255, 255, .32)', leg: '#7D8B9E', irisLight: '#D6FFE2', irisDark: '#1D7A45', lid: '#3B4453', earin: '#C7A2AD', coat: '#7D8B9E', belly: '#7D8B9E', mask: '#7D8B9E', paw: '#7D8B9E', earout: '#7D8B9E', tail: '#7D8B9E', iris: '#5FD38C', pupil: '#131920', nose: '#56606F', line: '#E9EEF3', stripe: '#7D8B9E', rim: 'rgba(20, 18, 24, .16)',  stripeO: 0 },
};
Object.assign(COATS, {
  calico:        { ...COATS.white, name: 'Calico',          iris: '#BACE72' },
  tortoiseshell: { ...COATS.black, name: 'Tortoiseshell',   iris: '#D5AF55' },
  longhair:      { ...COATS.tabby, name: 'Fluffy longhair' },
});

export const LINES = {
  ready: 'Click the clock to start.',
  focus: ['Typing with you.', "I'm guarding the timer.", 'Eyes on your work, not me.', "You're doing great. Mrrp.", "Click click. We're working."],
  paused: 'Paused. Click the clock to carry on.',
  lastMin: 'One more minute… then we nap.',
  breakSmall: 'Break! Stretch with me.',
  breakOver: "Break's over. Ready when you are.",
  pat: 'prrrr…',
  tap: 'Mrrp?',
  sleepy: 'zzz…',
};
