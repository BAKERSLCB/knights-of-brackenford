import { enter, type Entry } from './round';
import { trial as hunt } from './hunt';

export const trials: Entry[] = [enter('hunt', hunt)];
