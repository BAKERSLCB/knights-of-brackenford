// src/knights/beasts/screen/style.ts — what a beast fight adds to the pairs screen's stylesheet: one knight on the left, and a likeness
// of whatever is in the pen on the right.
export const BEASTS_CSS = `
.pf.bf .pf-right .pf-man { background: #8c7a5c; }
.pf.bf .pf-right .pf-health { grid-row: 2 / 4; }
.pf.bf .pf-right .pf-health::before { background: #e8483a; }
.pf.bf .pf-man > canvas { image-rendering: pixelated; object-fit: contain; object-position: 50% 50%; }
/* A pack has three faces to fit in. */
.pf.bf .pf-right .pf-man:not(:only-child) { width: 31px; }
.pf.bf .pf-doing b { display: block; color: var(--text); font-weight: 600; }
`;
