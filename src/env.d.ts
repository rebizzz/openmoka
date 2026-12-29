interface Window {
  __TAURI_INTERNALS__?: {
    invoke: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;
  };
  __AMB_BASE?: string;
  __PC_DESKTOP?: boolean;
  __PC_STORE?: Record<string, string>;
  __amb?: {
    set: (levels: Record<string, number>, play: boolean) => void;
  };
  webkit?: {
    messageHandlers: {
      pc?: { postMessage: (msg: unknown) => void };
      panel?: { postMessage: (msg: unknown) => void };
      walk?: { postMessage: (msg: unknown) => void };
    };
  };
  webkitAudioContext?: typeof AudioContext;
  MOKA_SPRITES?: {
    mountDefs: () => void;
    mountCatStage: (catEl: SVGSVGElement, lyingEl: SVGSVGElement) => void;
  };
  PC?: Record<string, (...args: any[]) => unknown>;
  PANEL?: Record<string, any>;
  WALK?: Record<string, (...args: any[]) => unknown>;
}
