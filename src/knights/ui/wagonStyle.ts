// The departure and the close-up packing page. Keep the picture in sight as the load changes.
import { WAGON_SIZE } from '../../art/knights/road/wagon';

export const WAGON_CSS = `
.kh .kh-departure, .kh .kh-packing { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); align-items: start; gap: 16px; }
.kh .kh-departure { margin-bottom: 14px; }
.kh .kh-programme, .kh .kh-loaded, .kh .kh-programme .kh-events, .kh .kh-packed { display: grid; gap: var(--kn-size-gap); min-width: 0; }
@container kn-page (min-width: 671px) { .kh .kh-programme .kh-events { gap: 18px; margin-bottom: 10px; } }
.kh .kh-long-day .kh-programme, .kh .kh-long-day .kh-events { gap: 5px; margin-bottom: 0; }
.kh .kh-long-day .kn-body.nrl-scroll-more { mask-image: linear-gradient(#000 calc(100% - 8px), transparent); }
.kh .kh-contest-title { display: flex; align-items: center; gap: 4px 8px; flex-wrap: wrap; justify-content: space-between; }
.kh .kh-contest-title h2 { font-size: var(--kn-text-title); line-height: 1; }
.kh .kh-contest-title h2 + * { margin: 0; }
.kh .kh-programme .kh-contest-title { padding-right: 32px; }
.kh .kh-contest-title b { font-size: var(--kn-text-body); font-variant-numeric: tabular-nums; }
.kh .kh-contest { display: flex; width: 100%; padding: 5px 10px; flex-direction: row; text-align: left; gap: 10px; font-size: var(--kn-text-body); background: var(--kn-panel); }
.kh .kh-contest > span:first-of-type { display: grid; gap: 2px; min-width: 0; overflow-wrap: anywhere; }
.kh .kh-contest .kn-toned { font-size: var(--kn-text-small); }
.kh .kh-contest .kh-cargo { width: 32px; height: auto; }
.kh .kh-stakes { flex: none; display: grid; justify-items: end; margin-left: auto; }
.kh .kh-stakes .kh-crowns { color: var(--kn-mixed); }
.kh .kh-chevron { flex: none; width: 8px; height: 8px; border: solid currentColor; border-width: 0 2px 2px 0; transform: rotate(-45deg); }
.kh .kh-contest[aria-expanded="true"] .kh-chevron { transform: rotate(45deg); }
.kh .kh-pitch { padding: 6px 9px; color: var(--kn-soft); }
.kh .kh-programme .kh-trophy { background: transparent; border-color: var(--kn-line); font-size: var(--kn-text-body); }
.kh .kh-programme .kh-trophy.is-yours { border-color: var(--kn-gold); }
.kh .kh-programme .kh-trophy-row { flex-wrap: wrap; }
.kh .kh-repack { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: stretch; padding: 0; overflow: hidden; gap: 0; }
.kh .kh-wagon { width: 100%; height: auto; image-rendering: pixelated; display: block; }
.kh .kh-slip { display: flex; align-items: center; gap: 10px; padding: 6px 10px 6px 6px; white-space: nowrap; }
.kh .kh-luggage { display: grid; flex: 1; gap: 2px; }
.kh .kh-luggage > span { display: grid; place-items: center; min-height: 29px; border: 1px solid var(--kn-line); border-radius: 4px; background: var(--kn-ink); }
.kh .kh-luggage .kh-cargo { width: 100%; max-width: 29px; height: auto; }
.kh .kh-luggage .is-empty { background: none; border: 1px dashed var(--kn-edge); }
.kh .kh-travel-notes { display: grid; gap: 6px; border-top: 1px solid var(--kn-line); padding-top: 10px; }
.kh .kh-setting .kn-thumbs { align-items: center; }
.kh .kh-setting .kn-thumbs > div { flex-wrap: nowrap; }
.kh .kh-other-way { padding-inline: 12px; background: transparent; font-size: var(--kn-text-body); }
.kh .kh-free { padding-right: 8px; color: var(--kn-soft); text-align: right; }
.kh .kh-free > span + span { display: none; }
.kh .kh-packing { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); }
.kh .kh-packed { position: sticky; top: 0; }
.kh .kh-packed .kh-wagon { border-radius: 8px; }
.kh .kh-bundles { display: grid; gap: var(--kn-size-gap); grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr)); }
.kh .kh-bundle { flex-direction: row; align-items: start; justify-content: start; gap: 8px; padding: 8px; text-align: left; font-size: var(--kn-text-body); }
.kh .kh-bundle > span { display: grid; gap: 4px; }
.kh .kh-bundle .kh-cargo { width: 30px; height: auto; }
.kh .kh-bundle[aria-pressed="true"] { background: var(--kn-panel); color: var(--kn-text); border-color: var(--kn-good); }
.kh .kh-bundle .kh-packing-state { display: flex; gap: .35em; align-items: center; color: var(--kn-text); font-weight: 700; }
.kh .kh-bundle[aria-pressed="true"] .kh-packing-state { color: var(--kn-good); }
.kh .kh-bundle[aria-pressed] .kh-packing-state .kn-mark { display: inline-block; }
.kh .kh-bundle[aria-pressed="false"][aria-disabled="true"] .kh-packing-state { color: var(--kn-soft); }
.kh .kh-setting .kn-thumbs .kn-main .kn-label, .kh .kh-setting .kn-status > :last-child { white-space: nowrap; }
@container kn-page (max-width: 810px) {
  [data-text-size="larger"] .kh .kh-setting .kn-thumbs { gap: 8px; }
  [data-text-size="larger"] .kh .kh-free > span:first-child { display: none; }
  [data-text-size="larger"] .kh .kh-free > span + span { display: block; }
  [data-text-size="larger"] .kh .kh-other-way { padding-inline: 8px; }
  [data-text-size="larger"] .kh .kh-contest .kh-cargo { width: 24px; }
  [data-text-size="larger"] .kh .kh-contest { gap: 6px; padding: 3px 6px; }
  [data-text-size="larger"] .kh .kh-setting .kn-body { padding-top: 6px; }
  [data-text-size="larger"] .kh .kh-contest-title h2 { font-size: var(--kn-text-name); }
}
@container kn-page (max-width: 670px) {
  .kh .kh-long-day .kh-programme { display: contents; }
  .kh .kh-long-day .kh-departure { row-gap: 4px; grid-template-rows: auto 1fr auto; }
  .kh .kh-long-day .kh-programme .kh-events { grid-column: 1; grid-row: 2 / 4; }
  .kh .kh-long-day .kh-loaded { grid-column: 2; grid-row: 1 / 3; gap: 4px; }
  .kh .kh-long-day .kh-trophy { grid-column: 2; grid-row: 3; }
  .kh .kh-long-day .kh-wagon { max-height: 23dvh; object-fit: cover; object-position: 50% 62%; }
  .kh .kh-long-day .kh-slip { padding-block: 2px; }
  .kh .kh-departure { gap: 10px; grid-template-columns: minmax(0, 12fr) minmax(0, 13fr); }
  .kh .kh-contest-title h2 { font-size: var(--kn-text-name); }
  .kh .kh-contest { gap: 6px; padding: 5px 7px; }
  .kh .kh-contest .kh-cargo { width: 24px; }
  .kh .kh-setting .kn-thumbs { gap: 8px; }
  .kh .kh-other-way { padding-inline: 8px; }
  .kh .kh-free { padding-right: 0; }
  .kh .kh-free > span:first-child { display: none; }
  .kh .kh-free > span + span { display: block; }
  .kh .kh-slip { gap: 6px; font-size: var(--kn-text-body); }
  .kh .kh-luggage { gap: 1px; }
}
@container kn-page (max-width: 560px) {
  .kh .kh-setting .kn-thumbs .kn-main { padding-inline: 8px; font-size: var(--kn-text-name); }
  .kh .kh-setting .kn-body { padding-top: 6px; }
  .kh .kh-setting .kn-body.nrl-scroll-more { mask-image: linear-gradient(#000 calc(100% - 10px), transparent); }
  [data-text-size="larger"] .kh .kh-programme :is(.kh-contest, .kh-trophy), [data-text-size="larger"] .kh .kh-other-way { font-size: var(--kn-text-small); }
  .kh .kh-programme .kh-trophy { gap: 4px; padding-inline: 5px; }
  .kh .kh-setting .kn-status { font-size: var(--kn-text-small); line-height: 1.1; }
  .kh .kh-setting .kn-head h1 { font-size: var(--kn-text-name); }
  .kh .kh-programme .kh-contest-title { padding-right: 16px; }
  .kh .kh-slip { flex-wrap: wrap; justify-content: center; }
  .kh .kh-luggage { min-width: min(100%, 126px); }
  .kh .kh-contest .kh-cargo { display: none; }
  .kh .kh-contest .kh-chevron { width: 6px; height: 6px; }
  .kh .kh-packing { gap: 8px; }
}
@container kn-page (min-width: 1000px) {
  .kh .kh-setting .kn-body { padding-inline: max(var(--kn-side-r), (100% - 1060px) / 2); }
}
/* The steward's welcome takes a line or two out of the first departure. */
.kh .kh-setting .kh-wagon { aspect-ratio: ${WAGON_SIZE.w} / ${WAGON_SIZE.h}; object-fit: cover; }
.kh:has(> .kh-steward.is-on) .kh-setting .kn-body { container: kh-trip / size; padding-top: 4px; }
.kh:has(> .kh-steward.is-on) .kh-setting .kn-body.nrl-scroll-more { mask-image: linear-gradient(#000 calc(100% - 8px), transparent); }
@container kh-trip (max-height: 205px) {
  .kh .kh-loaded { grid-template-rows: auto minmax(0, 1fr); max-height: 100cqh; gap: 4px; }
  .kh .kh-programme { gap: 4px; }
  .kh .kh-programme .kh-events { gap: 8px; margin-bottom: 0; }
  .kh .kh-slip { padding-block: 2px; }
  .kh .kh-repack { grid-template-rows: minmax(0, 1fr) auto; }
  .kh .kh-wagon { max-height: 100%; }
}
`;
