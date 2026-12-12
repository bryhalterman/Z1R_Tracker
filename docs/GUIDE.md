# Z1R Tracker user guide

This guide covers every panel and control in the tracker,
in the order you meet them during a Zelda 1 Randomizer run.
Set up the seed first, then record finds from the Items palette,
the overworld map, and the dungeon room map.
The Locations panel and the Triforce fill in from what you place on the maps.

## Open the tracker

The tracker ships in three forms that share one codebase:

| Form | How to open it | Use it when |
| --- | --- | --- |
| Web | Open <https://bryhalterman.github.io/Z1R_Tracker/> | You want nothing to install |
| Desktop | Unzip the release and open `index.html`, or run `start.cmd` or `start.sh` | You play offline |
| OBS | Run `npm run start:obs` and add its pages to OBS | You stream the run |

The OBS form splits the tracker into a read-only overlay and clickable docks.
See the [OBS setup guide](OBS.md) for the walkthrough.

Every panel has a ▾ arrow beside its title.
Click it to collapse or expand the panel.
The tracker remembers which panels you collapsed.

## Know the page layout

The page has a header across the top,
a column down the left edge that stays in view as the page scrolls,
and the maps to its right:

| Area | What it holds |
| --- | --- |
| Header | Seed, Hints, Export, Import, Reset, and Settings |
| Left column | Item locations, one row per level, above the item palette |
| Overworld and Levels | The overworld map and the dungeon room map |

**Settings** at the right end of the header opens the app settings.
**Maps** sets how the two maps sit:

- **Auto** puts them side by side when the window is wide enough,
  and stacks them when it is not.
- **Side by side** keeps them side by side at every width.
- **Stacked** puts the overworld above the dungeon room map at every width.

**Door gaps** sets how wide the doorway gaps between dungeon rooms are:
**Thin**, **Medium**, or **Wide**, the default.

Each setting is remembered in this browser.

## Set up the seed

Click **Seed** in the header before you start playing.
The seed settings slide in from the right;
press Esc, click ×, or click outside them to close them.
Only the fields that change what the tracker shows are controls;
everything else goes in **Flags** or **Notes**.

| Field | What it does |
| --- | --- |
| Seed | Stores the seed number for your own reference |
| Flags | Stores the full flag string as typed; the tracker never reads it |
| Dungeon Quest | Sets how many item slots each level has and whether each is a floor or stair slot |
| Overworld Quest | Sets which overworld map the map panel is drawn on |
| Item Shuffle | Records which item pool is in play |
| Shuffle dungeon drops | Records that the Triforce, hearts, keys, compass, and map join the shuffle |
| Shuffle minor drops | Records that a level can hold extra floor items |
| Important items in 9 | Records that the Ladder, Raft, Bracelet, Recorder, or Bow may be in Level 9 |
| Mirrored overworld | Flips the overworld map and its hint regions left to right |
| Notes | Free text for anything else |

**Dungeon Quest** offers 1st Quest, 2nd Quest, Mixed Quest, Shapes,
Mixed + Shapes,
Random No Shapes, and Random.
When the quest choice leaves it open which quest each half of the game uses,
a **Quest split** control appears.
Set **L1-6** and **L7-9** once you know which quest each half turned out to be.

**Overworld Quest** is a separate setting in the randomizer,
for which caves and secrets the overworld has.
It offers 1st Quest, 2nd Quest, Mixed Quest - 1st, Mixed Quest - 2nd, and Random.
Each quest has its own map, and both Mixed options share the Mixed map.
Random shows the 1st Quest map until you pick the quest you found.
**Mirrored overworld** flips whichever map is in use.

The per-quest slot tables and the region data are in
the [seeds and item locations notes](SEEDS.md).

## Track items with the palette

The **Items** panel is a palette.
You drag an item to where you found it, or arm it and then click there.
Hover over or focus the **?** at the end of the panel title
for a reminder of how the palette works and which item is armed.

### Place an item you found

Drag the item from the palette onto any of these:

