// Thandi Hawa (Sachchi Kahaani #17)
import { FilmDef, Word } from '../../types';
import { DURATION, Film } from './film';
import words from './words.json';

export const steel: FilmDef = {
  id: 'Steel',
  captions: { words: 1, y: 0.705, size: 80, lead: 0.02 },
  duration: DURATION,
  words: words as Word[],
  voice: 'steel/voice.wav',
  create: (canvas, o) => Film.create(canvas, o, 'day'),
};
