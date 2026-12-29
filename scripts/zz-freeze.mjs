// Temporary probe: the house walk over and over, each time with its own fixed dice, watching the processes.
import { webkit } from 'playwright-core'; import { execSync } from 'node:child_process';
import { runHouse } from './e2e-webkit/house/house.mjs';
const ps = () => { try { return execSync("ps -eo pid,pcpu,rss,etimes,comm --sort=-pcpu | head -6; free -m | sed -n 2p").toString(); } catch { return ''; } };
const browser = await webkit.launch(), make = browser.newContext.bind(browser);
let seed = 0, bad = 0;
browser.newContext = async (o) => {
  const c = await make(o); await c.addInitScript((s) => { let a = s; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, seed);
  return c;
};
for (seed = 1; seed <= Number(process.env.TIMES); seed++) {
  const t = Date.now(); let slow = null; const watch = setInterval(() => { if (Date.now() - t > 32000 && slow === null) slow = ps(); }, 1000);
  const failed = await runHouse(browser); clearInterval(watch); bad += failed;
  console.log(`dice ${seed}: ${failed ? 'FAILED' : 'fine'} in ${Math.round((Date.now() - t) / 1000)}s`); if (failed && slow) console.log(slow);
}
console.log(`TOTAL ${bad} of ${process.env.TIMES}`); process.exit(0);
