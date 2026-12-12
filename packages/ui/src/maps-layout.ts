/**
 * Whether the page draws the Overworld and Levels side by side or stacked.
 *
 * Chosen in the toolbar and applied by the tracker, which are mounted
 * separately, so the choice lives here where both can reach it. A per-browser
 * choice — see `pref.ts`.
 *
 * `auto` is the width rule the page has always used: side by side when the
 * panels' column is in the `md` band, stacked below it.
 */

import { createPref } from './pref.js';

export type MapsLayout = 'auto' | 'side' | 'stacked';

export const mapsLayout = createPref<MapsLayout>(
  'z1r-tracker:maps-layout',
  ['auto', 'side', 'stacked'],
  'auto',
);
