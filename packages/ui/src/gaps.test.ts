import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { emptyRoom, type RoomNote } from '@z1r/core';
import { GAPS, gapDoor, nextDoor } from './room-grid/gaps.js';

const room = (doors: Partial<RoomNote['doors']>): RoomNote => ({
  ...emptyRoom(),
  doors: { ...emptyRoom().doors, ...doors },
});

test('every doorway on the sheet has one gap, edges included', () => {
  assert.equal(GAPS.length, 144);
  assert.equal(new Set(GAPS.map((gap) => gap.key)).size, 144);
  // Gaps sit on odd tracks across their run and even tracks along it.
  const first = GAPS.find((gap) => gap.room === 'A1' && gap.side === 'west');
  assert.deepEqual(first && [first.axis, first.row, first.column], ['v', 2, 1]);
  const between = GAPS.find((gap) => gap.room === 'A2' && gap.side === 'west');
  assert.deepEqual(between && [between.row, between.column], [2, 3]);
  const bottom = GAPS.find((gap) => gap.room === 'H8' && gap.side === 'south');
  assert.deepEqual(bottom && [bottom.axis, bottom.row, bottom.column], ['h', 17, 16]);
  // The shared side is only ever addressed from one room.
  assert.equal(
    GAPS.some((gap) => gap.room === 'A1' && gap.side === 'east'),
    false,
  );
});

test('a gap reads its own room, and the room across when that side is unknown', () => {
  assert.equal(gapDoor({}, 'A2', 'west'), 'unknown');
  assert.equal(gapDoor({ A2: room({ west: 'wall' }) }, 'A2', 'west'), 'wall');
  // An older save may hold only the other side.
  assert.equal(gapDoor({ A1: room({ east: 'shutter' }) }, 'A2', 'west'), 'shutter');
  assert.equal(gapDoor({ A1: room({ east: 'shutter' }), A2: room({ west: 'open' }) }, 'A2', 'west'), 'open');
  // At the grid's edge there is no room across.
  assert.equal(gapDoor({}, 'A1', 'west'), 'unknown');
});

test('a left click steps a gap open, wall, shutter, locked, then back to unknown', () => {
  assert.equal(nextDoor('unknown'), 'open');
  assert.equal(nextDoor('open'), 'wall');
  assert.equal(nextDoor('wall'), 'shutter');
  assert.equal(nextDoor('shutter'), 'locked');
  assert.equal(nextDoor('locked'), 'unknown');
});