- The room on the dungeon map where you found it
- The screen on the overworld map where you found it
- The room card, for the selected room

To place it with clicks instead:

1. Right-click the item in the palette, or focus it and press **Enter**.
   It gets a thicker ring, and the **?** tooltip reads, for example,
   "Bow armed — click a room or an overworld screen."
1. Click the room or the overworld screen where you found it.

The item lands there and the palette puts it down, so one find is one placement.
To put an armed item down without placing it,
right-click it again or press **Esc**.
Placing the same item on the same room or screen again removes it.

Each item only lands where it can appear in the game:

- Rooms take shuffle-pool items, Bombs, and the dungeon pickups.
- Overworld screens take shuffle-pool items, Bombs,
  and the overworld-only items.
- A room or screen that cannot hold the item refuses the drop,
  and a click on it does nothing.

### Find each tier of an item that upgrades

Every tier has its own tile,
and the tiers of one item sit together in a bordered strip:

- Sword: Wooden Sword, White Sword, Magical Sword
- Boomerang: Boomerang, Magical Boomerang
- Arrow: Wooden Arrow, Silver Arrow
- Candle: Blue Candle, Red Candle
- Ring: Blue Ring, Red Ring
- Potion: Blue Potion, Red Potion

The Wooden Arrow and the Blue Ring are bought in shops rather than found,
so their tiles have a dashed border and cannot be armed or dragged.

### Mark an item held

Click a tile to mark that item held.
For an item that upgrades, the click sets the item to that tier;
clicking a tier you already hold drops the item to the tier below.
With the keyboard, focus the tile and use the Right or Up arrow to raise it,
and the Left or Down arrow to lower it.

Held items are filled with a solid ring;
items you do not hold are hollow and gray.
An item that has been placed somewhere lists where in its tooltip.

### Know the palette groups

The palette has three groups:

| Group | Items |
| --- | --- |
| Pool | Sword, Boomerang, Bow, Arrow, Candle, Ring, Recorder, Wand, Magical Key, Bombs, Potion |
| Held | Book, Magical Shield, Ladder, Raft, Power Bracelet, Meat, Letter |
| Dungeon | Heart Container, Map, Compass, Triforce piece |

The dungeon pickups have no held state, so a click does nothing on them.
The game's own HUD already shows your hearts.

## Map the overworld

The **Overworld** panel is the 16-by-8 screen map with a toolbar above it.
The toolbar works two ways:

- **Select a screen, then edit it.**
  With nothing armed, click a screen.
  The toolbar now shows and edits that screen, and its label names it,
  for example `H2`.
- **Arm a mark, then stamp screens.**
  Click a mark in the toolbar, then click as many screens as you like.
  Each stamped screen is also selected, so you can refine it right away.
  Click the mark again to stop.

Right-click a screen to clear its mark.
With a screen focused, the Left and Right arrows step through the marks.
Press **Esc** to let go of the selected screen.

### Choose a mark

The toolbar marks are icons; hover one to see its name.

| Mark | Use it for | Details you can add |
| --- | --- | --- |
| Clear (—) | Removing marks | None |
| Dungeon | A dungeon entrance | Level, and what blocks the entrance |
| Shop | A shop | What it sells, and each price |
| Item | A screen that holds an item | Which named spot it is, which item, and Collected |
| Gambling | A gambling cave | None |
| Hint room | A hint cave | None |
| Door repair | A cave that charges you for the door | None |
| Rupee secret | A cave that gives rupees | Size |
| Warp | One of the four warp staircases | Which warp, 1 to 4 |
| Checked, nothing | A screen you checked that has nothing to come back for | None |

A screen with no mark has not been checked yet,
so leave screens unmarked until you have been there.

### Fill in a dungeon entrance

Mark the screen as a Dungeon, then pick its level number on the screen card.
An armed Dungeon mark stamps the screen straight away and selects it,
so the Level row is ready for the number.
The same goes for a Warp and its number, and a Rupee secret and its size.
Setting a level or warp number that another screen already has
clears that screen, because each number belongs to one place.

