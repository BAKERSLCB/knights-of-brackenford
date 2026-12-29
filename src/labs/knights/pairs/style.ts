// src/labs/knights/pairs/style.ts — what the pairs lab adds to the pairs screen: the panel for choosing both sides.
// Goes between the art lab's stylesheet and the screen's own.
export const PAIRS_LAB_CSS = `
.pf .pf-panel { position: absolute; left: 50%; top: calc(var(--t) + 58px); transform: translateX(-50%); width: min(780px, calc(100% - max(16px, var(--l) + var(--r) + 16px))); max-height: calc(100% - var(--t) - var(--b) - 64px); overflow: hidden auto; padding: 10px 12px; border-radius: 10px; background: var(--panel); border: 1px solid var(--line); display: grid; gap: 8px; }
.pf .pf-panel:focus { outline: none; }
.pf .pf-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.pf .pf-form fieldset { min-width: 0; margin: 0; padding: 0; border: 0; display: grid; gap: 6px; align-content: start; }
.pf .pf-form legend { padding: 0 0 4px; font: 400 21px/1 "Jersey 10", "Inter", sans-serif; }
.pf .pf-row { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 5px; }
.pf .pf-form select { min-width: 0; height: 44px; padding: 0 6px; border-radius: 6px; border: 1px solid var(--line); background: var(--raised); color: var(--text); font: 600 13px "Inter", system-ui, sans-serif; }
.pf .pf-foot { display: flex; gap: 6px; justify-content: flex-end; }
@media (orientation: portrait) { .pf .pf-form { grid-template-columns: minmax(0, 1fr); } .pf .pf-panel { top: calc(var(--t) + 106px); max-height: calc(100% - var(--t) - var(--b) - 112px); } }
`;
