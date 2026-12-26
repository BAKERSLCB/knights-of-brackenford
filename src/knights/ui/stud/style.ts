// The book uses the same night and paper palettes and text settings as the rest of the house.
export const STUD_CSS = `
.kn.sb-cinema .kn-body { overflow: hidden; padding: 0; }
.kn.sb-cinema .kn-head h1, .kn .sb-place, .kn .sb-cast strong { white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
.kn.sb-cinema .kn-status { min-width: 0; max-width: 50%; }
.kn .sb-field, .kn .sb-field canvas { display: block; width: 100%; height: 100%; image-rendering: pixelated; }
.kn.sb-cinema .kn-thumbs { align-items: center; }
.kn.sb-cinema .kn-thumbs .sb-strip { flex: 1; min-width: 0; display: grid; grid-template-columns: minmax(0,1fr) minmax(min-content,.92fr) minmax(0,1fr); align-items: center; gap: 8px; }
.kn .sb-cast { display: grid; min-width: 0; line-height: 1.05; }
.kn .sb-cast:last-child { text-align: right; }
.kn.sb-comparison .kn-head h1 { color: var(--kn-good); }
.kn.sb-comparison.sb-if .kn-head h1 { color: var(--kn-gold); }
.kn.sb-comparison .kn-head .kn-btn { flex: none; }
@media (max-width: 820px) { .kn.sb-comparison .sb-place { display: none; } }
.kn .sb-score { color: var(--kn-gold); text-align: center; font-size: var(--kn-text-small); line-height: 1.1; overflow-wrap: anywhere; }
@media (max-width: 720px) {
  .kn.sb-cinema .kn-thumbs .sb-strip { gap: 4px; font-size: var(--kn-text-small); }
  .kn.sb-cinema .kn-thumbs .kn-btn { min-width: 60px; padding-inline: 7px; }
}
.kn.sb-book { --sb-gap: 10px; }
.sb-book .kn-body { background: linear-gradient(115deg, rgba(98,145,126,.12), transparent 55%), var(--kn-ink); }
.kn .sb-body { display: grid; gap: var(--sb-gap); max-width: 1140px; margin: 0 auto; min-width: 0; }
.kn .sb-grid { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr) minmax(0,1.12fr); gap: var(--sb-gap); align-items: stretch; }
.kn .sb-days { grid-template-columns: minmax(0,2fr) minmax(0,3fr); align-items: start; }
.kn .sb-half { grid-template-columns: repeat(2,minmax(0,1fr)); }
.kn .sb-card { display: flex; flex-direction: column; min-width: 0; gap: 7px; padding: 10px; overflow-wrap: anywhere; }
.kn .sb-card.kn-paper { box-shadow: inset 0 0 0 3px var(--kn-panel), inset 0 0 0 4px var(--kn-line); padding: 12px 14px; }
.kn .sb-card h2 { font-size: var(--kn-text-title); }
.kn .sb-card h3 { font-size: var(--kn-text-name); }
.kn .sb-key { font-weight: 700; font-size: var(--kn-text-small); letter-spacing: .06em; text-transform: uppercase; color: var(--kn-gold); }
.kn .sb-row { display: flex; align-items: center; gap: 9px; min-width: 0; }
.kn .sb-row > :not(canvas) { min-width: 0; }
.kn .sb-wrap { flex-wrap: wrap; }
.kn .sb-space { justify-content: space-between; }
.kn .sb-stack { display: grid; gap: 3px; min-width: 0; align-content: start; }
.kn .sb-avatar { display: block; width: 88px; height: auto; max-width: 43%; aspect-ratio: 88/72; border-radius: 5px; image-rendering: pixelated; flex: none; }
.kn .sb-summary { padding-block: 3px; }
.kn .sb-summary .sb-stack { flex: 1; }
.kn .sb-stats { display: grid; gap: 3px; min-width: 0; flex: 1; }
.kn .sb-stat { display: flex; justify-content: space-between; gap: 4px; align-items: center; font-size: var(--kn-text-small); }
.kn .sb-stat.sb-gift { font-weight: 800; color: var(--kn-gold); }
.kn .sb-bars { display: flex; gap: 2px; flex: 1; justify-content: end; }
.kn .sb-bars i { display: block; width: 17%; max-width: 15px; min-width: 4px; height: 8px; background: var(--kn-line); border-radius: 1px; }
.kn .sb-bars i.sb-lit { background: currentColor; }
.kn .sb-stat strong { min-width: 1ch; font-variant-numeric: tabular-nums; font-weight: 700; }
.kn .sb-card select { width: 100%; max-width: 100%; min-width: 0; padding-inline: 8px; font-weight: 650; text-overflow: ellipsis; }
.kn .sb-card label { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.kn .sb-card input { width: 100%; flex: 1 1 0; min-width: 0; }
.kn .sb-card input + .kn-btn { flex: none; }
.kn .sb-card.kn-paper :is(.sb-key,.sb-stat.sb-gift,.sb-knot,.sb-bold) { color: var(--kn-mixed); }
.kn .sb-card select {
  -webkit-appearance: none; appearance: none; min-height: var(--kn-size-tap); padding-right: 26px;
  background-image: linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(135deg,currentColor 50%,transparent 50%);
  background-position: calc(100% - 14px) 52%,calc(100% - 9px) 52%;
  background-size: 5px 5px; background-repeat: no-repeat;
}
.kn .sb-card input::placeholder { color: var(--kn-soft); }
@media (orientation: landscape) and (max-height: 440px) {
  .kn .sb-step { display: flex; align-items: baseline; gap: 5px; padding: 4px 7px; }
  .kn .sb-step small { flex: none; }
  .kn .sb-key { letter-spacing: .025em; }
  .kn .sb-card .sb-summary { padding: 0; }
  .kn .sb-card h2 { line-height: .94; }
  .kn .sb-card { line-height: 1.27; }
  .kn .sb-milestones { font-size: var(--kn-text-small); }
}
.kn .sb-card .kn-btn { padding-inline: 10px; }
.kn .sb-banner { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 5px 12px; min-width: 0; padding: 9px 12px; border-left: 4px solid var(--kn-gold); background: var(--kn-panel); border-radius: 4px 9px 9px 4px; }
.kn .sb-banner strong { color: var(--kn-gold); }
.kn .sb-banner .sb-desc { flex: 1 1 300px; min-width: 0; }
.kn .sb-foot { display: flex; align-items: center; gap: var(--kn-size-gap); }
.kn .sb-foot small { max-width: 230px; }
.kn .sb-tabs .kn-btn { padding-inline: 12px; }
.kn .sb-tile.kn-btn { flex-direction: row; justify-content: flex-start; gap: 8px; text-align: left; width: 100%; min-width: 0; overflow-wrap: anywhere; }
.kn .sb-tile [data-bars] { margin-left: auto; text-align: right; }
.kn .sb-tile[aria-pressed="true"] small { color: inherit; }
.kn .sb-tile .sb-avatar { width: 56px; }
.kn .sb-list { display: grid; gap: var(--kn-size-gap); min-width: 0; }
.kn .sb-list .kn-btn { white-space: normal; }
.kn .sb-milestones { display: grid; overflow: hidden; grid-template-columns: repeat(4, minmax(0,1fr)); background: var(--kn-panel); border: 1px solid var(--kn-line); border-radius: 9px; }
.kn .sb-step { padding: 6px 10px; border-right: 1px solid var(--kn-line); }
.kn .sb-step:last-child { border-right: none; }
.kn .sb-step[aria-current] { background: var(--kn-gold); color: var(--kn-onGold); }
.kn .sb-step[aria-current] small { color: inherit; }
.kn .sb-step strong, .kn .sb-step small { display: block; }
.kn .sb-rule { background: var(--kn-line); height: 1px; border: none; margin: 2px 0; }
.kn .sb-tree { align-items: start; }
.kn .sb-branch { position: relative; }
.kn .sb-branch::before { content: ''; position: absolute; inset: 0 auto 0 calc(0px - var(--sb-gap)); height: 2px; width: var(--sb-gap); background: var(--kn-gold); margin: auto 0; }
.kn .sb-quiet { color: var(--kn-soft); font-size: var(--kn-text-small); }
.kn .sb-foot .kn-btn { max-width: 290px; }
.kn .sb-bold { color: var(--kn-gold); }
.kn .sb-grow { flex: 1; }
.kn .sb-knot { padding: 3px 7px; font-size: var(--kn-text-small); font-weight: 700; color: var(--kn-gold); border-radius: 5px; border: 1px solid var(--kn-line); }
.kn .sb-card .kn-btn.sb-active { border-color: var(--kn-gold); }
@media (max-height: 475px) {
  .kn .sb-days .sb-card { gap: 4px; }
  .kn .sb-days .sb-rule { margin: 0; }
  .kn .sb-days .sb-outcome { row-gap: 2px; }
  .kn .sb-days .sb-history .sb-avatar { width: 70px; }
}
@media (min-width: 950px) and (min-height: 510px) {
  .kn.sb-book { --sb-gap: 16px; }
  .kn .sb-card { padding: 16px; gap: 12px; }
  .kn .sb-card.kn-paper { padding: 16px 18px; }
  .kn .sb-avatar { width: 132px; }
  .kn .sb-stat { font-size: var(--kn-text-body); }
  .kn .sb-body { padding-block: 12px; }
}
@media (max-width: 885px) {
  .kn.sb-book { --sb-gap: 8px; }
  .kn .sb-card { gap: 5px; padding: 8px; }
  .kn .sb-card.kn-paper { padding: 10px; }
  .kn .sb-tabs .kn-btn { padding-inline: 8px; }
  .kn .sb-tabs { gap: 8px; }
  .kn .sb-tile.kn-btn { padding: 5px 8px; }
  .kn .sb-foot .kn-main { min-width: 98px; padding-inline: 10px; }
}
@media (max-width: 740px) {
  .kn .sb-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .kn .sb-grid > :nth-child(3) { grid-column: 1/-1; }
  .kn .sb-branch::before { display: none; }
  .kn .sb-tabs .kn-mark { display: none; }
  .kn .sb-foot .kn-btn { max-width: 200px; }
  .kn .sb-foot .sb-extra { display: none; }
  .sb-book .kn-thumbs { gap: 8px; }
}
@media (max-width: 570px) {
  .kn .sb-grid { grid-template-columns: minmax(0,1fr); }
  .kn .sb-tabs { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); width: 100%; }
  .kn .sb-tabs .kn-btn { padding-inline: 2px; font-size: var(--kn-text-body); }
  .sb-book .kn-thumbs { flex-direction: column; align-items: stretch; }
  .sb-book .kn-thumbs > div:last-child { justify-content: stretch; width: 100%; }
  .kn .sb-foot, .kn .sb-foot .kn-btn { flex: 1; max-width: none; }
  .kn .sb-foot:empty, .sb-book .kn-thumbs > div:last-child:empty { display: none; }
  .kn .sb-milestones { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .sb-book .kn-head, .sb-book .kn-head .kn-status { gap: 6px; }
  .sb-book .kn-head .kn-status { font-size: var(--kn-text-small); }
}
`;
