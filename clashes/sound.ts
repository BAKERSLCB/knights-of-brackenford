// Optional arena foley, triggered when playback crosses a cue. Seeking is silent.
import { makeRng } from '../src/utils/rng';
import { BLOCK, PARRY, DUCK, BASH, HELM } from './timing';

let audio: AudioContext | undefined, bus: GainNode | undefined, noise: AudioBuffer;
export async function enable(on = true): Promise<void> {
  if (!on) {
    // Disconnect the old tails so they don't resume on the next unmute.
    bus?.disconnect();
    bus = undefined;
    await audio?.suspend();
    return;
  }
  if (!audio) {
    audio = new AudioContext();
    noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const rng = makeRng(741), data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = rng.next() * 2 - 1;
  }
  if (!bus) {
    bus = audio.createGain();
    bus.connect(audio.destination);
  }
  await audio.resume();
}

// A swept resonator for cloth, sand and air, or one partial of a ringing object.
function voice(hz: number, endHz: number, duration: number, level: number,
  kind: 'noise' | 'tone' | 'grunt' = 'tone', attack = .003, delay = 0) {
  if (!audio || !bus) return;
  const t = audio.currentTime + delay;
  const amp = audio.createGain();
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(level, t + attack);
  amp.gain.exponentialRampToValueAtTime(level * .001, t + duration);
  amp.connect(bus);
  const sweep = (param: AudioParam) => {
    param.setValueAtTime(hz, t);
    param.exponentialRampToValueAtTime(endHz, t + duration * .76);
  };
  if (kind === 'noise') {
    const src = audio.createBufferSource(), filter = audio.createBiquadFilter();
    src.buffer = noise;
    filter.type = 'bandpass';
    filter.Q.value = .9;
    sweep(filter.frequency);
    src.connect(filter).connect(amp);
    src.start(t, (hz % 491) / 1000);
    src.stop(t + duration);
  } else {
    const osc = audio.createOscillator();
    osc.type = kind === 'grunt' ? 'triangle' : 'sine';
    sweep(osc.frequency);
    osc.connect(amp);
    osc.start(t); osc.stop(t + duration);
  }
}

function weight(gain: number) {
  voice(160, 42, .255, .21 * gain);
  voice(770, 180, .19, .44 * gain, 'noise');
}

// Steps have much less pitch than a body blow. Sand precedes the boot and a
// few bits of armour settle just after it.
function step(heavy: boolean, time: number) {
  const variation = 1 + .035 * ((time / 25) % 5 - 2);
  voice(heavy ? 119 : 161, 58, .13, heavy ? .042 : .023, 'tone', .003, .012);
  voice((heavy ? 640 : 920) * variation, 210, .17, heavy ? .205 : .11, 'noise');
  voice(3220 * variation, 920, .25, .084, 'noise', .018);
  voice(2220 / variation, 3860, .094, heavy ? .074 : .054, 'noise', .004, .041);
}

function ring(base: number, life: number, gain: number, blade = true) {
  // Slight beating in the lower pair, inharmonic upper partials for the clank.
  for (const ratio of [1, 1.026, 1.57, 2.73, 2.89, 3.93, 4.46, 5.86, 6.21]) {
    voice(base * ratio, base * ratio * .986, life / ratio ** .28, gain * .53 / ratio ** .4);
  }
  if (blade) {
    voice(3270, 2200, .28, gain * 3.7, 'noise');
    voice(2420, 820, .18, gain * 2.2, 'noise', .005, .021);
    voice(4321, 4130, .58, gain * .26, 'tone', .004, .012);
  }
  voice(7100, 1550, .12, gain * 4, 'noise');
}

function cheer(gain: number) {
  // Faint overlapping calls behind the swell of the crowd.
  for (const pitch of [246, 294, 320, 397, 406, 472, 523]) {
    voice(pitch, pitch * 1.24, 1.24, gain * .035, 'grunt', .22, .11 + (pitch % 70) / 600);
  }
  voice(420, 690, 1.4, gain, 'noise', .22, .07);
  voice(920, 720, 1.2, gain * .6, 'noise', .27, .11);
}

export function sound(from: number, to: number, loose: boolean) {
  if (!bus || audio?.state !== 'running') return;
  const at = (ms: number) => from < ms && ms <= to;
  for (const foot of [475, 1225, 1650, 2700, 3500, 4525, 4750, 4900, 5650, 5950]) {
    if (at(foot)) step(true, foot);
  }
  for (const foot of [350, 925, 1475, 1700, 2300, 3225, 4200, 4775, 5425, 6375]) {
    if (at(foot)) step(false, foot);
  }
  if (at(100)) cheer(.048);
  for (const swing of [BLOCK, DUCK]) {
    if (at(swing - 175)) voice(380, 1950, .35, .39, 'noise', .135);
  }
  for (const swing of [PARRY, HELM]) {
    if (at(swing - 125)) voice(970, 5100, .24, .24, 'noise', .092);
  }
  if (at(BLOCK)) {
    weight(1);
    ring(304, .42, .082);
    voice(1720, 530, .24, .23, 'noise', .007, .035);
  }
  if (at(PARRY)) {
    ring(973, 1.02, .092);
    voice(3980, 930, .31, .25, 'noise', .016, .055);
  }
  if (at(DUCK)) voice(1250, 190, .42, .33, 'noise', .025);
  if (at(BASH)) {
    weight(1.25);
    voice(146, 84, .45, .23, 'grunt', .06, .073);
    voice(297, 166, .39, .126, 'grunt', .076, .065);
    voice(467, 252, .39, .49, 'noise', .062, .09);
  }
  if (at(HELM)) {
    weight(.65);
    if (loose) ring(568, .63, .103);
    cheer(.17);
  }
  if (!loose) return;
  // Three dwindling, rising notes as the loose helmet bounces.
  if (at(6050)) { weight(.35); ring(715, .39, .068, false); }
  if (at(6300)) { weight(.19); ring(877, .32, .047, false); }
  if (at(6450)) ring(1136, .29, .036, false);
}
