/**
 * The doorway states as a short menu: a swatch, the name and a number key
 * each. Shared by the room card's door compass and the sheet's gap picker.
 */

import { CheckIcon } from 'lucide-react';
import { DOOR_STATES_BY_ID, type DoorState } from '@z1r/core';
import { cn } from '#lib/utils';
import { DOOR_STEPS } from './gaps.js';

export function DoorMenu({
  label,
  current,
  onPick,
}: {
  label: string;
  current: DoorState;
  onPick: (door: DoorState) => void;
}) {
  return (
    <div
      role="menu"
      aria-label={label}
      className="grid"
      onKeyDown={(event) => {
        const door = DOOR_STEPS[Number(event.key) - 1];
        if (door && /^[1-9]$/.test(event.key)) {
          event.preventDefault();
          onPick(door);
        }
      }}
    >
      {DOOR_STEPS.map((door, index) => {
        const def = DOOR_STATES_BY_ID.get(door);
        const word = door === 'unknown' ? 'Clear' : (def?.name ?? door);
        const checked = door === current;
        return (
          <button
            key={door}
            type="button"
            role="menuitemradio"
            aria-checked={checked}
            title={def?.name ?? 'Not looked at yet'}
            className={cn(
              'flex h-7 items-center gap-2 rounded-md px-2 text-left text-sm outline-none',
              'hover:bg-accent focus-visible:bg-accent',
              checked && 'font-semibold',
            )}
            onClick={() => onPick(door)}
          >
            <span className="inline-flex w-3 justify-center">
              {checked ? <CheckIcon className="size-3.5" /> : null}
            </span>
            <span data-door={door} className="inline-flex">
              <span className="z1r-door-line" />
            </span>
            <span className="flex-1 truncate">{word}</span>
            <kbd className="text-[0.7rem] text-muted-foreground">{index + 1}</kbd>
          </button>
        );
      })}
    </div>
  );
}
