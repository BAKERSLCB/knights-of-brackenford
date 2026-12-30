// src/labs/knights/chariotStudy/boot.ts — `/#chariotstudylab`: Bram, Pip, one milestone and a haystack. Nobody's race, and nobody's save.
import { CHARIOT_STUDY_HASH } from '../route';
import { openStudy, type StudyViewer } from '../study/viewer';
import { ChariotStudyScene, ROOM } from './scene';
import { BEATS, LENGTH } from './timeline';

export function bootChariotStudy(): StudyViewer {
  const scene = new ChariotStudyScene();
  return openStudy(document.body, {
    title: 'Chariot study', hash: CHARIOT_STUDY_HASH, length: LENGTH, beats: BEATS, room: ROOM,
    about: 'Bram swings a chariot at Pip. Pip brakes, Bram misses, hits a milestone, loses a wheel and cartwheels into a haystack.',
    load: () => scene.load(), paint: (g, w, h, t, calm) => scene.paint(g, w, h, t, calm),
  });
}
