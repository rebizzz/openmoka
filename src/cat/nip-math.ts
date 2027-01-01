// Catnip timing curve and easing helpers.

export const NIP_T = { tilt: 0.78, burst: 1.5, mash: 1.55, mashEnd: 3.6, bliss: 3.9, sleep: 6.8, land: 7.65, wake: 10.2, wakeLen: 0.9 };
export const nipClamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const nipLerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const nipSm = (t: number, a: number, b: number) => {
  const u = nipClamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};
export const nipBack = (u: number, s = 1.9) => 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2);
export const nipInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
export const nipKick = (t: number, t0: number, amp: number, f: number, d: number) =>
  t < t0 ? 0 : amp * Math.exp(-d * (t - t0)) * Math.cos(2 * Math.PI * f * (t - t0));
export const nipPulse = (t: number, a: number, len: number) =>
  t < a || t > a + len ? 0 : Math.sin((Math.PI * (t - a)) / len);
