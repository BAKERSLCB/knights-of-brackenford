// src/knights/pairs/screen/style.ts — the strips over the field, on top of the joust screen's stylesheet: both
// sides along the top, what just happened, and a dock once it's over. 844×390 first. Every rule starts from .pf.
export const PAIRS_CSS = `
.jl.pf { display: block; padding: 0; background: #6bbd45; overscroll-behavior: none; touch-action: manipulation; }
.pf .pf-stage { position: absolute; inset: 0; overflow: hidden; }
.pf .pf-stage canvas { display: block; width: 100%; height: 100%; }
.jl.pf button, .jl.pf a { min-height: 44px; min-width: 44px; }
.jl.pf button:disabled { opacity: .45; }
.jl.pf button.pf-go { background: var(--gold); border-color: var(--gold); color: #2a1c10; }

.pf .pf-top { position: absolute; inset: 0 0 auto; display: flex; gap: 6px; align-items: center; padding: calc(var(--t) + 4px) max(8px, var(--r)) 4px max(8px, var(--l)); background: var(--ink); }
.pf .pf-team { flex: 1 1 0; min-width: 0; display: flex; align-items: center; gap: 7px; }
.pf .pf-right { flex-direction: row-reverse; text-align: right; }
.pf .pf-faces { display: flex; gap: 5px; flex: none; }
.pf .pf-man { position: relative; width: 46px; height: 44px; border-radius: 6px; overflow: hidden; background: #cdb48d; border: 2px solid var(--cloth); display: grid; grid-template-rows: minmax(0, 1fr) 6px 3px; }
.pf .pf-left .pf-man { box-shadow: 0 2px 0 #fffaf0; } .pf .pf-right .pf-man { box-shadow: 0 2px 0 #e8483a; }
.pf .pf-man > :first-child { width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; min-height: 0; }
.pf .pf-man i { display: block; background: var(--ink); }
.pf .pf-man i::before { content: ""; display: block; height: 100%; }
.pf .pf-health::before { width: calc(var(--health, 1) * 100%); background: #8fdc6a; }
.pf .pf-wind::before { width: calc(var(--wind, 1) * 100%); background: #7cc4f2; }
.pf .is-low .pf-health::before { background: #ff6a4c; } .pf .is-puffed .pf-wind::before { background: #fff; }
.pf .pf-man.is-down { opacity: .45; } .pf .is-down > :first-child { filter: grayscale(1); }
.pf .pf-doing { min-width: 0; font-size: 12px; line-height: 15px; color: var(--soft); }
.pf .pf-doing.is-off { color: #ffb59b; }
.pf .pf-mid { flex: none; width: 128px; display: grid; gap: 2px; justify-items: center; text-align: center; }
.pf .pf-badge { font: 400 21px/20px "Jersey 10", "Inter", sans-serif; white-space: nowrap; }
.pf .pf-badge.is-hot { color: var(--gold); }
.pf .pf-sub { max-width: 100%; font-size: 11px; line-height: 14px; color: var(--soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.pf .pf-caller { position: absolute; top: calc(var(--t) + 52px); left: 50%; transform: translateX(-50%); width: max-content; max-width: calc(100% - max(16px, var(--l) + var(--r) + 16px)); padding: 3px 16px 4px; background: var(--panel); color: var(--text); font: 400 20px/1.1 "Jersey 10", "Inter", sans-serif; text-align: center; border-radius: 0 0 8px 8px; pointer-events: none; }
.pf .pf-caller.is-good { background: #2d6a35; color: #eaffdf; } .pf .pf-caller.is-bad { background: #8c2f2a; color: #ffeae2; }

.pf .pf-dock { position: absolute; inset: auto 0 0; padding: 7px max(8px, var(--r)) calc(7px + var(--b)) max(12px, var(--l)); background: var(--ink); display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: 10px; }
.pf .pf-said { min-width: 0; display: grid; gap: 4px; }
.pf .pf-verdict { font: 400 22px/1.05 "Jersey 10", "Inter", sans-serif; color: var(--gold); }
.pf .pf-told { list-style: none; margin: 0; padding: 0; max-height: min(92px, 30dvh); overflow: hidden auto; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3px 14px; font-size: 13px; line-height: 17px; }
.pf .pf-told li { display: grid; grid-template-columns: 14px minmax(0, 1fr) auto; }
.pf .pf-told li:not([class]) { grid-template-columns: 1fr; }
.pf .pf-told .is-good span { color: #8fdc6a; } .pf .pf-told .is-bad span { color: #ff9c80; } .pf .pf-told span { font-size: 9px; }
.pf .pf-told b { color: var(--soft); font-weight: 600; font-variant-numeric: tabular-nums; }
.pf .pf-buttons { display: flex; gap: 6px; }

@media (max-width: 760px) { .pf .pf-mid { width: 92px; } .pf .pf-man { width: 40px; } .pf .pf-doing { font-size: 11px; line-height: 13px; } }
/* Upright: the two sides on a row of their own, and the dock in one column. */
@media (orientation: portrait) {
  .pf .pf-top { flex-wrap: wrap; } .pf .pf-mid { order: -1; flex: 1; justify-items: start; text-align: left; } .pf .pf-top > button, .pf .pf-top > a { order: -1; } .pf .pf-team { flex: 1 1 40%; }
  .pf .pf-caller { top: calc(var(--t) + 102px); width: 100%; max-width: 100%; border-radius: 0; }
  .pf .pf-dock { grid-template-columns: minmax(0, 1fr); } .pf .pf-told { grid-template-columns: minmax(0, 1fr); max-height: 30dvh; } .pf .pf-buttons button { flex: 1; }
}
`;
