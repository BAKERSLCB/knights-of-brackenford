export const WORK = {
  stretch:3,
  fees:{tack:10,iron:12,ash:8},
  patternSaving:4,
  sell:0.5,
  together:1,
  lessons:{iron:2,ash:1},
  signal:0.04,
  ram:{chance:0.10,pays:0.7},
} as const;
export const period=(turn:number)=>Math.floor((turn-1)/WORK.stretch);
