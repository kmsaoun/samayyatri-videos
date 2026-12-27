// "From wall cleaner to toy" (English true-story Short, Play-Doh): five sets, 19 shots, ends in a loop (skill 8).
import { FilmDef, Word } from '../../types';
import { DURATION, Film } from './film';
import words from './words.json';

export const doh: FilmDef = {
  id: 'PlayDoh',
  captions: { words: 1, y: 0.705, size: 80, lead: 0.02 },
  duration: DURATION,
  words: words as Word[],
  voice: 'doh/voice.wav',
  create: (canvas, o) => Film.create(canvas, o, 'day'),
};
