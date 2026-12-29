// Short, optional synthesised foley. Nothing plays while seeking.
import { makeRng } from '../src/utils/rng';

let audio: AudioContext | undefined;
let noise: AudioBuffer;
export function enable(on: boolean) {
  if (!on) { void audio?.suspend(); return; }
  if (!audio) {
    audio = new AudioContext();
    noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const rng = makeRng(741), data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = rng.next() * 2 - 1;
  }
  void audio.resume();
}
function voice(hz: number, to: number, duration: number, gain: number, delay = 0, rough = false) {
  if (!audio) return;
  const t = audio.currentTime + delay;
  const amp = audio.createGain();
  amp.gain.setValueAtTime(.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain,t+.005);
  amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
  amp.connect(audio.destination);
  const osc = audio.createOscillator(), src = rough ? audio.createBufferSource() : osc;
  const filter = audio.createBiquadFilter();
  if (src instanceof AudioBufferSourceNode) {
    src.buffer = noise;
    filter.type = 'bandpass';
    src.connect(filter).connect(amp);
  } else src.connect(amp);
  const f = (rough ? filter : osc).frequency;
  f.setValueAtTime(hz,t);
  f.exponentialRampToValueAtTime(to,t+duration);
  src.start(t); src.stop(t+duration);
}
function thump(weight: number) {
  voice(150,42,.26,.24*weight);
  voice(1150,130,.23,.43*weight,0,true);
}
function ring(base: number, volume: number) {
  for (const r of [1,1.52,2.9,4.15]) voice(base*r,base*r*.973,.54/r,volume/r);
}
export function sound(from: number, to: number) {
  if (!audio || audio.state !== 'running') return;
  const at = (ms: number) => from < ms && ms <= to;
  for (const ms of [700,2900,3650]) if (at(ms)) voice(900,4400,.24,.29,0,true);
  if (at(850)) { thump(1); voice(4400,430,.31,.5,0,true); voice(460,130,.19,.17,.06,true); }
  if (at(1285)) { ring(455,.085); thump(.5); }
  if (at(1450)) thump(.63);
  if (at(2150)) voice(1100,240,.15,.22,0,true);
  if (at(3050)) { thump(1); ring(280,.115); }
  if (at(3790)) { thump(.94); ring(573,.15); }
  if (at(4395)) { ring(675,.104); thump(.32); }
  if (at(4630)) ring(835,.06);
  if (at(4765)) ring(1120,.047);
}
