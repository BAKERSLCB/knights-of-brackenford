// A set of sixteen-pixel pictures for the wagon, the roadside and the evening in camp.
// The boxes and tools strapped to the wagon use these same sprites, down to the crest on the helm.
import { PixelBuffer } from '../../pixel';

const INK = {
  k: 0x1b1929, d: 0x412633, b: 0x74402c, t: 0xad6336, o: 0xe29147, l: 0xffca7c,
  s: 0x596381, m: 0x8697b9, a: 0xc3d0de, w: 0xfff4da,
  c: 0x812333, r: 0xd54238, p: 0xff9070, y: 0xf6bb40, g: 0x74963c, h: 0xb7d85d,
};

const ICONS = {
  joust: [
    '.............ww', '............aw.', '...........ya..', '..........wr...', '.........rw....',
    '..yylyyywr.....', '.wyrrccyr......', '.yyryrryo......', '.oyyylyyo......', '.oycyrcyo......',
    '..oyccyo.......', '.tdoyyo........', 'ty..oo.........',
  ],
  bows: [
    '....l..........', '....wo.........', '....aoyt.......', '....m..obt.....', '....m....yo....',
    'rr..m.....ot.w.', 'prryyyyyyyyllwa', 'rr..m.....ot.a.', '....m....yo....', '....m..oty.....',
    '....aotb.......', '....yt.........', '....y..........',
  ],
  armour: [
    '.....wyyy.....', '...aaaywmaa...', '..awwwywaams..', '.awwaaywmamms.', '.ayyyylyyyyyy.',
    '.mssssyassssm.', '.ayykkyakkyym.', '.smsssyasssms.', '.amsmmyammsas.', '..msmmyammsa..',
    '...mamsaamm...', '....ssyss.....',
  ],
  smith: [
    '....wm.........', '...wammt.......', '..wammttt......', '...ms..tot.....', '........tot....',
    'waaaaaaaaaaa...', '.aammmmmmssawaa', '..mmmssmmsssaam', '....smmasmms...', '.....smams.....',
    '....amaaasm....', '...msmmmmsss...',
  ],
  healer: [
    '....looooo....', '....tb..bb....', '.wwwwwwwwwwww.', 'lwwwwwwwwwwwwl', 'owwwwrppwwwwwt',
    'owwwwrrrwwwwwt', 'owwrrrrrrrwwwt', 'owwcrrrrrrwwwt', 'owwwwrrrwwwwwt', 'oaaaacccaaaaat',
    'ommmmmmmmmmmmb', '.tbbbbbbbbbbt.',
  ],
  horse: [
    '....ot...t....', '....lobbtob...', '...dtllllott..', '..dtwlooottb..', '..dtwotktobb..',
    '.dtwwwbtbottb.', '.twwaobloootb.', 'doowtblolootb.', 'tktlototloobb.', 'btltb..tlootb.',
    '.bb...bolootb.', '.....btoottbb.', '....ttbtbbbb..',
  ],
  feast: [
    '..........ww..', '.........www..', '...ool...wwww.', '..lyllotow..w.', '.lyyloooot....',
    '.oyottttttb...', '.totbbbtbotb..', '..tbccbtobtbb.', '.hggrrggbgbhg.', 'waaawwawwwaawa',
    '.aammmmmmmmms.', '...ssssssss...',
  ],
  goods: [
    '.......gh.....', '...h..g..h..g.', '..grrg..pr.g..', '.gprrrgprrrrg.', '.grcclggccrrg.',
    'wlloolllllooll', 'otttbbbttttttb', 'btllooooooootb', 'bybbbtbbbbbbob', 'btooooooootttb',
    '.bbbbbbbbbbbb.',
  ],
  chariot: [
    '..yy..........', '..oprpp.......', '..ocrrrcc.....', '..orc.........', '..b.........yt',
    '.lyyyyyyyyyyot', '.oryrccyccyoob', '..oyrrryrrybt.', '..tbbbbbbbbbb.', '.oyo......oyo.',
    'obdby....obdby', 'bdydt....bdydt', '.obo......obo.',
  ],
} as const;

export type LoadItem = keyof typeof ICONS;

export function cargoArt(id: LoadItem): PixelBuffer {
  const out = new PixelBuffer(18, 16), rows = ICONS[id];
  out.sprite(rows, INK, Math.floor((out.w - rows[0].length) / 2), Math.floor((out.h - rows.length) / 2));
  out.outline(INK.k);
  return out;
}
