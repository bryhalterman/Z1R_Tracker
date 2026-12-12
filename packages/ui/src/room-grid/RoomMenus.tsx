/**
 * The sheet's right-click menus, opened where the pointer was.
 *
 * On a room: the room palette, which sets the staircase and the item in one
 * place, and can clear the room. On a gap: the doorway's states. Both commit
 * through the panel, addressed to the room the menu was opened on.
 */

import {
  ROOM_ITEMS,
  ROOM_LAYOUTS_BY_ID,
  ROOM_STAIRS,
  layoutCanHaveStairs,
  type Action,
  type RoomNote,
  type RoomNotePatch,
  type RoomSide,
  type RoomStairKind,
  type SpriteResolver,
} from '@z1r/core';
import { Button } from '#components/ui/button';
import { Popover, PopoverContent } from '#components/ui/popover';
import { ToggleGroup, ToggleGroupItem } from '#components/ui/toggle-group';
import { Sprite } from '../shared/Sprite.js';
import { Segmented } from '../shared/CardControls.js';
import { stairTitle, stairsPatch, wipePatch } from '../room-card/room-text.js';
import { SIDE_NAME } from './room-facts.js';
import { DoorMenu } from './DoorMenu.js';
import { gapDoor } from './gaps.js';

export interface RoomMenu {
  readonly kind: 'room' | 'gap';
  readonly room: string;
  /** The gap's side; unused on a room. */
  readonly side: RoomSide;
  /** Where the pointer was, in viewport px. */
  readonly x: number;
  readonly y: number;
}

const STAIR_WORD: Record<RoomStairKind, string> = {
  none: 'None',
  item: 'Item stairs',
  transport: 'Transport',
};

/** A zero-size box at the pointer, for the popover to sit beside. */
function pointAt(x: number, y: number) {
  return { getBoundingClientRect: () => DOMRect.fromRect({ x, y, width: 0, height: 0 }) };
}

export function RoomMenus({
  menu,
  level,
  rooms,
  resolver,
  onClose,
  commit,
}: {
  menu: RoomMenu | null;
  level: number;
  rooms: Record<string, RoomNote>;
  resolver: SpriteResolver;
  onClose: () => void;
  commit: (action: Action) => void;
}) {
  return (
    <Popover
      open={menu !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {menu ? (
        <PopoverContent
          anchor={pointAt(menu.x, menu.y)}
          side="bottom"
          align="start"
          className={menu.kind === 'gap' ? 'z1r-ui w-44 p-1' : 'z1r-ui w-80'}
        >
          {menu.kind === 'gap' ? (
            <DoorMenu
              label={`${menu.room} ${SIDE_NAME[menu.side]} door`}
              current={gapDoor(rooms, menu.room, menu.side)}
              onPick={(state) => {
                commit({ type: 'setRoomDoor', level, room: menu.room, side: menu.side, state });
                onClose();
              }}
            />
          ) : (
            <RoomPalette
              level={level}
              room={menu.room}
              rooms={rooms}
              resolver={resolver}
              commit={commit}
              onClose={onClose}
            />
          )}
        </PopoverContent>
      ) : null}
    </Popover>
  );
}

function RoomPalette({
  level,
  room,
  rooms,
  resolver,
  commit,
  onClose,
}: {
  level: number;
  room: string;
  rooms: Record<string, RoomNote>;
  resolver: SpriteResolver;
  commit: (action: Action) => void;
  onClose: () => void;
}) {
  const note = rooms[room];
  const layoutDef = ROOM_LAYOUTS_BY_ID.get(note?.layout ?? '');
  // The same rule the room card keeps: a layout that cannot hold stairs offers none.
  const stairsRuledOut = !!layoutDef && !layoutCanHaveStairs(layoutDef);
  const patch = (next: RoomNotePatch) => commit({ type: 'setRoomNote', level, room, patch: next });
  return (
    <div className="grid gap-2">
      <span className="text-sm font-semibold tabular-nums">{`L${level} · ${room}`}</span>
      <span className="text-[0.7rem] font-medium tracking-wide text-muted-foreground uppercase">Stairs</span>
      <Segmented
        label="What the staircase in this room is"
        value={note?.stairs ?? 'none'}
        options={ROOM_STAIRS.map((stair) => ({
          value: stair.id,
          text: STAIR_WORD[stair.id],
          title: stairTitle(stair),
          disabled: stairsRuledOut && stair.id !== 'none',
        }))}
        onChange={(kind) => {
          if (kind) patch(stairsPatch(kind, note, rooms));
        }}
      />
      <span className="text-[0.7rem] font-medium tracking-wide text-muted-foreground uppercase">Item</span>
      <ToggleGroup
        aria-label="Item in this room"
        variant="outline"
        size="sm"
        spacing={1}
        className="flex-wrap"
        value={note?.item ? [note.item] : []}
        onValueChange={(next) => {
          const item = next[0] ?? '';
          // Picking the item the room already has takes it back off.
          if (!item) commit({ type: 'setRoomItem', level, room, item: '' });
          else patch({ item, cleared: true });
        }}
      >
        {ROOM_ITEMS.map((item) => (
          <ToggleGroupItem
            key={item.id}
            value={item.id}
            title={item.name}
            aria-label={item.name}
            className="size-8 px-0 data-[pressed]:border-primary data-[pressed]:ring-2 data-[pressed]:ring-primary"
          >
            <Sprite resolver={resolver} spriteKey={item.sprite} size={20} />
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className="flex gap-1.5">
        <Button
          variant="destructive"
          size="sm"
          disabled={!note}
          title="Forget everything recorded about this room"
          onClick={() => {
            patch(wipePatch());
            onClose();
          }}
        >
          Clear room
        </Button>
        <Button variant="outline" size="sm" className="ml-auto" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  );
}
