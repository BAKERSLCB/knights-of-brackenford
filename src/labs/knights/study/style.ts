// src/labs/knights/study/style.ts — a motion study's page: the picture, and under it one row of buttons that never covers it.
// Laid out for a phone on its side, down to 667 by 375. Goes on top of KNIGHTS_LAB_CSS.
export const STUDY_CSS = `
.kl.ks { grid-template: minmax(0, 1fr) auto / minmax(0, 1fr); padding: var(--t) 0 0; }
.ks-stage { min-width: 0; min-height: 0; overflow: hidden; display: grid; place-items: center; background: #0e1322; position: relative; }
.ks-stage canvas { display: block; touch-action: manipulation; }
.ks-wait { position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%); padding: 6px 12px; border-radius: 6px; background: var(--panel); color: var(--text); font: 400 18px/1 "Jersey 10", "Inter", sans-serif; }
.ks-bar { display: flex; align-items: center; gap: 4px; min-width: 0; background: var(--panel); padding: 4px calc(6px + var(--r)) calc(4px + var(--b)) calc(6px + var(--l)); }
.kl .ks-bar button, .kl .ks-bar a.kl-back { flex: none; min-width: 44px; min-height: 44px; padding: 0 6px; }
.kl .ks-bar button.ks-play { min-width: 52px; background: var(--gold); border-color: var(--gold); color: #2a1c10; }
.ks-bar svg { width: 20px; height: 20px; fill: currentColor; display: block; pointer-events: none; }
.ks-speeds { display: flex; flex: none; gap: 2px; }
.ks-scrub { position: relative; flex: 1 1 0; min-width: 96px; height: 48px; }
.ks-label { position: absolute; inset: 1px 4px auto; display: flex; justify-content: space-between; gap: 8px; pointer-events: none; font: 400 17px/1 "Jersey 10", "Inter", sans-serif; white-space: nowrap; }
.ks-label b { font-weight: 400; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.ks-label span { color: var(--soft); font-variant-numeric: tabular-nums; }
.ks-scrub input { position: absolute; inset: 2px 0 0; width: 100%; height: 46px; margin: 0; padding: 14px 0 0; box-sizing: border-box; background: none; -webkit-appearance: none; appearance: none; touch-action: none; cursor: pointer; }
.ks-scrub input::-webkit-slider-runnable-track { height: 6px; border-radius: 3px; background: linear-gradient(90deg, var(--gold) var(--done, 0%), var(--line) var(--done, 0%)); }
.ks-scrub input::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 18px; margin-top: -6px; border-radius: 50%; background: var(--text); border: 2px solid var(--ink); }
.ks-scrub input::-moz-range-track { height: 6px; border-radius: 3px; background: var(--line); } .ks-scrub input::-moz-range-progress { height: 6px; border-radius: 3px; background: var(--gold); }
.ks-ticks { position: absolute; left: 9px; right: 9px; bottom: 3px; height: 4px; pointer-events: none; } .ks-ticks i { position: absolute; width: 2px; height: 4px; margin-left: -1px; background: var(--soft); }
@media (max-width: 700px) { .ks-label { font-size: 15px; } .ks-bar { gap: 3px; } }
@media (orientation: portrait) { .ks-bar { flex-wrap: wrap; justify-content: center; } .ks-scrub { flex-basis: 100%; order: -1; } }
`;
