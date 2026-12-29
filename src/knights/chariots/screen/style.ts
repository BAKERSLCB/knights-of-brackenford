// src/knights/chariots/screen/style.ts — the race, with its list down the right hand side, or under it when the phone is upright. On top
// of the joust screen's stylesheet. 844×390 first.
export const CHARIOT_CSS = `
.jl.cr { background: #5f8f3b; display: grid; grid-template: "top top" auto "view side" minmax(0, 1fr) / minmax(0, 1fr) 224px; }
.cr .cr-top { grid-area: top; display: flex; align-items: center; gap: 6px; padding: calc(var(--t) + 4px) max(8px, var(--r)) 4px max(8px, var(--l)); background: var(--ink); z-index: 2; }
.cr .cr-lap { flex: none; min-width: 84px; display: grid; gap: 1px; }
.cr .cr-lap b { font: 400 21px/20px "Jersey 10", "Inter", sans-serif; white-space: nowrap; }
.cr .cr-lap span { font-size: 11px; line-height: 14px; color: var(--soft); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cr .cr-order { flex: 1; min-width: 0; list-style: none; margin: 0; padding: 0; display: flex; justify-content: center; gap: 5px; }
.cr .cr-order li { flex: 0 1 112px; min-width: 0; height: 40px; display: grid; grid-template: "n name" 20px "n pips" 10px / 18px minmax(0, 1fr); align-content: center; gap: 1px 5px; padding: 0 7px 0 9px; border-radius: 6px; background: var(--panel); box-shadow: inset 4px 0 0 var(--cloth); }
.cr .cr-order li i { grid-area: n; align-self: center; font: 400 26px/30px "Jersey 10", "Inter", sans-serif; color: var(--soft); text-align: center; }
.cr .cr-order li b { grid-area: name; font: 400 19px/20px "Jersey 10", "Inter", sans-serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cr .cr-order li.is-me { background: var(--gold); color: #2a1c10; } .cr .cr-order li.is-me i { color: #2a1c10; }
.cr .cr-order li.is-out { opacity: .5; } .cr .cr-order li.is-out b { text-decoration: line-through; }
.cr .cr-order .cr-pips { grid-area: pips; } .cr .cr-pips { display: flex; gap: 2px; align-self: start; } .cr .cr-pips u { width: 11px; height: 6px; border-radius: 1px; background: #8fdc6a; box-shadow: 0 0 0 1px rgb(20 26 44 / .7); text-decoration: none; }
.cr .cr-pips u.is-gone { background: #55607c; } .cr .cr-pips.is-low u:not(.is-gone) { background: #ff6d4d; }
.cr .cr-speeds { flex: none; display: flex; gap: 4px; } .jl.cr .cr-speeds button { min-width: 44px; font: 400 20px/1 "Jersey 10", "Inter", sans-serif; }
.jl.cr button[aria-pressed="true"], .jl.cr button.cr-go { background: var(--gold); border-color: var(--gold); color: #2a1c10; }

.cr .cr-stage { grid-area: view; position: relative; overflow: hidden; min-width: 0; min-height: 0; }
.cr .cr-view { position: absolute; inset: 0; overflow: hidden; background: #6f9f45; }
.cr .cr-world { position: absolute; left: 0; top: 0; width: 868px; height: 466px; transform-origin: 0 0; will-change: transform; }
.cr .cr-world canvas { position: absolute; inset: 0; width: 868px; height: 466px; } .cr .cr-world.is-small canvas { image-rendering: auto; }
.cr .cr-world canvas.is-off { visibility: hidden; }
.cr .cr-edge, .cr .cr-white { position: absolute; inset: 0; opacity: 0; pointer-events: none; } .cr .cr-edge { box-shadow: inset 0 0 0 5px var(--gold); } .cr .cr-white { background: #fff; }
.cr .cr-over { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.cr .cr-tag, .cr .cr-pop { position: absolute; left: 0; top: 0; will-change: transform; white-space: nowrap; font: 400 16px/15px "Jersey 10", "Inter", sans-serif; }
.cr .cr-tag > span { position: relative; display: grid; justify-items: center; gap: 2px; transform: translate(-50%, -100%); color: #fff; text-shadow: 0 1px 0 #000, 1px 0 0 #000, -1px 0 0 #000, 0 -1px 0 #000; }
.cr .cr-tag:not(.is-me) .cr-pips { display: none; } .cr .cr-tag .cr-pips u { width: 8px; height: 4px; }
.cr .cr-tag.is-me > span { font-size: 20px; line-height: 18px; color: #ffe07a; } .cr .cr-tag.is-me > span::after { content: ""; border: 7px solid transparent; border-top: 9px solid var(--gold); border-bottom: 0; filter: drop-shadow(0 0 1px #000) drop-shadow(0 1px 0 #000); }
.cr .cr-pop > span { display: block; transform: translate(-50%, -100%); padding: 2px 7px 3px; border-radius: 5px; font-size: 19px; line-height: 17px; color: #10240a; background: #9be87a; box-shadow: 0 0 0 2px #17320f; } .cr .cr-pop.is-bad > span { color: #350d05; background: #ff9b80; box-shadow: 0 0 0 2px #4d140a; }
.cr .cr-caller { position: absolute; left: 50%; bottom: calc(6px + var(--b)); transform: translateX(-50%); width: max-content; max-width: calc(100% - 16px); padding: 3px 14px 5px; border-radius: 7px; background: rgb(20 26 44 / .88); color: var(--text); font: 400 20px/1.1 "Jersey 10", "Inter", sans-serif; text-align: center; }
.cr .cr-caller:empty { display: none; }

.cr .cr-side { grid-area: side; min-height: 0; display: flex; flex-direction: column; background: var(--ink); padding-right: var(--r); z-index: 1; }
.cr .cr-list { flex: 1; min-height: 0; overflow: auto; padding: 8px 10px; scrollbar-width: thin; }
.cr .cr-list h2 { margin: 0 0 5px; font: 400 20px/20px "Jersey 10", "Inter", sans-serif; color: var(--gold); } .cr .cr-list h2:not(:first-child) { margin-top: 10px; }
.cr .cr-list .cr-result { font: 400 23px/23px "Jersey 10", "Inter", sans-serif; margin-bottom: 8px; }
.cr .cr-list ul { list-style: none; margin: 0; padding: 0; }
.cr .cr-list li { position: relative; padding: 4px 0 5px 17px; font-size: 12.5px; line-height: 15px; border-bottom: 1px solid #263050; }
.cr .cr-list li::before { content: "+"; position: absolute; left: 1px; font-weight: 800; font-size: 15px; color: #8fdc6a; } .cr .cr-list li.is-bad::before { content: "−"; color: #ff8a6e; }
.cr .cr-list li em { font-style: normal; color: var(--gold); font-weight: 700; }
.cr .cr-list .cr-entry { padding: 2px 0 3px 11px; box-shadow: inset 4px 0 0 var(--cloth); margin-bottom: 4px; border: 0; } .cr .cr-list .cr-entry::before { content: none; } .cr .cr-entry b { display: block; font: 400 18px/16px "Jersey 10", "Inter", sans-serif; } .cr .cr-entry span { color: var(--soft); }
.cr .cr-list .cr-none { color: var(--soft); font-size: 12.5px; }
.cr .cr-buttons { flex: none; display: grid; gap: 5px; padding: 6px 10px calc(8px + var(--b)); grid-template-columns: 1fr 1fr; } .cr .cr-buttons button { padding: 0 4px; } .cr .cr-buttons button:last-child:nth-child(odd) { grid-column: 1 / -1; } .jl.cr .cr-buttons button { font-size: 14px; } .jl.cr .cr-buttons button.cr-go { font: 400 22px/1 "Jersey 10", "Inter", sans-serif; }
@media (min-width: 1000px) and (min-height: 600px) { .jl.cr { grid-template-columns: minmax(0, 1fr) 300px; } .cr .cr-list li { font-size: 14px; line-height: 19px; } .cr .cr-tag { font-size: 20px; line-height: 18px; } .cr .cr-tag.is-me > span, .cr .cr-pop > span { font-size: 24px; line-height: 21px; } .cr .cr-caller { font-size: 26px; } }
@media (max-width: 760px) and (orientation: landscape) { .jl.cr { grid-template-columns: minmax(0, 1fr) 190px; } .cr .cr-order li { padding-right: 3px; } }
@media (orientation: portrait) {
  .jl.cr { grid-template: "top" auto "view" 62vw "side" minmax(0, 1fr) / minmax(0, 1fr); }
  .cr .cr-top { flex-wrap: wrap; } .cr .cr-lap { flex: 1; } .cr .cr-order { order: 9; flex: 1 0 100%; } .cr .cr-order li { flex: 1 1 0; }
  .cr .cr-side { padding: 0; } .cr .cr-caller { font-size: 18px; } .cr .cr-tag { font-size: 14px; line-height: 13px; } .cr .cr-tag.is-me > span { font-size: 17px; line-height: 15px; } .cr .cr-pop > span { font-size: 16px; line-height: 14px; }
}
`;
