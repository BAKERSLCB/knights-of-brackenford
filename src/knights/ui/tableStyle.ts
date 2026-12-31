// src/knights/ui/tableStyle.ts — the barn takes the whole screen, just like the lists.
export const TABLE_CSS = `
.kh:has(> .kh-over > .kh-fill > .lt) > :is(.kh-rail, .kh-menu) { display: none; }
.kh:has(> .kh-over > .kh-fill > .lt) > .kh-over { left: 0; --kn-notch-l: initial; }
.lt { height: 100%; display: flex; flex-direction: column; overflow: hidden; background: #211720; }
.lt-head { display: grid; grid-template-columns: 1fr auto 1fr; place-items: center; gap: 8px;
  padding: calc(6px + env(safe-area-inset-top, 0px)) var(--kn-side-r) 6px var(--kn-side-l); border-bottom: 2px solid #945336; background: #341f28; }
.lt-head h1 { color: #ffdf95; text-align: center; }
.lt-head > span { justify-self: start; font: 400 var(--kn-text-name)/1 var(--kn-pixel); color: #f4d6aa; }
.lt-toasts { justify-self: end; display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 5px; max-width: 100%; }
.lt-toasts i { width: 12px; height: 6px; border: 1px solid #986954; background: #45272a; }
.lt-toasts .lt-done { background: #c27a43; border-color: #c27a43; } .lt-toasts .lt-current { background: #ffdf95; border-color: #ffdf95; }
.lt-stage { position: relative; flex: 1; display: flex; align-items: center; justify-content: center; min-height: 0; background: #271824; }
.lt-stage canvas { display: block; width: 100%; height: 100%; image-rendering: pixelated; }
.lt-stage .lt-barn { object-fit: contain; }
.lt-caption { text-align: center; background: #361f25; color: #ffedc9; border-top: 2px solid #975737;
  padding: 6px var(--kn-side-r) 7px var(--kn-side-l); overflow-wrap: anywhere; }
.lt-caption h2 { color: #ffda71; font-size: var(--kn-text-title); }
.lt-caption p { font-weight: 500; line-height: 1.25; margin-top: 2px; }
.lt .kn-thumbs { align-items: center; background: #221821; gap: var(--kn-size-gap); border-top: 1px solid #744135; }
.lt .kn-thumbs > div { align-items: center; }
.lt-list, .lt-road { flex: 1; min-height: 0; overflow: hidden auto; overscroll-behavior: contain; }
.lt-list { padding: var(--kn-size-edge) var(--kn-side-r) var(--kn-size-edge) var(--kn-side-l); display: grid; gap: var(--kn-size-gap);
  align-content: safe center; grid-auto-rows: max-content; grid-template-columns: repeat(auto-fit, minmax(min(235px,100%),1fr)); }
.lt-list .lt-pick { display: flex; flex-direction: row; align-items: center; gap: 12px; text-align: left; justify-content: flex-start; padding: 6px 10px; }
.lt-pick > span + span { display: block; min-width: 0; overflow-wrap: anywhere; }
.lt-pick b { display: block; font: 400 var(--kn-text-name)/1 var(--kn-pixel); }
.lt-pick small { display: block; color: inherit; font-weight: 500; margin-top: 3px; }
.lt-road { position: relative; }
.lt-map { margin: 0; position: relative; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: repeat(3, auto);
  align-items: center; list-style: none; min-height: 100%; isolation: isolate; padding: 0 max(0px, var(--kn-side-r) - 12px) 0 max(0px, var(--kn-side-l) - 12px); }
.lt-map canvas { image-rendering: pixelated; display: block; }
.lt-map > canvas { position: absolute; inset: 0; width: 100%; height: 100%; z-index: -1; }
.lt-map li { display: flex; align-items: center; margin: 5px clamp(8px, 2vw, 42px); padding: 4px 7px; gap: 6px;
  background: #ffedba; border: 2px solid #916346; border-radius: 5px; box-shadow: 0 3px #7f523a; color: #41262a; }
.lt-map li.lt-trod { background: #ffe5a4; border-color: #573428; }
.lt-map li.lt-here { background: #ffd467; border-color: #402431; box-shadow: 0 3px #623426, 0 0 0 3px #fff0bc; }
.lt-map li canvas { width: clamp(26px, 5vw, 52px); height: auto; flex: none; }
.lt-map b { display: block; font: 400 var(--kn-text-name)/.96 var(--kn-pixel); overflow-wrap: anywhere; }
.lt-map small { color: #633a28; font-weight: 700; line-height: 1.1; display: block; }
@media (max-width: 700px) {
  .lt-toasts { gap: 3px; } .lt-toasts i { width: 8px; }
  .lt .kn-thumbs .kn-btn { padding-inline: 10px; }
  .lt-map li { padding-inline: 4px; gap: 4px; margin-block: 3px; }
}
@media (max-height: 365px) {
  .lt-head, .lt-caption { padding-block: 3px; }
  .lt .kn-thumbs { padding-block: 4px max(4px, env(safe-area-inset-bottom, 0px)); }
  .lt-list .lt-pick { padding-block: 4px; }
}
`;
