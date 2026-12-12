/**
 * The doorways between the sheet's rooms, worked out without React.
 *
 * The sheet is laid out on a grid of 17 by 17 tracks: a gap track, then a room
 * and a gap for each of the eight columns, and the same down the rows. Every
 * gap that runs between two rooms, or between a room and the sheet's edge, is
 * one doorway. Core keeps a doorway on both rooms it joins, so a gap reads one
 * side and writes through the reducer, which records both.
 */

import {
  OPPOSITE_SIDE,
  ROOM_COLUMNS,
  ROOM_ROWS,
  roomId,
  roomNeighbor,
  type DoorState,
  type RoomNote,
  type RoomSide,
} from '@z1r/core';

export interface Gap {
  /** Stable key: the room and side the gap is addressed by. */
  readonly key: string;
  /** `v` runs up and down between two columns; `h` runs across between two rows. */
  readonly axis: 'v' | 'h';
  /** 1-based grid track, for `grid-row` and `grid-column`. */
  readonly row: number;
  readonly column: number;
  /** The room this gap is addressed by, and which of its sides it is. */
  readonly room: string;
  readonly side: RoomSide;
}

/** A room's 1-based grid tracks: rooms sit on the even tracks. */
export function roomTrack(index: number): number {
  return index * 2;
}

function upright(col: number, row: number): Gap {
  // Gap `col` sits left of room `col + 1`; the last one is the right edge.
  const inside = col < ROOM_COLUMNS;
  const room = roomId(inside ? col + 1 : ROOM_COLUMNS, row);
  const side: RoomSide = inside ? 'west' : 'east';
  return { key: `${room}-${side}`, axis: 'v', row: roomTrack(row), column: col * 2 + 1, room, side };
}

function across(col: number, row: number): Gap {
  // Gap `row` sits above room row `row + 1`; the last one is the bottom edge.
  const inside = row < ROOM_ROWS;
  const room = roomId(col, inside ? row + 1 : ROOM_ROWS);
  const side: RoomSide = inside ? 'north' : 'south';
  return { key: `${room}-${side}`, axis: 'h', row: row * 2 + 1, column: roomTrack(col), room, side };
}

function buildGaps(): readonly Gap[] {
  const gaps: Gap[] = [];
  for (let row = 1; row <= ROOM_ROWS; row++) {
    for (let col = 0; col <= ROOM_COLUMNS; col++) gaps.push(upright(col, row));
  }
  for (let row = 0; row <= ROOM_ROWS; row++) {
    for (let col = 1; col <= ROOM_COLUMNS; col++) gaps.push(across(col, row));
  }
  return gaps;
}

/** Every doorway on the sheet, edges included: 72 upright and 72 across. */
export const GAPS: readonly Gap[] = buildGaps();

/**
 * What a doorway turned out to be. Read off the room the gap is addressed by,
 * and off the room across it when that side is unknown: a save from before
 * doorways were shared may have recorded only the other side.
 */
export function gapDoor(rooms: Record<string, RoomNote>, room: string, side: RoomSide): DoorState {
  const here = rooms[room]?.doors[side] ?? 'unknown';
  if (here !== 'unknown') return here;
  const across = roomNeighbor(room, side);
  return across ? (rooms[across]?.doors[OPPOSITE_SIDE[side]] ?? 'unknown') : 'unknown';
}

/**
 * The order a left click steps a gap through, back to unknown at the end, and
 * the order the door pickers list and number them. Most-met first.
 */
export const DOOR_STEPS: readonly DoorState[] = ['open', 'wall', 'shutter', 'locked', 'unknown'];

/** The state after `current` on a left click. */
export function nextDoor(current: DoorState): DoorState {
  const index = DOOR_STEPS.indexOf(current);
  return DOOR_STEPS[(index + 1) % DOOR_STEPS.length] ?? 'open';
}
