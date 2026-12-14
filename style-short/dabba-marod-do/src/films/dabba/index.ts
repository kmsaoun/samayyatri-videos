// Dabba Marod Do (Sachchi Kahaani #13)
import { FilmDef, Word } from '../../types';
import { DURATION, Film } from './film';
import words from './words.json';

export const dabba: FilmDef = {
  id: 'Dabba',
  captions: { words: 1, y: 0.705, size: 80, lead: 0.02 },
  duration: DURATION,
  words: words as Word[],
  voice: 'dabba/voice.wav',
  create: (canvas, o) => Film.create(canvas, o, 'day'),
};
