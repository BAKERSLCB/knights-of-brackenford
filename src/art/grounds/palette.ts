// src/art/grounds/palette.ts — the colours shared by the ground and the plain building parts.

/** Soft near-black used for every sprite outline (warmer than pure black). */
export const OUTLINE = 0x2a1d2b;

export const GRASS = {
  dark: 0x4f9c35,
  mid: 0x5cad3b,
  light: 0x6bbd45,
  hi: 0x86d05a,
  seam: 0x3d8a2b,
} as const;

/** The rough grass surrounding the lawn (darker, cooler than the lawn). */
export const ROUGH = {
  dark: 0x2f6a35,
  mid: 0x377a3a,
  light: 0x3f8640,
  hi: 0x4c9646,
} as const;

export const DIRT = {
  dark: 0x8a5d34,
  mid: 0x9e6c3e,
  light: 0xb07d4a,
  hi: 0xc39463,
} as const;

export const STONE = {
  dark: 0x8e8578,
  mid: 0xb3a994,
  light: 0xcbc2ab,
  hi: 0xe0d8c2,
  mortar: 0x7a7266,
} as const;

export const WHITE = 0xf7f4ec;
