/**
 * The toolbar's per-browser choices, each a joined strip drawn like the Levels
 * strip so the pressed choice reads by its fill, its weight and an underline
 * rather than by hue: how the two maps sit, how wide the dungeon sheet's door
 * gaps are, and what a right click on a room does.
 */

import { useSyncExternalStore } from 'react';
import { ToggleGroup, ToggleGroupItem } from '#components/ui/toggle-group';
import { mapsLayout, type MapsLayout } from '../maps-layout.js';
import { doorGap, roomRightClick, type DoorGap, type RoomRightClick } from '../dungeon-prefs.js';
import type { Pref } from '../pref.js';

interface Choice<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly title: string;
}

function PrefToggle<T extends string>({
  label,
  ariaLabel,
  pref,
  choices,
}: {
  label: string;
  ariaLabel: string;
  pref: Pref<T>;
  choices: readonly Choice<T>[];
}) {
  const value = useSyncExternalStore(pref.watch, pref.get);
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <ToggleGroup
        aria-label={ariaLabel}
        variant="outline"
        size="sm"
        spacing={0}
        value={[value]}
        // Pressing the choice already made would empty the group; there is
        // always a choice, so that click is a no-op.
        onValueChange={(next) => {
          const picked = next[0] as T | undefined;
          if (picked) pref.set(picked);
        }}
      >
        {choices.map((choice) => (
          <ToggleGroupItem
            key={choice.value}
            value={choice.value}
            title={choice.title}
            className={
              'cursor-pointer px-2 text-xs ' +
              'data-[pressed]:bg-primary data-[pressed]:font-bold data-[pressed]:text-primary-foreground ' +
              'data-[pressed]:underline data-[pressed]:underline-offset-4 ' +
              'data-[pressed]:hover:bg-primary data-[pressed]:hover:text-primary-foreground'
            }
          >
            {choice.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

const LAYOUT_CHOICES: readonly Choice<MapsLayout>[] = [
  {
    value: 'auto',
    label: 'Auto',
    title: 'Side by side when the window is wide enough, stacked when it is not',
  },
  { value: 'side', label: 'Side by side', title: 'Overworld and Levels side by side at every width' },
  { value: 'stacked', label: 'Stacked', title: 'Overworld above Levels at every width' },
];

const GAP_CHOICES: readonly Choice<DoorGap>[] = [
  { value: 'thin', label: 'Thin', title: 'Door gaps between rooms 6px wide' },
  { value: 'medium', label: 'Medium', title: 'Door gaps between rooms 9px wide' },
  { value: 'wide', label: 'Wide', title: 'Door gaps between rooms 12px wide' },
];

const RIGHT_CLICK_CHOICES: readonly Choice<RoomRightClick>[] = [
  { value: 'palette', label: 'Palette', title: 'Right-click a room to set its stairs and item' },
  { value: 'clear', label: 'Clear', title: 'Right-click a room to clear everything recorded about it' },
];

export function MapsLayoutToggle() {
  return <PrefToggle label="Maps" ariaLabel="Map layout" pref={mapsLayout} choices={LAYOUT_CHOICES} />;
}

export function DoorGapToggle() {
  return <PrefToggle label="Door gaps" ariaLabel="Door gap width" pref={doorGap} choices={GAP_CHOICES} />;
}

export function RoomRightClickToggle() {
  return (
    <PrefToggle
      label="Right-click room"
      ariaLabel="What a right click on a room does"
      pref={roomRightClick}
      choices={RIGHT_CLICK_CHOICES}
    />
  );
}
