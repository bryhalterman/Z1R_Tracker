/**
 * How the dungeon sheet behaves in this browser: how wide the door gaps
 * between rooms are drawn, and what a right click on a room does. Per-browser
 * choices — see `pref.ts`. Set in the toolbar, read by the room sheet.
 */

import { createPref } from './pref.js';

export type DoorGap = 'thin' | 'medium' | 'wide';

/** The gap's width in px for each choice. Wide is the default. */
export const DOOR_GAP_PX: Readonly<Record<DoorGap, number>> = { thin: 6, medium: 9, wide: 12 };

export const doorGap = createPref<DoorGap>('z1r-tracker:door-gap', ['thin', 'medium', 'wide'], 'wide');

/** A right click on a room opens the room palette, or clears the room. */
export type RoomRightClick = 'palette' | 'clear';

export const roomRightClick = createPref<RoomRightClick>(
  'z1r-tracker:room-right-click',
  ['palette', 'clear'],
  'palette',
);
