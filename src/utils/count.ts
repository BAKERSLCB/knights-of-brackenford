// src/utils/count.ts — a number and what it counts: "1 crown", "2 crowns", "0 crowns".
export const counted = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
