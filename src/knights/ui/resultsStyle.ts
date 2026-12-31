// Two places in the paper. The names may wrap, so keep the two strips the same height.
export const RESULTS_CSS = `
.kh .kr-post {
  grid-column: 1 / -1; display: grid; grid-template-columns: min(34%, 228px) minmax(0, 1fr);
  background: var(--kn-panel); border: 2px solid #53323a; border-radius: 7px; overflow: hidden;
}
.kh .kr-post:first-child { margin: -10px -12px 0; border-radius: 10px 10px 0 0; }
.kr-window { position: relative; min-height: 98px; background: #211f42; }
.kr-window canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; image-rendering: pixelated; object-fit: cover; }
.kr-skip { position: absolute; inset: 0; display: flex; align-items: flex-end; justify-content: flex-start;
  cursor: pointer; padding: 4px; border: 0; color: var(--kn-text); background: transparent; touch-action: manipulation; }
.kr-skip span { padding: 2px 7px; border: 1px solid var(--kn-edge); border-radius: 4px; background: var(--kn-ink); font: 600 var(--kn-text-small)/1.1 "Inter", system-ui, sans-serif; }
.kr-skip:focus-visible { outline: 3px solid var(--kn-gold); outline-offset: -3px; }
.kr-table { display: grid; align-content: center; padding: 3px 6px 5px; }
.kr-table header { display: flex; align-items: center; gap: 8px; justify-content: space-between; padding: 0 4px 3px; }
.kr-table h3 { color: var(--kn-gold); }
.kr-table header > small:last-child { margin-left: auto; }
.kr-table ol { display: grid; grid-template-rows: 1fr 1fr; list-style: none; margin: 0; padding: 0; }
.kr-table li { position: relative; display: grid; align-items: center; gap: 7px; padding: 2px 5px 2px 4px;
  grid-template-columns: auto minmax(0, 1fr) auto 3ch; background: var(--kn-ink); border-left: 4px solid var(--cloth);
  border-block: 1px solid var(--kn-panel); box-shadow: inset 2px 0 var(--trim); font-variant-numeric: tabular-nums; }
.kr-table li:first-child { z-index: 1; transform-origin: right center; --kr-pass: .1; }
.kr-table li.kr-you { background: var(--kn-raised); }
.kr-table li.kr-you b { color: var(--kn-gold); }
.kr-table b { overflow-wrap: anywhere; font-weight: 700; line-height: 1.13; }
.kr-rank { display: flex; align-items: center; justify-content: flex-end; gap: .25em; min-width: 4.7em; font-weight: 700; white-space: nowrap; }
.kh .kr-rank .kh-moved { margin: 0; width: .66em; height: .55em; }
.kr-points { text-align: right; }
.kh .kr-quote { grid-column: 1 / -1; text-align: center; background: #382434; border-top: 1px solid #ac6c49;
  padding: 3px 5px; font-size: var(--kn-text-body); line-height: 1.2; }
.kr-quote b { color: var(--kn-gold); }
@container kn-page (max-width: 560px) {
  .kr-table { padding: 2px 4px; }
  .kr-table header { padding-block-end: 1px; }
  .kr-table li { gap: 5px; }
  .kr-table li:first-child { --kr-pass: .135; }
  .kr-table b { font-size: var(--kn-text-small); }
  .kh .kr-table li > .kh-face { width: 28px !important; height: 28px !important; }
}
`;
