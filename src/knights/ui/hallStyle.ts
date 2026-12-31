// The book leaves both halves scrollable, including at Larger text. The six hooks fit the wall.
export const HALL_CSS = `
.kn .hl-book { height: 100%; display: grid; grid-template-columns: clamp(176px, 29%, 260px) minmax(0,1fr); gap: 12px; }
.kn .hl-list, .kn .hl-sheet, .kn .hl-choices { overflow: hidden auto; overscroll-behavior: contain; display: grid; align-content: start; gap: var(--kn-size-gap); padding: 4px 5px 14px; min-height: 0; }
.kn .hl-list .kn-btn, .kn .hl-choices .kn-btn { flex-direction: row; align-items: center; justify-content: flex-start; width: 100%; padding: 6px 10px; text-align: left; gap: 9px; }
.kn .hl-name { display: grid; min-width: 0; gap: 3px; overflow-wrap: anywhere; }
.kn .hl-name b, .kn .hl-hook b, .kn .hl-year b, .kn .hl-stat b { font: 400 var(--kn-text-name)/1 var(--kn-pixel); }
.kn .hl-list .kn-btn[aria-pressed=true] small { color: var(--kn-onGold); }
.kn .hl-sheet { border: 2px solid #a26b3b; background: #f2dfb6; color: #362235; box-shadow: inset 0 0 0 3px #e8c897; border-radius: 5px; padding: 12px 16px 18px; }
.kn .hl-sheet small { color: #634035; }
.kn .hl-initial { display: grid; place-items: center; color: var(--kn-gold); font: 400 var(--kn-text-title)/1 var(--kn-pixel); }
.kn .hl-sitter { display: flex; gap: 12px; align-items: center; overflow-wrap: anywhere; }
.kn .hl-sitter h2 { font-size: var(--kn-text-title); }
.kn .hl-sheet .hl-sitter p { font-weight: 700; color: #734333; }
.kn .hl-sitter h2 + p { margin-top: 0; }
.kn .hl-sheet.nrl-scroll-more, .kn .hl-list.nrl-scroll-more { mask-image: linear-gradient(#000 calc(100% - 16px), transparent); }
.kn .hl-sitter > div { display: grid; gap: 2px; }
.kn .hl-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 3px; padding: 8px 0; border-block: 1px solid #bd9760; }
.kn .hl-stat { display: grid; align-content: start; text-align: center; }
.kn .hl-stat b { font-size: var(--kn-text-title); }
.kn .hl-stat + .hl-stat { border-left: 1px solid #d6b57d; }
.kn .hl-year { display: grid; gap: 3px; padding: 8px 0; border-top: 1px solid #cfaa72; }
.kn .hl-year strong { color: #734333; }
.kn .hl-medal { color: #69422d; font-weight: 700; }
.kn .hl-memorial { font-style: italic; border-left: 4px solid #362235; padding-left: 10px; }
.kn .hl-ride { width: fit-content; }
.kn .hl-gallery { display: grid; height: 100%; min-height: min-content; grid-template-rows: auto minmax(0,1fr); gap: 6px; }
.kn .hl-gallery p { text-align: center; }
.kn .hl-wall { display: grid; grid-template-columns: repeat(6,minmax(0,1fr)); gap: 6px; align-content: center; padding: 6px; background: #251923; border-block: 3px double #ad6d43; }
.kn .hl-hook.kn-btn { display: flex; min-width: 0; width: 100%; background: #382531; padding: 2px 2px 8px; align-self: stretch; gap: 8px; justify-content: start; border: 1px solid #935731; }
.kn .hl-hook b { display: block; overflow-wrap: anywhere; color: var(--kn-gold); }
.kn .hl-frame { display: block; position: relative; width: 100%; max-width: min(145px, 33vh); aspect-ratio: 64/78; flex: none; }
.kn .hl-frame > canvas { width: 100%; height: 100%; image-rendering: pixelated; }
.kn .hl-frame > :is(.kh-face, .kh-stone) { position: absolute; top: 27%; left: 19%; width: 62% !important; height: auto !important; aspect-ratio: 1; }
.kn .hl-ride-intro { display: grid; gap: 10px; width: min(100%,560px); margin: 0 auto; }
.kn .hl-ride-intro h2 { color: var(--kn-gold); }
.kn .hl-choices { overflow: visible; grid-template-columns: repeat(auto-fit, minmax(min(205px, 100%), 1fr)); padding: 0; }
@media (max-width: 700px) {
  .kn .hl-book { grid-template-columns: 162px minmax(0,1fr); gap: 6px; }
  .kn .hl-list .kn-btn { padding: 5px; gap: 6px; }
  .kn .hl-list .kh-face { width: 34px !important; height: 34px !important; }
  .kn .hl-sheet { padding: 8px 10px 18px; gap: 6px; }
  .kn .hl-sitter { gap: 8px; }
  .kn .hl-ride-intro { gap: 5px; }
  .kn .hl-ride-intro p { font-size: var(--kn-text-small); }
  .kn .hl-choices .kn-btn { padding: 4px 7px; gap: 6px; }
  .kn .hl-ride-intro h3 { font-size: var(--kn-text-body); }
  .kn .hl-sitter :is(.kh-face, .kh-stone) { width: 56px !important; height: 56px !important; }
  .kn .hl-stats { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .kn .hl-stat:nth-child(3) { border: none; }
  .kn .hl-wall { grid-template-columns: repeat(3,minmax(0,1fr)); }
  .kn .hl-hook.kn-btn { flex-direction: row; padding: 3px; gap: 5px; }
  .kn .hl-frame { width: min(38%, 50px); }
}
`;