Under **Blocked by**, toggle what kept you out:
Locked door, Bomb wall, Ladder gap, Needs the Bow, or Needs the Recorder.

### Record a shop

Select a Shop screen.
Under **Sells**, toggle each item on offer:
Bombs, Keys, Arrows, Potion, Blue Ring, Meat, Heart Container, Magical Shield,
or Blue Candle.
Each toggled item enables its price box.
Type the price there; clear the box to remove it.

### Record a rupee secret

Select a Rupee secret screen, or arm the mark, and pick a size:

| Size | Rupees when shop items are shuffled |
| --- | --- |
| S, small | 1–20 |
| M, medium | 25–40 |
| L, large | 50–150 |

The size is optional.

### Record an overworld item

Drag an item from the palette onto the screen,
or arm it and click the screen,
or select an Item screen and use the toolbar:

- **Item spot** names which of the three shuffled spots the screen is:
  White Sword Cave, Armos, or Coast.
  An unnamed spot keeps the item on the map but fills no location slot.
  Each spot is one place, so naming it on a screen clears any other screen that had it.
- **Item** sets which item is there.
- **Collected** marks the item picked up and marks it held in the palette.
  Turning it back off leaves the item held.

The Coast spot needs the Ladder.
The map shows it as unreachable until you hold the Ladder, and reachable after.

### Mark the start screen and the warps

The pennant button at the end of the mark row places the start screen.
A map has one start screen, so placing it again moves it.

The Warp mark carries a number from 1 to 4.
The panel title counts them, for example "Warps 2/4".
Hover over or focus a numbered warp on the map to see where its staircases lead.
A dashed line runs to each warp it reaches,
with a plate reading L, M, or R for the left, middle, or right staircase,
and the rest of the map dims.
The warp's tooltip lists all three,
including any that lead to a warp you have not marked yet.

### Show hint regions

Click **Regions** in the panel title
to label every screen with its two-letter hint region code,
such as `DM` or `LK`.
Click it again to hide the codes.

### Clear the map

**Clear** in the panel title removes every overworld mark after a confirmation.
Items in your inventory and the Triforce are not affected.

## Map a dungeon

The **Levels** panel is the room map for one level at a time.
Pick the level with the numbers 1 to 9 in the panel title.
Each number also shows how far along that level is:
thin and dim until its entrance is marked on the overworld,
bold once it is,
and bold gold once the level is complete.
Levels 1 to 8 are complete when their Triforce piece is held
and every item spot in the level has an item recorded;
Level 9 is complete once its rooms record both Ganon and Zelda.
Hover a number to read its state.
The title also counts the rooms you have recorded on that level.

Click a room to select it and mark it known,
and click it again to mark it cleared.
Hold the button down and drag across the map to mark every room you pass known;
a drag never marks a room cleared.
A cleared room is drawn as an inked box, a known room as a fainter dashed box,
and an unmarked room is bare paper.
A room saved as visited by an earlier version loads as cleared.

Right-click a room to open its palette,
unless the Levels heading's right-click button reads **Right-click: clear**.
That button names what a right click does now; click it to switch.
In clear mode a right click forgets everything recorded about the room at once.
The choice is remembered in this browser.
The palette sets the room's **Stairs** and **Item**;
either one also marks the room cleared.
Click the selected item again to take it out of the room.
**Clear room** in the palette forgets everything recorded about the room.

The room card beside or under the map holds everything about the selected room.
It opens with the room drawn: its layout across the floor,
its boss faint behind that, and its four walls with their doors.
The rows under the drawing set the rest.

A room on the map shows small marks in its bottom-left corner:
a skull for a room with a boss,
and a block for a push block, dashed until you have checked it.
Hover a room to read everything recorded about it.

### Use the room toggles

The top row of the card has three controls:

| Control | What it does |
| --- | --- |
| Unmarked, Known, Cleared | Sets the room's mark |
| Entrance | Makes this the room you enter the level by; a level has one, shown by the pennant |
| Wipe | Forgets everything recorded about the room |

