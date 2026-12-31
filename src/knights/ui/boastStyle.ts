// src/knights/ui/boastStyle.ts — the two on the left and your answer on the right.
export const BOAST_CSS = `
.kb { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: 20px; align-items: center;
  min-height: 100%; max-width: 1060px; margin: auto; overflow-wrap: anywhere; }
.kb-wall { overflow: hidden; border: 2px solid #ae7742; border-radius: 9px; background: #402532; }
.kb-wall canvas { display: block; width: 100%; image-rendering: pixelated; border-bottom: 2px solid #ab6535; }
.kb-wall h2 { color: #ffdb88; padding: 7px 12px 3px; }
.kb-wall p { color: #f6ddc0; padding: 0 12px 9px; line-height: 1.25; }
.kb-choices { display: grid; gap: var(--kn-size-gap); }
.kb-other { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: var(--kn-size-gap); }
.kb .kb-option { align-items: stretch; padding: 8px 13px; text-align: left; gap: 3px; }
.kb-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.kb-top b { display: inline-flex; align-items: center; gap: 4px; font: 400 var(--kn-text-name)/1 var(--kn-pixel); color: var(--kn-gold); }
.kb-top small { color: inherit; font-weight: 500; }
.kb-option[aria-pressed="true"] b { color: inherit; }
.kb-ledger { background: #20343b; border: 3px solid #c48043; box-shadow: inset 0 0 0 2px #28191f;
  color: #fff5d8; padding: 16px; display: grid; gap: 8px; line-height: 1.25; }
.kb-ledger h2 { color: #ffde8f; }
.kb-ledger small { color: #cce2da; }
.kb-results { list-style: none; margin: 0; padding: 0; }
.kb-results li { display: grid; grid-template-columns: 3em 1fr auto; align-items: baseline; padding: 3px 6px; border-bottom: 1px solid var(--kn-line); }
.kb-results .kb-you { color: var(--kn-onGold); background: var(--kn-gold); }
.kb-results .kb-them { color: var(--kn-gold); border: 1px solid currentColor; }
@container kn-page (max-width: 625px) {
  .kb { grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); gap: 10px; }
  .kb .kb-option { padding: 4px 7px; }
  .kb-top { flex-wrap: wrap; gap: 2px; }
  .kb-wall h2, .kb-wall p { padding-inline: 7px; }
  .kb-ledger { padding: 10px; }
}
@container kn-page (max-height: 345px) {
  .kn-body:has(> .kb) { padding-block: 4px; }
  .kb .kb-option { padding-block: 4px; gap: 1px; }
  .kb-ledger { gap: 5px; }
  .kb-results li { font-size: var(--kn-text-small); line-height: 1.15; padding-block: 3px; }
}
@container kn-page (max-width: 625px) and (max-height: 345px) {
  .kn-body:has(> .kb) + .kn-thumbs .kn-main[aria-disabled=true] { flex-direction: row; gap: 8px; }
  .kb-wall h2 { font: 700 var(--kn-text-small)/1.12 "Inter", system-ui, sans-serif; padding-block: 4px; }
  .kb-wall p { font-size: var(--kn-text-small); line-height: 1.16; padding-bottom: 5px; }
  .kb-wall canvas { max-height: 21cqh; object-fit: cover; }
  .kb .kb-option { font-size: var(--kn-text-small); }
  .kb-top b { font: 700 var(--kn-text-body)/1.15 "Inter", system-ui, sans-serif; }
  .kb-ledger { padding: 8px; gap: 4px; }
  .kb-ledger small { line-height: 1.15; }
  .kb-ledger p { font-size: var(--kn-text-small); }
}
`;
