export const $ = <T extends HTMLElement>(sel: string, root: ParentNode = document): T | null =>
  root.querySelector(sel) as T | null;

export const $$ = <T extends HTMLElement>(sel: string, root: ParentNode = document): T[] =>
  Array.from(root.querySelectorAll(sel)) as T[];

export interface CatWindow extends Window {
  PC?: {
    coat?: (coat: string) => void;
    accessory?: (slot: string, value?: string) => void;
    set?: (key: string, value: unknown) => void;
    key?: (code: string) => void;
    swat?: (stage: string) => void;
    swatAim?: (dx: number, dy: number) => void;
    armOut?: (side: string, look?: { x: number; y: number; front?: boolean }, angry?: boolean) => void;
    armIn?: () => void;
    yawn?: () => void;
    sleep?: (on: boolean) => void;
    napMode?: (on: boolean) => void;
    look?: (x: number, y: number, inside: boolean) => void;
  };
}

export function catWindow(frame: HTMLIFrameElement | null): CatWindow | null {
  if (!frame) return null;
  try {
    return frame.contentWindow as CatWindow | null;
  } catch {
    return null;
  }
}

export function demoBaseUrl(catFrames: HTMLIFrameElement[]): string {
  const src = catFrames[0]?.getAttribute('src') ?? '/cat-demo/index.html';
  return src.replace(/\/[^/]*$/, '');
}
