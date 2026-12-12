/**
 * The header's app settings: a gear button that opens the per-browser choices
 * in a popover, so they stay out of the way of the run's own buttons.
 */

import { SettingsIcon } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '#components/ui/popover';
import { buttonVariants } from '#components/ui/button';
import { cn } from '#lib/utils';
import { DoorGapToggle, MapsLayoutToggle } from './MapsLayoutToggle.js';

export function SettingsMenu({ mapsToggle }: { mapsToggle: boolean }) {
  return (
    <Popover>
      <PopoverTrigger
        className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'z1r-ui ml-auto')}
        title="App settings, remembered in this browser"
      >
        <SettingsIcon aria-hidden="true" />
        Settings
      </PopoverTrigger>
      <PopoverContent align="end" className="z1r-ui flex w-auto flex-col gap-2 p-3">
        <span className="text-xs text-muted-foreground">App settings</span>
        {/* Only where the page lays out both maps; the docks draw one each. */}
        {mapsToggle ? <MapsLayoutToggle /> : null}
        <DoorGapToggle />
      </PopoverContent>
    </Popover>
  );
}
