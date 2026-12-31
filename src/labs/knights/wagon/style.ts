export const WORKSHOP_CSS = `
.kw-workshop .kw-compare { display: grid; grid-template-columns: minmax(0, 11fr) minmax(0, 10fr); gap: 18px; align-items: start; max-width: 1050px; margin: auto; }
.kw-workshop .kw-samples, .kw-workshop .kw-days { display: flex; align-items: center; gap: var(--kn-size-gap); }
.kw-workshop .kw-samples .kw-option { padding-inline: 8px; }
.kw-workshop .kw-option { flex-direction: row; gap: 5px; font-size: var(--kn-text-body); }
.kw-workshop .kw-option[aria-pressed="true"] { color: var(--kn-text); border-color: var(--kn-good); background: var(--kn-ink); }
.kw-workshop .kw-option[aria-pressed="true"] .kn-mark { color: var(--kn-good); }
.kw-workshop .kw-audit { display: grid; gap: 10px; }
.kw-workshop .kw-days .kn-btn { flex: auto; padding-inline: 6px; font-size: var(--kn-text-body); }
.kw-workshop .kw-days .kw-repack { background: transparent; }
.kw-workshop .kw-result { display: grid; gap: 4px; padding: 8px 12px; background: var(--kn-panel); border-radius: 8px; min-height: 76px; align-content: center; }
.kw-workshop .kw-result .kn-toned { font-weight: 700; }
.kw-workshop .kw-reserve { width: 100%; }
.kw-workshop .kw-reserve[aria-pressed="false"]::before { content: ''; width: .8em; height: .8em; border: 1px solid var(--kn-edge); border-radius: 50%; }
.kw-workshop .kw-reserve[aria-pressed="true"] { color: var(--kn-good); }
.kw-workshop .kn-thumbs { align-items: center; }
.kw-workshop .kn-thumbs > div { align-items: center; flex-wrap: nowrap; }
.kw-workshop .kh-repack .kh-luggage { min-width: 0; }
@container kn-page (max-width: 820px) {
  .kw-workshop .kw-samples .kw-option span, .kw-workshop .kw-practice { display: none; }
}
@container kn-page (max-width: 960px) {
  [data-text-size="larger"] .kw-workshop .kw-samples .kw-option span { display: none; }
}
@container kn-page (max-height: 410px) {
  .kw-workshop .kn-body:has(.kw-compare) { padding-block: 4px; mask-image: none; }
  .kw-workshop .kh-loaded { gap: 4px; }
  .kw-workshop .kh-slip { padding-block: 3px; }
  .kw-workshop .kh-luggage > span { min-height: 24px; }
  [data-text-size="larger"] .kw-workshop .kh-contest-title h2, [data-text-size="larger"] .kw-workshop .kn-thumbs .kn-main { font-size: var(--kn-text-name); }
}
@container kn-page (max-width: 670px) {
  .kw-workshop .kw-compare { gap: 10px; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .kw-workshop .kn-head h1, .kw-workshop .kn-thumbs .kn-main { font-size: var(--kn-text-name); }
  .kw-workshop .kn-head .kn-status, .kw-workshop .kn-thumbs { gap: 8px; }
  .kw-workshop .kn-thumbs .kn-btn { padding: 4px 8px; }
  .kw-workshop .kn-thumbs .kn-plain, .kw-workshop .kw-days .kn-btn, .kw-workshop .kw-reserve { font-size: var(--kn-text-body); }
  .kw-workshop .kw-audit { gap: var(--kn-size-gap); }
  .kw-workshop .kw-result { padding: 3px 6px; font-size: var(--kn-text-small); line-height: 1.2; min-height: 56px; }
  .kw-workshop .kh-loaded .kh-contest-title { gap: 0 6px; }
  .kw-workshop .kh-loaded .kh-contest-title b { font-size: var(--kn-text-small); line-height: 1.05; }
  [data-text-size="larger"] .kw-workshop .kw-days .kn-btn { font-size: var(--kn-text-small); padding-inline: 4px; }
}
`;