### Record the room's layout

Every dungeon room is built from one of the game's 42 layouts:
the blocks, statues, water, and sand that stand on its floor.
The **Layout** row shows the selected room's layout as a picture and a name.

Click it to open the list.
Layouts are grouped as Open, Blocks, Water, and Floor,
and each one shows its picture beside its name.
Type in the box at the top to narrow the list,
and press Enter to take the first match.
Arrow keys move through the list and Escape closes it.
Choose **Not recorded** to clear the layout.

Picking a layout marks the room cleared.
The room's cell on the map draws the layout faintly under its marks.
In the pictures a block is a solid square, a statue a ring,
water a filled square with a line through it, sand a dot,
and built-in stairs two short bars.

A room marked as a chute before layouts existed
loads as the Vertical chute or Horizontal chute layout.

### Record the room's item

Drag an item from the palette onto the room or onto the room card,
or arm it and click the room.
The **Item** row then shows it, with two buttons:

- **Collected** marks it picked up, which also marks it held in the palette.
  Turning it back off leaves the item held.
- **Clear** removes the item from the room.

The **From** row says which location slot the item fills:

- **Auto** reads it from the room: a room with item stairs holds a stair item,
  any other room a floor item.
- **Floor** fills one of the level's floor spots, which include the heart spot.
- **Stair** fills one of the level's stair slots.

A Heart Container fills the heart spot first.
Any other floor item fills an ordinary floor spot first,
and only takes the heart spot when the ordinary ones are full.
An item shows as an extra slot only when every floor spot in the level is full.
The Map, Compass, and Triforce piece fill no slot,
so the From row hides for them.

### Record the boss

Pick the boss from the **Boss** row.
Ganon and Princess Zelda appear for Level 9 only.
Click the selected boss again, or **none**, to clear it.
The boss shows behind the room drawing on the card,
and as a skull on the room's map cell.

### Record the stairs

The **Stairs** row has three choices:

- **None** for no staircase.
- **To item** for stairs down to an item basement.
  The room shows the staircase icon.
- **Transport** for one end of a transport staircase.

A transport staircase gets the lowest free pair number,
and the room shows that number.
A level has no limit on pairs.
The row shows numbers 1 to 4 to start,
and always one more than the highest number in use on the level.
The two rooms with the same number are the two ends of one staircase.
Click a different number to change the pair,
or click the selected number again to unpair the room and keep the staircase.
A third room given a number already used by two rooms
replaces the room that has held it longest.

### Record the doors

The map has a gap between each pair of rooms and along its edge;
each gap is one doorway, shared by the rooms on either side.
Click a gap to step it to the next state,
or right-click it to pick a state from a menu.

| Key | State | Meaning | Mark |
| --- | --- | --- | --- |
| 1 | Open | A doorway you can walk or bomb through | A plain green bar |
| 2 | Wall | A solid wall | A white bar with a dark edge |
| 3 | Shutter | A door that closes until the room is cleared | A blue barred bar with a white border |
| 4 | Locked | A door that needs a key | A gold bar with a keyhole dot |
| 5 | Clear | Unknown, the starting state | Nothing |

A click steps Open, Wall, Shutter, Locked, then back to unknown.
The number keys pick a state while the menu is open.
The four walls of the room drawing on the card set the same doorways:
click a wall for the menu, or right-click it to reset it to unknown.

A save from an earlier version loads a bomb door as Open
and a bombed wall as Wall.

### Mark a push block

A block in a dungeon room sometimes pushes, but never in a fixed room.
The **Push** row records what you know:

- **None** for nothing suspected.
- **Maybe** for a room worth trying.
  Its map cell shows a dashed block.
- **Checked** once you have tried it.
  Its map cell shows a solid block with a check.

### Mark a room cleared

Some rooms drop an item only once every enemy in them is killed.
**Cleared** in the **Drops** row marks the room done.

### Mark water that needs the Ladder

**Needs Ladder** in the **Water** row marks water in the room
that you cannot cross without the Ladder.
The room shows the Ladder in its top-right corner.
Once you hold the Ladder the icon dims and gets a check mark,
so the room reads as passable.

