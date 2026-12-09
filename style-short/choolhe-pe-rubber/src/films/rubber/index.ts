// Choolhe Pe Rubber (Sachchi Kahaani #9)
import { FilmDef, Word } from '../../types';
import { DURATION, Film } from './film';
import words from './words.json';

export const rubber: FilmDef = {
  id: 'Rubber',
  captions: { words: 1, y: 0.705, size: 80, lead: 0.02 },
  duration: DURATION,
  words: words as Word[],
  voice: 'rubber/voice.wav',
  create: (canvas, o) => Film.create(canvas, o, 'day'),
};
