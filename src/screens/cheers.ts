import { acc, named } from '../art/things';

export const CHEERS = ['Super gemacht!', 'Das war toll!', 'Du bist spitze!', 'Juhu, geschafft!', 'Klasse!', 'Das hast du gut gemacht!', 'Bravo!', 'Weiter so!'];
export const stickerLine = (id: string): string => `Du bekommst einen Sticker: ${named(id).name}!`;
export const tapAnimal = (id: string): string => `Tippe auf ${acc(id)}!`;