### Clear a level

**Clear** in the panel title wipes the selected level's room map
after a confirmation.
The other levels are not affected.

## Read item locations and the Triforce

The **Locations** panel sits in the Items card.
It has one column per level plus `OW` for the overworld,
and one chip per item slot in that level.
The title counts collected slots against all slots, for example "3/23".

The panel is read-only for items:
each chip fills in from what you place on the maps.
Until a slot's item is known, the chip shows its kind:

| Code | Slot |
| --- | --- |
| F | A floor slot |
| H | The level's heart spot |
| S | A stair slot |
| WS | White Sword Cave |
| AR | Armos |
| CO | Coast |

A known item shows its sprite.
A collected slot has a solid border; an uncollected one has a dashed border.
Click or right-click a chip
to toggle Collected on the room or screen it came from.
A level with more floor items than spots
grows extra chips at the bottom of its column.

The triangle heading each column for Levels 1 to 8
is that level's Triforce piece.
Click it to mark the piece collected or not collected.
Level 9 holds Ganon and has no piece.

## Log hints

Click **Hints** in the header to open the hint log from the bottom of the window.
The button shows how many hints you have.
The page stays visible and usable while the hints are open;
press Esc, click ×, or click **Hints** again to close them.

The hint log holds one row per hint.
Click **Add hint** to add a row, and **×** to remove one.

Each row has five fields:

1. **Subject** is the dungeon, listed by the phrase you hear,
   such as "Digdogger gazes… (L5)",
   or an item from the shuffle pool.
   Type in its list to narrow it.
1. **Region** is where the hint points, such as "LK · By a Lake".
   Type in its list to narrow it.
   Picking a region also shows it on the map.
1. **Show** highlights the region's screens on the overworld map
   and closes the hint log, so the map is in view.
   It reads "On map" with a filled circle while the region is shown,
   and the map title names the region.
   Click it again to hide the highlight.
1. **Heard at** is the screen where you heard the hint, for example `H2`.
1. **Note** is free text.

## Save, export, and reset

The tracker saves to your browser after every change,
so a closed tab picks up where you left off.
The header has three buttons:

- **Export** downloads the run as a JSON file.
- **Import** loads a JSON file
  and replaces the current run after a confirmation.
- **Reset** clears the current run after a confirmation.

A save lives in one browser on one machine.
Export the run to move it to another browser or keep a backup.

## Use the shortcuts

The tracker has these mouse and keyboard shortcuts:

| Where | Input | Effect |
| --- | --- | --- |
| Palette | Drag onto a room, screen, or room card | Place the item |
| Palette | Right-click | Arm the item, or put it down |
| Palette | Enter or Space | Arm the focused item |
| Palette | Click | Mark the item held at that tier, or drop it a tier |
| Palette | Right or Up arrow | Raise the focused item |
| Palette | Left or Down arrow | Lower the focused item |
| Anywhere | Esc | Put the armed item down |
| Overworld | Right-click a screen | Clear its mark |
| Overworld | Left or Right arrow on a screen | Step through the marks |
| Overworld | Esc | Let go of the selected screen |
| Door menu | Number keys 1 to 5 | Pick a door state (Open … Clear) |
| Levels | Click a room | Mark it known, then cleared |
| Levels | Drag across rooms | Mark them known |
| Levels | Right-click a room | Open its palette, or clear it |
| Levels | Click a gap | Step the doorway to its next state |
| Levels | Right-click a gap | Pick the doorway's state |
| Levels | Right-click a card wall | Reset the wall to unknown |
| Locations | Click or right-click a chip | Toggle Collected |

## Read the tracker without color

No state in the tracker is signaled by color alone.
Held items and collected slots have a solid border, and the rest a dashed one.
Marks, staircases, ladders, room layouts,
and door states are drawn shapes or carry a text code,
and every control names its state in its tooltip.
The full rule is in the [architecture notes](ARCHITECTURE.md#accessibility).
