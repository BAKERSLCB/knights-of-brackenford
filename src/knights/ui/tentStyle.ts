// src/knights/ui/tentStyle.ts — what the tent adds to the shared stylesheet. 844×390 first: the two riders
// side by side, and under them one row of jobs for yours, all in view. Nothing stretches to fill a big
// window: it sits together in the middle. Upright, everything goes one above the other.
export const TENT_CSS = `
.kn-tent { min-height: 100%; max-width: 1040px; margin-inline: auto; display: grid; grid-template-columns: minmax(0, 1fr); align-content: center; gap: 10px; }
.kn-tent-kit { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.kn .kn-tent-rider { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 2px 12px; align-content: center; align-items: center; padding-block: 6px; }
.kn .kn-tent-rider:first-child { border-color: var(--kn-gold); }
.kn-tent-rider svg { display: block; width: 44px; height: 54px; }
.kn-tent-rider h2 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 8px; }
.kn-tent-rider ul { display: flex; flex-wrap: wrap; gap: 0 14px; line-height: 1.25; } .kn .kn-tent-rider small { display: block; margin-top: 2px; line-height: 1.2; } .kn .kn-tent-rider .kn-tent-whose { margin: 0; font-family: "Inter", system-ui, sans-serif; }
.kn .kn-tent-rider:first-child .kn-tent-whose { color: var(--kn-gold); }
.kn-tent-work { display: grid; gap: var(--kn-size-gap); }
.kn-tent-say { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 2px 14px; }
.kn-tent-jobs { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: var(--kn-size-gap); }
.kn .kn-tent-jobs .kn-btn { min-height: 72px; gap: 6px; padding: 6px 10px; }
.kn .kn-tent-jobs .kn-label { font: 400 var(--kn-text-name)/1 var(--kn-pixel); }
.kn .kn-tent-jobs .kn-btn[aria-pressed="true"] { background: var(--kn-raised); border-color: var(--kn-gold); color: var(--kn-text); box-shadow: inset 0 0 0 3px var(--kn-gold); }
@container kn-page (max-width: 640px) and (orientation: landscape) { .kn-tent { gap: 6px; } .kn .kn-tent-rider { padding-block: 1px; } .kn .kn-tent-jobs .kn-btn { gap: 4px; padding: 4px 6px; } }
@media (orientation: portrait) { .kn-tent { align-content: start; } .kn-tent-kit { grid-template-columns: minmax(0, 1fr); } .kn-tent-jobs { grid-auto-flow: row; } }
`;
