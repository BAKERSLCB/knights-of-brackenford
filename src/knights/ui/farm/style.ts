export const MARKET_CSS = `
.kn .fm-art { width: 44px; height: 38px; flex: none; object-fit: contain; image-rendering: pixelated; }
.kn .fm-lot { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 12px; }
.kn .fm-lot .fm-art { width: 72px; height: 70px; }
.kn .fm-lot canvas { filter: drop-shadow(0 3px 0 rgba(33,22,26,.15)); }
.kn .fm-mark { padding: 4px 9px; border-radius: 5px; color: var(--kn-mixed); background: var(--kn-paper); }
.kn .fm-card { justify-content: flex-start; }
.kn .fm-card > .kn-btn:last-child { margin-top: auto; }
.kn .fm-shelf { display: grid; gap: var(--kn-size-gap); grid-template-columns: repeat(2,minmax(0,1fr)); align-items: start; }
.kn .fm-shelf > .sb-card { height: 100%; }
.kn .fm-selected { color: var(--kn-gold); }
.kn .fm-sign .kn-btn { max-width: 100%; }
.kn .fm-ask { max-width: 670px; margin: 0 auto; width: 100%; }
.kn .fm-bin { display: flex; gap: 3px; height: 10px; }
.kn .fm-bin > i { flex: 1; background: var(--kn-line); border-radius: 1px; }
.kn .fm-bin > .fm-full { background: currentColor; }
@media (orientation: landscape) and (max-height: 460px) {
  .kn .fm-lot .fm-art { width: 52px; height: 48px; }
  .kn .fm-art { width: 38px; height: 31px; }
}
@media (max-width: 580px) { .kn .fm-shelf { grid-template-columns: minmax(0,1fr); } }
`;
