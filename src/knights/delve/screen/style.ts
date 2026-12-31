// src/knights/delve/screen/style.ts — what the hole adds to the pairs screen's stylesheet: packing, two doors, one question, and the way
// home. 844×390 first, and it all has to fit at 568×320 as well. Every rule starts from .dv.
/** Somebody still down there: their face, and the lantern. The house's own page has it as well. */
export const DARK_CSS = `
.dv-dark { position: relative; flex: none; display: inline-block; overflow: hidden; border-radius: 8px; background: #0b0714; line-height: 0; }
.dv-dark > :first-child { display: block; filter: brightness(.62) saturate(.7) sepia(.25); }
.dv-dark::after { content: ''; position: absolute; inset: 0; background: radial-gradient(circle at 82% 84%, #ffb84a66, #ff9a2e22 32%, #0b071400 52%), linear-gradient(250deg, #0b071400 45%, #0b0714cc); }
.dv-dark > canvas:last-child { position: absolute; z-index: 1; right: 5%; bottom: 3%; width: 22%; height: auto; image-rendering: pixelated; }
`;
export const DELVE_CSS = `${DARK_CSS}
.jl.pf.dv { background: #0b0714; --board: #3b2a1c; --chalk: #f6ecd2; }
.dv .dv-pile { margin-left: auto; display: flex; align-items: baseline; gap: 6px; font: 400 30px/1 "Jersey 10", "Inter", sans-serif; color: var(--gold); font-variant-numeric: tabular-nums; }
.dv .dv-pile small { font: 500 11px/1 "Inter", system-ui, sans-serif; color: var(--soft); }
.dv .dv-floor { font: 400 21px/1 "Jersey 10", "Inter", sans-serif; white-space: nowrap; }
.dv .pf-top { background: linear-gradient(#0b0714ee, #0b0714aa 70%, #0b071400); }
.dv .pf-man > canvas:first-child, .dv .pf-man > img:first-child { width: 100%; height: 100%; }

/* ── At the top of the hole ── */
.dv .dv-pack { position: absolute; inset: 0; padding: calc(var(--t) + 6px) max(8px, var(--r)) calc(var(--b) + 6px) max(8px, var(--l)); display: grid; grid-template: auto minmax(0, 1fr) / minmax(0, 1.55fr) minmax(240px, 1fr); gap: 6px 10px; background: radial-gradient(120% 90% at 32% 40%, #3a2c4a, #150d22 70%); }
.dv .dv-heard { grid-column: 1 / -1; display: flex; gap: 8px; align-items: center; min-width: 0; }
.dv .dv-heard > b { flex: none; font: 400 22px/1 "Jersey 10", "Inter", sans-serif; }
.dv .dv-from { flex: none; color: var(--soft); font-size: 12px; }
.dv .dv-clue { display: flex; align-items: center; gap: 6px; min-width: 0; padding: 4px 10px; border-radius: 5px; background: var(--board); color: var(--chalk); font: 400 18px/19px "Jersey 10", "Inter", sans-serif; box-shadow: inset 0 0 0 2px #5a4128; }
.dv .dv-clue canvas { flex: none; height: 32px; width: auto; } .dv .dv-clue small { display: block; font: 500 11px/14px "Inter", system-ui, sans-serif; color: #d6c49c; white-space: nowrap; }
.dv .dv-slots { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; min-height: 0; }
.dv .dv-slot { min-height: 0; min-width: 0; display: grid; grid-template-rows: minmax(0, 1fr) 44px 44px; gap: 4px; }
.jl.pf.dv .dv-who { position: relative; padding: 0; min-height: 0; overflow: hidden; background: #ffffff0d; border: 2px solid transparent; display: block; }
.jl.pf.dv .dv-who[aria-pressed="true"] { border-color: var(--gold); }
.dv .dv-who canvas { position: absolute; left: 50%; bottom: -4px; height: 100%; max-height: 250px; width: auto; transform: translateX(-50%); }
.dv .dv-who b { position: absolute; left: 7px; top: 5px; color: var(--text); font: 400 20px/1 "Jersey 10", "Inter", sans-serif; }
.dv .dv-who small { position: absolute; right: 6px; top: 7px; font: 500 11px/13px "Inter", system-ui, sans-serif; color: var(--soft); text-align: right; font-variant-numeric: tabular-nums; }
.jl.pf.dv .dv-slot > button:not(.dv-who) { width: 100%; justify-content: space-between; }
.jl.pf.dv .dv-slot > button:disabled { opacity: 1; background: none; border-color: transparent; }
.dv .dv-slot button i { font-style: normal; color: var(--soft); font-size: 11px; }
.dv .dv-side { min-height: 0; display: grid; grid-template-rows: auto auto minmax(0, 1fr) auto; gap: 6px; }
.dv .dv-folk { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; }
.jl.pf.dv .dv-folk button { height: 46px; min-width: 0; padding: 0; overflow: hidden; background: #cdb48d; border: 2px solid var(--line); }
.jl.pf.dv .dv-folk button[aria-pressed="true"] { border-color: var(--gold); }
.dv .dv-folk button > * { width: 100%; height: 100%; object-fit: cover; object-position: 50% 20%; }
.dv .dv-shed { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; }
.jl.pf.dv .dv-shed button { min-width: 0; padding: 0; height: 46px; border-width: 2px; } .dv .dv-shed canvas { width: 34px; height: 34px; }
.jl.pf.dv .dv-shed button[aria-pressed="true"] { border-color: var(--gold); background: #4a3a26; }
.dv .dv-note { min-height: 0; overflow: hidden; font-size: 12px; line-height: 16px; color: var(--soft); } .dv .dv-note b { color: var(--text); font-weight: 600; }
.dv .dv-goat { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 8px; align-items: center; color: var(--chalk); font: 400 20px/20px "Jersey 10", "Inter", sans-serif; } .dv .dv-goat canvas { height: 56px; width: auto; } .dv .dv-goat b { display: block; font: 600 11px/14px "Inter", system-ui, sans-serif; color: var(--soft); }
.dv .dv-vs .up { color: #6fcf4a; } .dv .dv-vs .dn { color: #ff7a5c; } .dv .dv-vs { display: inline-flex; align-items: center; } .dv .dv-vs canvas { width: 20px; height: 20px; background: #a99a86; border-radius: 4px; } .dv .dv-slot button > i:last-child { margin-left: 2px; } .dv .dv-shed button > span { position: relative; display: grid; place-items: center; } .dv .dv-shed .dv-vs { position: absolute; right: -10px; bottom: -4px; } .dv .dv-shed .dv-vs canvas { width: 16px; height: 16px; } .dv .dv-shed .dv-vs i { font-size: 9px; }
.jl.pf.dv .dv-big { width: 100%; min-height: 48px; font: 400 25px/1 "Jersey 10", "Inter", sans-serif; }

/* ── What you know ── */
.jl.pf.dv .dv-notes-button { padding: 0 12px; } .dv .dv-heard .dv-notes-button { margin-left: auto; } .dv .dv-book { margin-left: 6px; }
.jl.pf.dv .dv-notes { background: #1b1228; grid-template-rows: minmax(0, 1fr) auto; max-height: calc(100% - var(--b) - var(--t) - 16px); top: calc(50% + (var(--t) - var(--b)) / 2); }
.dv .dv-notes .dv-tale { gap: 8px 12px; grid-auto-rows: max-content; }
.dv .dv-notes .dv-tale li { grid-template-columns: 34px minmax(0,1fr); gap: 3px 8px; padding: 5px; border-radius: 6px; background: #251b34; font-size: var(--kn-text-small, .75rem); line-height: 1.2; }
.dv .dv-notes strong { font: 400 var(--kn-text-name, 1.25rem)/1 "Jersey 10", "Inter", sans-serif; }
.dv .dv-notes .dv-tale li > span, .dv .dv-notes q { grid-column: 2; } .dv .dv-notes q { color: #e4cb9e; }
.dv .dv-tale canvas, .dv .dv-meant > canvas, .dv .dv-could canvas, .dv .dv-clue canvas { background: #a99a86; border-radius: 5px; }

/* ── Two doors ── */
/* Match the passage proportions, leaving space for the notch and the home bar at both edges. */
.dv .dv-hall { position: absolute; inset: calc(var(--t) + 56px) max(8px, var(--r)) calc(var(--b) + 8px) max(8px, var(--l)); margin: auto; max-width: calc((100dvh - var(--t) - 52px) * 2.28); display: grid; grid-template-columns: minmax(0, 3fr) repeat(2, minmax(0, 2.4fr)); gap: 10px; }
.dv .dv-party { display: grid; grid-template-rows: 32% minmax(0, 1fr); grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.dv .dv-ask { grid-column: 1 / -1; align-self: center; font: 400 var(--kn-text-title, 1.625rem)/1 "Jersey 10", "Inter", sans-serif; text-shadow: 0 2px 0 #120c1e; text-align: center; }
.dv .dv-ask small { display: block; margin-top: 3px; font: 500 var(--kn-text-small, .75rem)/1.15 "Inter", system-ui, sans-serif; color: var(--text); }
.jl.pf.dv .dv-door { padding: 0; border: 0; background: none; display: grid; grid-template-rows: auto minmax(0, 1fr) auto auto; grid-template-columns: minmax(0, 1fr); justify-items: center; color: var(--text); border-radius: 8px; }
.dv .dv-board { width: 100%; display: grid; justify-items: center; gap: 4px; padding: 6px; border-radius: 6px; background: var(--board); box-shadow: inset 0 0 0 2px #835731, 0 3px 0 #0008; color: var(--chalk); font: 400 var(--kn-text-name, 1.25rem)/.97 "Jersey 10", "Inter", sans-serif; text-align: center; text-wrap: balance; }
.dv [aria-pressed="true"] .dv-board { box-shadow: inset 0 0 0 2px var(--gold), 0 3px 0 #0008; }
.dv .dv-could { display: flex; flex-wrap: wrap; gap: 3px 7px; align-items: center; justify-content: center; font: 500 var(--kn-text-small, .75rem)/1.1 "Inter", system-ui, sans-serif; color: #efd8a5; }
.dv .dv-could span { display: inline-flex; gap: 3px; align-items: center; } .dv .dv-could canvas { height: 22px; width: auto; }
.dv .dv-door .dv-could .up { color: #b1eb88; } .dv .dv-door .dv-could .dn { color: #ffb0a4; }
.dv .dv-hall ~ .pf-top .pf-man::after { content: attr(data-health); position: absolute; right: 0; bottom: 9px; background: #120c1eeb; padding: 0 3px; font: 600 var(--kn-text-small, .75rem)/1.1 "Inter", system-ui, sans-serif; border-top-left-radius: 4px; }
.dv .dv-hall[hidden] ~ .pf-top .pf-man::after { content: none; }
.dv .dv-prize, .dv .dv-bell { width: 100%; background: #160f21f5; display: flex; align-items: center; justify-content: center; gap: 8px; text-align: center; font-size: var(--kn-text-small, .75rem); line-height: 1.2; }
.dv .dv-prize { grid-row: 3; border-radius: 6px 6px 0 0; padding: 1px 2px; color: var(--text); }
.dv .dv-prize b { font: 400 var(--kn-text-title, 1.625rem)/1 "Jersey 10", "Inter", sans-serif; color: var(--gold); }
.dv .dv-bell { grid-row: 4; padding: 4px 2px; border-radius: 0 0 6px 6px; background: #1b372c; color: #b1eb88; }
.dv .dv-bell.is-loud { background: #5a201e; color: #ffd3c9; }
.dv [aria-pressed="true"] .dv-bell { box-shadow: 0 2px 0 var(--gold); }
.jl.pf.dv .dv-first { padding: 0; border: 0; background: none; display: grid; align-items: end; justify-items: center; border-radius: 8px; grid-template-columns: minmax(0, 1fr); }
.dv .dv-first span { display: grid; justify-items: center; gap: 1px; width: 100%; padding: 3px 1px; border-radius: 5px; font: 500 var(--kn-text-small, .75rem)/1.08 "Inter", system-ui, sans-serif; color: var(--soft); background: #120c1ee8; }
.dv .dv-first b { font: 400 var(--kn-text-name, 1.25rem)/.93 "Jersey 10", "Inter", sans-serif; color: var(--text); overflow-wrap: anywhere; max-width: 100%; }
.dv .dv-first em em { display: block; } .dv .dv-first .dv-dot { display: none; }
.dv .dv-hall.is-who .dv-first span { background: var(--gold); color: #2a1c10; } .dv .dv-hall.is-who .dv-first b { color: #2a1c10; }
.dv .dv-hall.is-who .dv-first.is-loud span { background: #ffb0a4; }
.dv .dv-first.is-loud strong { color: #69241f; font-weight: 700; }
.dv .dv-first:disabled { opacity: 1 !important; } .dv .dv-hall.is-who .dv-first:disabled span { background: #120c1ee8; color: var(--soft); } .dv .dv-hall.is-who .dv-first:disabled b { color: var(--soft); }
.dv em { font-style: normal; } .dv .up { color: #6fcf4a; font-style: normal; } .dv .dn { color: #ff7a5c; font-style: normal; } .dv .is-who .up { color: #1f6a1c; } .dv .is-who .dn { color: #a3241a; }

/* ── Hold, or swap. Deeper, or home. ── */
.jl.pf.dv .dv-dock { background: #0b0714e6; grid-template-columns: minmax(0, 1fr) auto; align-items: center; padding-top: 6px; }
.jl.pf.dv .dv-dock.is-ask { grid-template-columns: minmax(0, 1fr); gap: 6px; }
.dv .dv-q { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; } .dv .dv-left { display: flex; gap: 7px; align-items: center; } .dv .dv-left b { font: 400 21px/20px "Jersey 10", "Inter", sans-serif; white-space: nowrap; } .dv .dv-left .dv-bar { flex: 1; } .dv .is-it { flex-direction: row-reverse; }
.dv .dv-left > canvas, .dv .dv-left > img { width: 26px; height: 26px; object-fit: cover; object-position: 50% 20%; border-radius: 4px; } .dv .dv-left > canvas { background: #a99a86; }
.dv .is-ask .pf-buttons { flex-wrap: nowrap; } .jl.pf.dv .is-ask .pf-buttons button { flex: 1 1 auto; justify-content: center; } .dv .pf-buttons button b i { font: 500 13px/13px "Inter", system-ui, sans-serif; margin-left: 3px; }
.dv .dv-bar { display: block; height: 14px; border-radius: 3px; background: linear-gradient(90deg, #8fdc6a calc(var(--left) * 100%), #ffffff1c 0); box-shadow: inset 0 0 0 2px #120c1e; } .dv .is-it .dv-bar { background: linear-gradient(270deg, #e8483a calc(var(--left) * 100%), #ffffff1c 0); } .dv .dv-n { min-width: 18px; text-align: right; font-variant-numeric: tabular-nums; } .dv .is-it .dv-n { text-align: left; }
.dv .pf-buttons .is-finish { background: #7a1f24; border-color: #d9552f; } .dv .pf-buttons .is-finish small { color: #ffd0b8; } .dv .dv-has { color: #8fdc6a; }
.dv .pf-buttons { flex-wrap: wrap; justify-content: flex-end; }
.jl.pf.dv .pf-buttons button { min-height: 50px; padding: 0 12px; display: grid; grid-auto-flow: column; gap: 8px; align-items: center; text-align: left; }
.dv .pf-buttons button b { display: block; font: 400 21px/19px "Jersey 10", "Inter", sans-serif; white-space: nowrap; } .dv .pf-buttons button small { display: block; font: 500 11px/13px "Inter", system-ui, sans-serif; color: var(--soft); white-space: nowrap; } .dv .pf-buttons .pf-go small { color: #5a4120; }
.dv .pf-buttons button > canvas, .dv .pf-buttons button > img { width: 34px; height: 34px; object-fit: cover; object-position: 50% 20%; border-radius: 4px; }
.dv .dv-meant { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 8px; align-items: center; } .dv .dv-meant > canvas { height: 46px; width: auto; }
.dv .dv-meant b { display: block; font: 400 20px/19px "Jersey 10", "Inter", sans-serif; } .dv .dv-meant p { font-size: 12px; line-height: 15px; color: var(--soft); }

/* ── Afterwards ── */
.dv .dv-end { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(620px, calc(100% - 24px)); max-height: calc(100% - 12px); display: grid; grid-template-rows: auto auto minmax(0, 1fr) auto; gap: 6px; padding: 12px 14px; border-radius: 10px; background: #1b1228f2; box-shadow: inset 0 0 0 2px #4a3a66, 0 10px 30px #000a; }
.dv .dv-end h2 { margin: 0; display: flex; align-items: baseline; gap: 10px; font: 400 34px/1 "Jersey 10", "Inter", sans-serif; color: var(--gold); } .dv .dv-end h2 small { margin-left: auto; font: 500 12px/1 "Inter", system-ui, sans-serif; color: var(--soft); }
.dv .dv-end > p { font-size: 13px; line-height: 17px; }
.dv .dv-tale { list-style: none; margin: 0; padding: 0; overflow: hidden auto; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3px 12px; align-content: start; }
.dv .dv-tale li { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto; gap: 6px; align-items: center; min-height: 32px; font-size: 12px; line-height: 14px; } .dv .dv-tale canvas { max-width: 34px; height: 30px; object-fit: contain; }
.dv .dv-tale b { font: 400 20px/1 "Jersey 10", "Inter", sans-serif; color: var(--gold); } .dv .is-lost .dv-tale b { color: var(--soft); text-decoration: line-through; }
.dv .dv-end .pf-buttons { flex-wrap: nowrap; } .dv .dv-end .pf-buttons button { justify-content: center; } .dv .dv-end .pf-go { flex: 1; }

/* ── A real house ── */
.dv .dv-made { display: block; font: 600 11px/12px "Inter", system-ui, sans-serif; color: var(--gold); text-align: left; }
.dv .dv-big small { display: block; font: 600 12px/14px "Inter", system-ui, sans-serif; color: #5a4120; }
.jl.pf.dv .dv-folk button { position: relative; } .dv .dv-folk button > small { position: absolute; inset: auto 0 0; height: auto; padding: 1px 0; background: #7a1f24; color: #fff; font: 600 11px/13px "Inter", system-ui, sans-serif; text-align: center; }
.dv .is-real { grid-template-rows: none; gap: 10px; } .dv .is-real ul { list-style: none; margin: 0; padding: 0; }
.dv .dv-met { display: flex; gap: 8px; } .dv .dv-met li { display: grid; justify-items: center; gap: 2px; } .dv .dv-met canvas { width: 54px; height: 54px; background: #a99a86; border-radius: 6px; } .dv .dv-met b { font: 400 21px/1 "Jersey 10", "Inter", sans-serif; color: var(--gold); }
.dv .dv-met .is-lost { position: relative; } .dv .dv-met .is-lost canvas { filter: saturate(.4) brightness(.7); } .dv .dv-met .is-lost::after { content: ''; position: absolute; left: 0; top: 25px; width: 54px; height: 4px; background: #e8483a; transform: rotate(-45deg); } .dv .is-lost .dv-met b { color: var(--soft); text-decoration: line-through; }
.dv .dv-came { display: flex; gap: 20px; align-items: center; } .dv .dv-us { display: flex; gap: 14px; } .dv .dv-us li { display: grid; justify-items: center; gap: 3px; font-size: 12px; line-height: 14px; } .dv .dv-us b { font: 400 19px/1 "Jersey 10", "Inter", sans-serif; }
.dv .dv-got { display: grid; gap: 4px; font: 400 23px/1.05 "Jersey 10", "Inter", sans-serif; color: var(--gold); }
.dv .dv-came { min-width: 0; } .dv .dv-still { display: flex; gap: 10px; align-items: center; margin-left: auto; max-width: 260px; font: 400 23px/1.05 "Jersey 10", "Inter", sans-serif; text-wrap: balance; } .dv .dv-us { align-items: start; } .dv .dv-us .is-got b { color: var(--gold); }

/* The teeth and the answer sit on opposite sides, even in the smallest landscape view. */
.dv .dv-wall { position: absolute; left: calc(14px + var(--l, 0px)); top: 33%; }
.jl.pf.dv .dv-wall button { display: block; padding: 0; border: 0; background: none; box-shadow: none; }
.dv .dv-wall canvas { display: block; width: clamp(76px, 14vw, 138px); image-rendering: pixelated; filter: drop-shadow(0 0 6px #ffb43377); }
.dv .dv-card.dv-trade .pf-buttons { grid-template-columns: minmax(0, 1fr) minmax(0, 2.5fr); }
.jl.pf.dv .dv-card .pf-buttons .dv-reach { padding: 8px; white-space: normal; text-wrap: balance; }
.jl.pf.dv .dv-reach :is(b, small) { white-space: normal; overflow-wrap: anywhere; }
.jl.pf.dv .dv-reach small { display: block; font-size: 13px; line-height: 1.45; }
.dv .dv-leaving.is-dark { background: #07050e; }
.dv .dv-worth { display: grid; justify-items: center; gap: 8px; max-width: 96%; padding-bottom: 56px; text-align: center; }
.dv .dv-worth canvas { image-rendering: pixelated; height: min(46vh, 220px); }
.dv .dv-worth p { color: var(--gold); font: 400 28px/1 "Jersey 10", "Inter", sans-serif; }
.jl.pf.dv .dv-worth button { margin-bottom: -56px; min-height: 48px; align-self: start; }

/* ── Somebody left, and going back ── */
.jl.pf.dv .dv-dim { background: #15101f; border-color: #4a4358; color: var(--text); } .dv .pf-buttons .dv-dim small { color: var(--soft); }
.dv .dv-meant .dv-dark { width: 60px; } .dv .dv-meant .dv-dark > :first-child, .dv .dv-shout .dv-dark > :first-child { width: 100%; height: auto; }
.dv .dv-meant > img, .dv .dv-meant > canvas:first-child { height: 46px; width: auto; border-radius: 5px; }
.dv .dv-leaving { position: absolute; inset: 0; z-index: 5; display: grid; place-items: center; background: #07050ecc; } .dv .dv-leaving[hidden] { display: none; }
.jl.pf.dv .dv-shut { position: absolute; inset: 0; width: 100%; height: 100%; padding: 0; border: 0; border-radius: 0; background: none; }
.dv .dv-card { position: relative; width: min(520px, calc(100% - 32px)); display: grid; gap: 16px; padding: 16px; border-radius: 10px; background: #1b1228; box-shadow: inset 0 0 0 2px #4a4358; }
.dv .dv-who-stays { display: grid; grid-template-columns: 84px minmax(0, 1fr); gap: 14px; align-items: center; } .dv .dv-who-stays > :first-child { width: 84px; height: 84px; object-fit: cover; object-position: 50% 20%; border-radius: 8px; background: #cdb48d; }
.dv .dv-who-stays > div { display: grid; gap: 6px; } .dv .dv-card h2 { margin: 0; font: 400 30px/1 "Jersey 10", "Inter", sans-serif; color: var(--text); } .dv .dv-card p { font-size: 15px; line-height: 21px; } .dv .dv-card p b { color: var(--text); }
.dv .dv-card .pf-buttons { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; } .jl.pf.dv .dv-card .pf-buttons button { width: 100%; min-height: 56px; justify-content: center; text-align: center; transition: opacity .15s; } .jl.pf.dv .dv-card .pf-buttons button:disabled { opacity: .35; }
.dv .dv-shout { background: #0b0714; box-shadow: inset 0 0 0 2px #4a3a66; font-size: 24px; line-height: 23px; } .dv .dv-shout .dv-dark { width: 46px; border-radius: 5px; } .dv .dv-shout > canvas { height: 38px; } .dv .dv-shout .dv-dark > canvas:last-child, .dv .dv-meant .dv-dark > canvas:last-child { width: 24%; height: auto; background: none; border-radius: 0; }
.dv .dv-empty { display: grid; place-items: center; border-radius: 8px; border: 2px dashed #ffffff22; color: var(--soft); font: 400 20px/1 "Jersey 10", "Inter", sans-serif; }
.dv .dv-named { display: flex; gap: 8px; align-items: center; justify-content: center; font-size: 24px; line-height: 26px; } .dv .dv-named canvas { height: 38px; width: auto; background: #a99a86; border-radius: 5px; }
.jl.pf.dv .pf-buttons .is-up { background: #2c4a22; border-color: #8fdc6a; }
.dv .is-packed .pf-buttons { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; } .jl.pf.dv .is-packed .pf-buttons button { min-height: 46px; min-width: 0; } .jl.pf.dv .is-packed .pf-buttons .is-up { order: -1; grid-column: span 2; }
@media (max-width: 700px) {
  .dv .dv-card { padding: 12px 14px; gap: 12px; } .dv .dv-still { font-size: 20px; gap: 8px; } .dv .dv-named { font-size: 20px; line-height: 20px; } .dv .dv-named canvas { height: 28px; } .dv .dv-shout { font-size: 20px; } .dv .dv-shout .dv-dark { width: 38px; } .dv .dv-shout > canvas { height: 32px; } .dv .dv-meant .dv-dark { width: 44px; } .dv .dv-meant > img { height: 34px; } .dv .is-full .pf-buttons .is-up > canvas, .dv .is-full .pf-buttons .is-up > img { display: block !important; }
  .dv .dv-board { padding: 4px; } .dv .dv-clue { font-size: 16px; line-height: 16px; padding: 3px 8px; } .dv .dv-from { display: none; }
  .dv .dv-heard > b { display: none; } .dv .dv-goat { gap: 5px; font-size: 17px; line-height: 15px; } .dv .dv-goat canvas { height: 34px; } .dv .dv-goat b { display: none; }
  .dv .dv-who small { display: none; } .dv .dv-ask { font-size: 23px; } .jl.pf.dv .dv-folk button { height: 44px; }
  .jl.pf.dv .dv-dock { grid-template-columns: minmax(0, 1fr); gap: 5px; padding-bottom: calc(5px + var(--b)); } .dv .dv-dock .pf-buttons { flex-wrap: nowrap; } .jl.pf.dv .dv-dock .pf-buttons button { flex: 1 1 auto; padding: 0 8px; gap: 6px; min-height: 48px; justify-content: center; } .jl.pf.dv .dv-dock .pf-buttons button.is-thing { flex: 0 1 auto; padding: 0 8px 0 4px; gap: 2px; }
  .dv .dv-folk { grid-template-columns: repeat(5, minmax(0, 1fr)); max-height: 93px; overflow: hidden auto; } .dv .is-real { gap: 6px; padding-block: 8px; } .dv .is-real h2 { font-size: 30px; } .dv .dv-met canvas { width: 44px; height: 44px; } .dv .dv-met .is-lost::after { top: 20px; width: 44px; } .dv .dv-us .kh-face { zoom: .8; } .jl.pf.dv .is-real .pf-buttons button { min-height: 44px; }
  .dv .dv-left > canvas, .dv .dv-left > img { width: 20px; height: 20px; } .dv .dv-left b { font-size: 18px; line-height: 18px; } .jl.pf.dv .is-ask .pf-buttons button { padding: 0 5px; gap: 4px; } .dv .is-ask .pf-buttons button small { font-size: 10.5px; } .dv .is-full .pf-buttons button > canvas, .dv .is-full .pf-buttons button > img { display: none; } .dv .is-ask .pf-buttons button > canvas, .dv .is-ask .pf-buttons button > img { width: 24px; height: 24px; } .dv .dv-meant > canvas { height: 34px; } .dv .dv-meant b { display: inline; margin-right: 6px; font-size: 18px; line-height: 16px; } .dv .dv-meant p { display: inline; }
}
@media (orientation: portrait) {
  .dv .dv-pack { grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); } .dv .dv-heard { flex-wrap: wrap; } .jl.pf.dv .dv-dock { grid-template-columns: minmax(0, 1fr); } .dv .dv-tale { grid-template-columns: minmax(0, 1fr); }
}
`;
