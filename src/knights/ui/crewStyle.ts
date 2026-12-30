// src/knights/ui/crewStyle.ts — what choosing a chariot adds to getting ready (readyStyle.ts). 844×390 first: the chariot and who is on it on
// the left, and who they race on the right.
export const CREW_CSS = `
.kh .kh-crew-page { display: grid; gap: 8px; min-width: 0; }
.kh .kh-crew-top { display: grid; grid-template-columns: 212px minmax(0, 1fr); gap: 10px; align-items: center; }
.kh .kh-crew-still { width: 212px; height: 128px; border-radius: 8px; background: linear-gradient(#8fb6d8 0 38%, #7aa84c 38% 52%, #c39a62 52%); overflow: hidden; } .kh-crew-still canvas { display: block; margin-top: -16px; width: 212px; height: 150px; image-rendering: pixelated; }
.kh .kh-crew-still.is-mud { background: linear-gradient(#93a3ae 0 38%, #66883f 38% 52%, #8d6b48 52%); }
.kh .kh-crew-seats { display: grid; gap: 8px; } .kh .kh-crew-two { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; } .kh .kh-crew-seats .kh-orders .kn-picker { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); } .kh .kh-crew-seats .kh-orders .kn-btn { padding-inline: 4px; }
.kh .kh-crew-seats .kh-worn { width: 100%; }
.kh .kh-crew-slots { display: grid; grid-template-columns: repeat(auto-fill, minmax(128px, 1fr)); gap: 6px; }
.kh .kh-crew-bars { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px 12px; } .kh-crew-bars > div { display: grid; gap: 2px; } .kh-crew-bars small { display: flex; justify-content: space-between; }
.kh .kh-crew-bar { height: 7px; border-radius: 4px; background: var(--kn-line); overflow: hidden; } .kh-crew-bar i { display: block; height: 100%; background: var(--kn-gold); }
.kh .kh-crew-faces { display: flex; flex: none; } .kh-crew-faces .kh-face + .kh-face { margin-left: -12px; }
.kh .kh-crew-none { display: grid; gap: 10px; justify-items: start; max-width: 520px; }
.kh .kh-orders { display: grid; gap: 4px; }
.kh .kh-race-next { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 14px; margin-bottom: 10px; } .kh-race-next > div:first-child { display: grid; gap: 8px; align-content: start; }
@container kn-page (max-width: 560px) { .kh .kh-race-next { grid-template-columns: minmax(0, 1fr); } .kh .kh-crew-top { grid-template-columns: minmax(0, 1fr); justify-items: center; } .kh .kh-crew-seats { width: 100%; } .kh .kh-crew-bars { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
`;
