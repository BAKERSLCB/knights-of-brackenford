// src/labs/flags.ts — whether this build has the labs in it.
/// <reference types="vite/client" />

/** A release build: `VITE_RELEASE` is `1`, `true`, `on` or `yes`. Anything else is a testing build. */
export function releaseFrom(env: { VITE_RELEASE?: string }): boolean {
  const v = (env.VITE_RELEASE ?? '').trim().toLowerCase();
  return v === '1' || v === 'true' || v === 'on' || v === 'yes';
}

/** This is a release build: no lab opens, whatever the address says. Read on each call so a test can stub the env. */
export function releaseBuild(): boolean {
  return releaseFrom({ VITE_RELEASE: import.meta.env.VITE_RELEASE });
}
