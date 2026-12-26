// Painted for a market sign. Cows and ducks come straight from the family's plot.
import { fromGrid, type PixelBuffer } from '../../pixel';
import { cowArt, duckArt, sheepArt } from './villagers';

const ink = {
  k: 0x261e30, y: 0xf4b454, a: 0xffdf7e, f: 0xfff3c8, r: 0xb85a35, b: 0x854633,
  w: 0xfff7e1, s: 0xdabda4, d: 0x31533d, g: 0x529052, l: 0xabe068, m: 0xec9192, p: 0x9a4e76,
  t: 0xffb3a0, e: 0xcc665f, v: 0xff5643, q: 0xffd6b4,
  o: 0xe66036, c: 0x9b293e, h: 0xafe3df,
};
const signs = {
  pigs: [
    '............kk....kk..','...........kttk..ktk..','......kkkkktmttkkmtk..',
    '..kkkktqqtttmettttttk.','.k.ktqttttttmtttttttk.','..kktqttttttttttktktk.',
    '....ktttttttttttttkkkk','....kttttttttttttkmemk','....kmmttttttttttkkkkk',
    '.....kemmmmmmmmemmmk..','.....kmmkeeeeeekkek...','.....kmkk..kk.kmk.....',
    '.....kk.......kk......',
  ],
  apples: [
    '.....kk..kkk....','.....kbkklllk...','......kbdggk....','...kkkkrkkk.....',
    '..kvvvvcvvvkk...','.kvwfvvvvvvvck..','.kvfvvvvvvvvck..','.kvvvvvvvvvvck..',
    '.kvmvvvvvvvcck..','..kvmvvvvvcck...','..kcvvvvcccpk...','...kccckcckk....',
    '....kkk.kk......',
  ],
  hay: [
    '....a.g..a....','....gka.ky..a.','.a.kaaykyakg..','..kyafygyfyak.',
    '.kayffgfyayayk','kykrkyyyyykyrk','kayakgyaykgayk','kygfkrkyykgaak',
    'kyygkyyygkyyrk','krygkgyyykrgkk','.kkgkrkygkkk..','...kkgkkkk....',
  ],
  wheat: [
    '......kk......', '..kk.kaak.kk..', '..kakkyykkak..', '.kaykkyykkyak.', '.kyrkayyakryk.',
    '..kyk.yykkyk..', '...kykyykyk...', '..d.kyyyyk.d..', '...gkkrrkkg...', '....kroook....',
    '....kyrryk....', '...kykyykyk...', '...kk.kk.kk...',
  ],
  barley: [
    '...k..k..k....', '.k.yk.y.ky..k.', '..ykykykykky..', '..kyykaayyyk..', '..kaykyyyak...',
    '...kykayyk.k..', '...kayyk.kyk..', '....kkykkyk...', '...d.kykyk....', '...lgkyyk.....',
    '....glgk......', '.....kyd......', '.....kyk......',
  ],
  oats: [
    '......kk......', '....kkyakk....', '...kfakyyak...', '..kaskykkykk..', '..kkkyk.kyfk..',
    '...kfykkkask..', '..kfskykkkk...', '..kk.kyaafk...', '....kfykkk....', '...kfsyk..kg..',
    '...kkkykkglk..', '.....kyggkk...', '.....kykk.....',
  ],
  turnips: [
    '......kk..kk..', '..kk.kglkkgdk.', '.klgkkggklgk..', '.kglgkdggkk...', '..kkgdddk.....',
    '...kpppppk....', '..kpmmmmmppk..', '.kmmwwwwmmmpk.', '.kswwwwwwwssk.', '..kswwwwwssk..',
    '...kkssskkk...', '.....ksk......', '......kk......',
  ],
  peas: [
    '.........kkk..', '......kkklgk..', '.....kggdgk...', '....kgllgdkk..', '...klllgldgk..',
    '..kgggggldk...', '.kglflgldk....', '.kgllgldk.....', '.kggggdk......', '.klfggk.......',
    '.kllgk...kkk..', '..kkk...klfgk.', '........kggdk.', '.........kkk..',
  ],
  hens: [
    '.........k.k..', '........kocck.', '.......kwwwwk.', '...kk..kwkwsky', '.kkssk.kwwcck.',
    '.kbbbkkwwwck..', '..krswwwssk...', '..kbrbwwwwk...', '..ksrbbbssk...', '...ksswssk....',
    '....kkkkk.....', '.....y.y......', '.....yy.yy....',
  ],
  bees: [
    '....kkkkk.....', '...kyaaaak....', '..kyfffayyk...', '..kryyyyyrk...', '.kyyaaaayykk..',
    '.kfyrrryyybk..', '.kryyyyyyyrk..', 'kyyyaaaayyyyk.', 'krryrkkkryrrk.', 'kyaaykkkyaayk.',
    'kryyrkkkryyrk.', '.kkkkkkkkkkk..',
  ],
} as const;
export function marketArt(key: keyof typeof signs | 'ducks' | 'cattle' | 'sheep'): PixelBuffer {
  return key==='sheep' ? sheepArt(false) : key==='ducks' ? duckArt(false) : key==='cattle' ? cowArt() : fromGrid(signs[key],ink);
}
