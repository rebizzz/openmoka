interface Window {
  __AMB_BASE?: string;
  __amb?: {
    set: (levels: Record<string, number>, play: boolean) => void;
  };
  webkitAudioContext?: typeof AudioContext;
  MOKA_SPRITES?: {
    mountDefs: () => void;
    mountCatStage: (catEl: SVGSVGElement, lyingEl: SVGSVGElement) => void;
  };
  PC?: {
    toggle: () => void;
    reset: () => void;
    skip: () => void;
    mode: (mode: 'focus' | 'short' | 'long') => void;
    accessory: (slot: string, value?: string) => void;
    coat: (coat: string) => void;
    set: (key: string, value: unknown) => void;
    setTask: (task: string) => void;
    answerTask: (done: boolean) => void;
    todo: (cmd: { op?: string; id?: string; t?: string }) => void;
    quickAdd: () => void;
    done: () => void;
    look: (x: number, y: number, inside: boolean, nx?: number, ny?: number) => void;
    key: (code: string) => void;
    catnip: (at?: number, hold?: boolean) => void;
    catnipStop: () => void;
    click: (btn: number) => void;
    scroll: (dir: number) => void;
    swat: (stage: string) => void;
    armOut: (side: string, look?: { x: number; y: number; front?: boolean }, angry?: boolean) => void;
    armIn: () => void;
    nono: () => void;
    swatAim: (dx: number, dy: number) => void;
    walkKit: () => import('./shared/bridge').WalkKit;
    yawn: () => void;
    sleep: (on: boolean) => void;
    napMode: (on: boolean) => void;
  };
}
