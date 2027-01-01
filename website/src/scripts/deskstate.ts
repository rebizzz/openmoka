export const HERO_FOCUS_SECS = 25 * 60;
export const HERO_BREAK_SECS = 5 * 60;

export interface HeroDeskState {
  focusRunning: boolean;
  breakMode: boolean;
  secondsLeft: number;
  guardOn: boolean;
  guardActive: boolean;
  guardHitInProgress: boolean;
}

export const createHeroDeskState = (): HeroDeskState => ({
  focusRunning: true,
  breakMode: false,
  secondsLeft: HERO_FOCUS_SECS,
  guardOn: true,
  guardActive: false,
  guardHitInProgress: false,
});

export const isHeroGuardActive = (state: HeroDeskState): boolean =>
  state.focusRunning && state.guardOn && !state.breakMode;
