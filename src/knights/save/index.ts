// src/knights/save/index.ts — the house save. How to use it: docs/knights/save.md.
export * from './autosave';
export { decodeSave, type HouseSummary, type SectionCheck, type SectionChecks } from './envelope';
export { SLOTS, type Slot } from './keys';
export * from './saves';
export { SAVE_VERSION } from './upgrades';
