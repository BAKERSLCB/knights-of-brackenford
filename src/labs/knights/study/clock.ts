// src/labs/knights/study/clock.ts — where a motion study has got to: playing, slowed down, stepped, or sent somewhere by its address.
//
// Sums only. The study itself is a function of the time, so going back to a moment always gives the same picture.

/** One moment worth jumping to. `at` is seconds from the start. */
export interface Beat { at: number; name: string }
export interface Cut { length: number; beats: readonly Beat[] }
export const STUDY_SPEEDS = [1, 0.5, 0.25] as const;
export type StudySpeed = (typeof STUDY_SPEEDS)[number];
export interface StudyState { t: number; speed: StudySpeed; playing: boolean }

/** Frames a second when stepping. */
export const STEP_RATE = 30;
/** The longest any one tick may move it. A phone that has been asleep carries on from where it was. */
const MOST = 0.1;

export const lastFrame = ({ length }: Cut): number => Math.floor(length * STEP_RATE + 1e-6);
export const frameOf = (cut: Cut, t: number): number => Math.max(0, Math.min(lastFrame(cut), Math.floor(t * STEP_RATE + 1e-6)));
const clamp = (cut: Cut, t: number): number => Math.max(0, Math.min(cut.length, t));
export const finished = (cut: Cut, s: StudyState): boolean => s.t >= cut.length;

/** So many real seconds later. Stops by itself on the last frame. */
export function ticked(cut: Cut, s: StudyState, seconds: number): StudyState {
  if (!s.playing) return s;
  const t = clamp(cut, s.t + Math.max(0, Math.min(MOST, seconds)) * s.speed);
  return { ...s, t, playing: t < cut.length };
}
/** Stop, and move whole frames either way. From between two frames, the first step back only goes to the start of this one. */
export function stepped(cut: Cut, s: StudyState, frames: number): StudyState {
  const at = s.t * STEP_RATE, whole = Math.abs(at - Math.round(at)) < 1e-6, from = whole ? Math.round(at) : frames < 0 ? Math.ceil(at) : Math.floor(at);
  return { ...s, playing: false, t: Math.max(0, Math.min(lastFrame(cut), from + frames)) / STEP_RATE };
}
export const sought = (cut: Cut, s: StudyState, t: number): StudyState => ({ ...s, playing: false, t: clamp(cut, t) });
export const replayed = (s: StudyState): StudyState => ({ ...s, t: 0, playing: true });
/** Play from the end is a replay. */
export const toggled = (cut: Cut, s: StudyState): StudyState => (s.playing ? { ...s, playing: false } : finished(cut, s) ? replayed(s) : { ...s, playing: true });

/** Which beat is on. */
export function beatOn({ beats }: Cut, t: number): number { let n = 0; beats.forEach((b, i) => { if (b.at <= t + 1e-6) n = i; }); return n; }
/** Stop on the beat before or after. Going back from partway through one goes to its start. */
export function skipped(cut: Cut, s: StudyState, way: 1 | -1): StudyState {
  const { beats } = cut, now = beatOn(cut, s.t), into = s.t - beats[now]!.at > 1 / STEP_RATE + 1e-6;
  const to = way > 0 ? beats[now + 1]?.at ?? cut.length : beats[into ? now : Math.max(0, now - 1)]!.at;
  return sought(cut, s, to);
}

/** Where an address says to start: `#lab?t=4.2&speed=0.25`. A time on it means stopped there, so that a frame can be sent to someone. */
export function stateFrom(cut: Cut, hash: string, still: boolean): StudyState {
  const q = new URLSearchParams(hash.split('?')[1] ?? ''), asked = q.get('t'), t = asked === null || asked.trim() === '' ? NaN : Number(asked), speed = STUDY_SPEEDS.find((v) => v === Number(q.get('speed'))) ?? 1;
  return Number.isFinite(t) ? { t: clamp(cut, t), speed, playing: false } : { t: 0, speed, playing: !still };
}
export function hashOf(hash: string, s: StudyState): string {
  const q = [...(s.playing ? [] : [`t=${Number(s.t.toFixed(3))}`]), ...(s.speed === 1 ? [] : [`speed=${s.speed}`])];
  return hash + (q.length ? `?${q.join('&')}` : '');
}
