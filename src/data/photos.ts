import type { ItemId } from '../types';

/**
 * Fotos der Lehrkraft, die fest zur App gehören (Ordner public/fotos).
 * Sie ersetzen die gezeichneten Bildkarten dieser Werkzeuge.
 * Im Lehrkraft-Bereich hochgeladene Fotos haben Vorrang.
 */
export const BUILTIN_PHOTOS: Partial<Record<ItemId, string>> = {
  japansaege: 'fotos/japansaege.jpg',
  feinsaege: 'fotos/feinsaege.jpg',
  laubsaege: 'fotos/laubsaege.jpg',
};
