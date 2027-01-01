import { catWindow } from './dom';
import { aimPawArm, playPawArc } from './pawarm';
import type { CatFramesHandle } from './frames';
import type { HeroDeskState } from './deskstate';

export interface HeroGuardOptions {
  state: HeroDeskState;
  frames: CatFramesHandle;
  scene: HTMLElement | null;
  browserPop: HTMLElement | null;
  toast: HTMLElement | null;
  armSvg: SVGSVGElement | null;
  armOutline: SVGPathElement | null;
  armCore: SVGPathElement | null;
  pawWrap: SVGGElement | null;
  setBubble: (text: string, autoHideMs?: number) => void;
  hideBubble: () => void;
  getTargetEl: () => Element | null;
  closeTab: (id: number, animate?: boolean) => void;
}

export function createHeroGuard(opts: HeroGuardOptions) {
  const { state } = opts;
  let guardTimers: number[] = [];
  let cancelArm: () => void = () => {};

  const heroArmOpts = () => ({
    scene: opts.scene,
    catFrame: opts.frames.heroFrame,
    targetEl: opts.getTargetEl(),
    svg: opts.armSvg,
    outline: opts.armOutline,
    core: opts.armCore,
    pawWrap: opts.pawWrap,
  });

  const positionArm = () => aimPawArm(heroArmOpts());

  const resetArm = () => {
    cancelArm();
    cancelArm = () => {};
    if (opts.armSvg) {
      opts.armSvg.dataset.state = 'idle';
      opts.armSvg.style.opacity = '0';
    }
  };

  function cancel() {
    state.guardActive = false;
    state.guardHitInProgress = false;
    guardTimers.forEach((id) => window.clearTimeout(id));
    guardTimers = [];
    opts.browserPop?.classList.remove('guard-shake');
    resetArm();
    if (opts.toast) opts.toast.hidden = true;
    const pc = catWindow(opts.frames.heroFrame)?.PC;
    pc?.armIn?.();
    pc?.swat?.('done');
    if (state.focusRunning) opts.hideBubble();
  }

  function trigger(siteLabel: string, tabId: number) {
    cancel();
    state.guardActive = true;
    if (opts.toast) opts.toast.hidden = true;
    opts.setBubble(`No ${siteLabel}.`, 3000);
    const pc = catWindow(opts.frames.heroFrame)?.PC;
    const aim = positionArm();
    pc?.swatAim?.(aim.dx, aim.dy);
    pc?.swat?.('nono');

    guardTimers.push(
      window.setTimeout(() => {
        if (opts.armSvg) opts.armSvg.dataset.state = 'reach';
        opts.browserPop?.classList.add('guard-shake');
        pc?.armOut?.(aim.dx < 0 ? 'L' : 'R', { x: 260, y: 74, front: false }, true);
        cancelArm = playPawArc(heroArmOpts(), {
          reachMs: 600,
          holdMs: 280,
          retractMs: 700,
          onHit: () => {
            if (opts.armSvg) opts.armSvg.dataset.state = 'hit';
            opts.browserPop?.classList.remove('guard-shake');
            state.guardHitInProgress = true;
            opts.closeTab(tabId, true);
            if (opts.toast) {
              opts.toast.textContent = `Closed ${siteLabel}. Back to focus.`;
              opts.toast.hidden = false;
            }
            opts.setBubble('Back to focus.', 2200);
          },
          onDone: () => {
            state.guardHitInProgress = false;
            resetArm();
            pc?.armIn?.();
            pc?.swat?.('done');
            guardTimers.push(
              window.setTimeout(() => {
                state.guardActive = false;
                if (opts.toast) opts.toast.hidden = true;
              }, 1100)
            );
          },
        });
      }, 420)
    );
  }

  return { cancel, trigger };
}
