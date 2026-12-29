export interface Tag { x: number; y: number; text: string; sub?: string; pips?: number; of?: number; mine: boolean; colour: string; /** A choice paying off (1) or costing you (-1), said where it happened. */ pop?: number }
export interface Group { id: string; label: string; value: string; note?: string; options: { id: string; name: string; small?: string }[] }
export interface Prep { go: string; heading: string; rivals: { name: string; colour: string; text: string }[]; bars: { name: string; mine: number; others: { at: number; colour: string }[] }[]; groups: Group[] }
export interface Note { slot: string; text: string; good: boolean; n: number }
/** One line for each thing that happened, counted if it happens again. The newest is last. */
export const note = (all: Note[], slot: string, text: string, good: boolean): void => { const i = all.findIndex((x) => x.text === text), n = i < 0 ? 1 : all.splice(i, 1)[0]!.n + 1; all.push({ slot, text, good, n }); };
/** Something only you can settle, in the middle of a match. */
export interface Ask { label: string; options: { id: string; name: string }[] }
export interface Scene { ask?(): Ask | null; answer?(id: string): void; title: string; size: { w: number; h: number }; line: string; shake: number; notes: Note[]; tick(dt: number): void; draw(ctx: CanvasRenderingContext2D): void; tags(): Tag[]; prep(): Prep | null; set(group: string, id: string): void; go(): void; again(same: boolean): void; over(): boolean; ending(): string; status(): string }
