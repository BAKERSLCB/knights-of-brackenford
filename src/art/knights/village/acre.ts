// A cleared field gets one strip in addition to the ordinary barley. Heights match cropTile's ten spare pixels.
import { noise2, PixelBuffer } from '../../pixel';
import { CROP_UP, tilledTile } from './plots';
import { marketArt } from './produce';
import type { Season } from './seasons';

const seedHeads={
  wheat:[0xb47a31,0xefbb50,0xffe997],barley:[0x99762d,0xeb9e3b,0xffcd70],
  oats:[0x657e36,0xd5cb72,0xffffce],hay:[0x598834,0xbcca44,0xf9ed76],
  turnips:[0x487636,0x92cf4e,0xfff2d4],peas:[0x386338,0x7fb83b,0xc6ed73],
} as const;
export function acreage(k:keyof typeof seedHeads,season:Season,cut:boolean,variant:number) {
  const tile=new PixelBuffer(64,32+CROP_UP);
  tile.blit(tilledTile(season),0,CROP_UP);
  if(season==='snow') return tile;
  const ripe=season==='harvest', young=season==='blossom', leaf=ripe?seedHeads[k][1]:0x77b53a;
  const broad=k==='turnips'||k==='peas';
  // Furrows run along a single tile axis. An occasional missing stalk and patches of shade break up a long row.
  for(let row=0;row<6;row++) for(let stem=0;stem<16;stem++) {
    if(broad && stem%4!==1) continue;
    const u=(stem+.5)/16,v=(row+.5)/6,x=Math.round(32+(u-v)*32),y=CROP_UP+Math.round((u+v)*16);
    const f=noise2(stem+13*variant,row,513);
    if(cut || f<0.06) {
      if(f>.45) tile.set(x,y-1,0xdbab56);
      continue;
    }
    if(young) {
      if(broad||f>.32) {tile.set(x,y-1,0x529134);tile.set(x-1,y-2,0xbcde68);}
      continue;
    }
    if(broad) {
      if(ripe&&k==='turnips') {
        tile.fillRect(x-2,y-2,5,2,0xcc7382);tile.fillRect(x-1,y,3,1,0xfff0c2);
        tile.set(x-1,y-2,0xffdcda);
      }
      const z=y-(k==='peas'?5:ripe?4:2);
      tile.line(x,y-1,x,z-1,0x336432);
      tile.fillRect(x-2,z-1,2,2,0x519c37);tile.fillRect(x+1,z-2,2,2,leaf);tile.set(x,z-3,0xc9eb64);
      if(k==='peas' && f>.23) {
        tile.fillRect(x+1,z+1,2,ripe?4:2,ripe?0x76ae2f:0xe2a4d2);
        tile.set(x+2,z+1,ripe?0xe3f38e:0xffebef);
      }
      continue;
    }
    const z=y-(k==='hay'?5:9)+Math.floor(f*3),tip=ripe?seedHeads[k][2]:0xb1d857;
    tile.line(x,y-1,x,z,ripe?seedHeads[k][0]:0x487d27);
    tile.fillRect(x,z,1,k==='hay'?2:4,leaf);
    tile.set(x,z-1,tip);
    if(k==='oats'&&f>.35){tile.set(x-1,z+1,tip);tile.set(x+1,z+2,leaf);}
    if(k==='barley') tile.set(x+1,z,f>.5?tip:leaf);
    if(k==='wheat') tile.fillRect(x-1,z+1,1,2,leaf);
    if(k==='hay'&&f>.92) tile.set(x+1,z,0xfff1c1);
  }
  if(cut&&variant && k==='hay') tile.blit(marketArt('hay'),23,14);
  return tile;
}

/** Painted plank and pegged leg at the end of a row. */
export function cropSign(kind:Parameters<typeof marketArt>[0]):PixelBuffer {
  const icon=marketArt(kind), w=Math.max(23,icon.w+6), h=Math.max(21,icon.h+6), sign=new PixelBuffer(w,h+10);
  const x=Math.floor(w/2);
  sign.fillRect(x-2,h-2,5,12,0x392432);sign.fillRect(x-1,h-2,2,11,0xa26841);
  sign.fillRect(0,1,w,h-2,0x392432);sign.fillRect(1,0,w-2,h,0x392432);
  sign.fillRect(1,2,w-2,h-4,0xd79a59);sign.fillRect(2,1,w-4,h-3,0xffe2a3);
  sign.fillRect(3,3,w-6,h-6,0xedb86e);sign.set(2,2,0x653c31);sign.set(w-3,2,0x653c31);
  sign.blit(icon,Math.floor((w-icon.w)/2),Math.floor((h-icon.h)/2));
  return sign;
}
