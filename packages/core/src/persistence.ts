/**
 * Persistence and cross-window sync.
 *
 * Two windows matter in practice: the OBS *custom dock* (where you click) and
 * the OBS *browser source* (what viewers see). They are separate browser
 * contexts sharing an origin, so a BroadcastChannel carries live edits and
 * localStorage carries the value across restarts. The `storage` event is kept
 * as a fallback for contexts where BroadcastChannel is unavailable.
 */

import {
  createInitialState,
  STATE_VERSION,
  type DungeonState,
  type HintEntry,
  type LocationState,
  type ScreenNote,
  type Store,
  type TrackerState,
} from './state.js';
import { ITEMS_BY_ID, maxValue } from './items.js';
import { isStorableLocationId } from './legacy-locations.js';
import { fitNoteToMark, noteIsBare } from './notes.js';
import { byId, clampWhole, truncWhole } from './util.js';

import {
  emptyRoom,
  isDoorState,
  isRoomBoss,
  isRoomFrom,
  isRoomItem,
  isRoomPushBlock,
  isRoomId,
  isRoomLevel,
  isRoomStairKind,
  isRoomTransport,
  roomIsBare,
  ROOM_SIDES,
  ROOM_TRANSPORT_PAIR_SIZE,
  type DoorState,
  type RoomDoors,
  type RoomFrom,
  type RoomNote,
  type RoomStairKind,
} from './rooms.js';
import { isRoomLayout, layoutFromChute } from './layouts.js';

import {
  conformSpot,
  DUNGEON_BLOCKS_BY_ID,
  isScreenId,
  MARKS_BY_KIND,
  SECRET_SIZES_BY_ID,
  OVERWORLD_STAIRWAY_COUNT,
  SHOP_STOCK_BY_ID,
  type MarkKind,
  type SecretSize,
} from './overworld.js';
import {
  DUNGEON_QUESTS,
  ITEM_SHUFFLES,
  OVERWORLD_LOCATIONS,
  OVERWORLD_QUESTS,
  POOL_BY_ID,
  SCREEN_ITEMS_BY_ID,
  type SeedSettings,
} from './seed.js';

export const STORAGE_KEY = 'z1r-tracker:state';
export const CHANNEL_NAME = 'z1r-tracker';

/**
 * Keeps only the keys `template` defines, so a save can gain fields the model
 * has added and lose ones it has dropped.
 */
function conform<T extends object>(template: T, saved: unknown): T {
  if (!isRecord(saved)) return { ...template };
  const source = saved as Record<string, unknown>;
  const result = { ...template } as Record<string, unknown>;
  for (const key of Object.keys(template)) {
    if (key in source && typeof source[key] === typeof result[key]) result[key] = source[key];
  }
  return result as T;
}

/** Anything `Object.entries` can walk: what every conformer below checks first. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object';
}

/** A definition table, looked up by id. */
type IdTable = ReadonlyMap<string, unknown>;

/**
 * `value` if it is an id `table` defines, else `fallback`.
 *
 * Ids are looked up in a table to render, so an unknown one draws nothing and
 * would sit in the save forever as an invisible entry.
 */
function knownId<T extends string = string>(value: unknown, table: IdTable, fallback = '' as T): T {
  return typeof value === 'string' && table.has(value) ? (value as T) : fallback;
}

/** The distinct ids of `value` that `table` defines, sorted; [] when it is not a list. */
function knownIdList(value: unknown, table: IdTable): string[] {
  return Array.isArray(value)
    ? [...new Set(value.filter((id): id is string => typeof id === 'string'))]
        .filter((id) => table.has(id))
        .sort()
    : [];
}

/** Named overworld spots by id, so a saved spot is checked like every other id. */
const OVERWORLD_SPOTS_BY_ID: IdTable = byId(OVERWORLD_LOCATIONS);

/**
 * Items the model still has, each a whole number the item can actually hold.
 *
 * A type check alone let `arrow: 99`, `bow: -3` and `candle: 1.5` through.
 * Logic reads `>=` against stage counts, so an out-of-range value satisfied
 * rules it should not, and `cycleItem` stepped from it into fractions. Clamped
 * rather than reset, so a save from a build with more stages keeps the top one.
 */
function pruneItems(
  base: Record<string, number>,
  saved: Record<string, number> | undefined,
): Record<string, number> {
  const items = conform(base, saved);
  for (const [id, value] of Object.entries(items)) {
    const def = ITEMS_BY_ID.get(id);
    if (!def) continue;
    items[id] = truncWhole(value, maxValue(def));
  }
  return items;
}

function pruneDungeons(
  base: Record<string, DungeonState>,
  saved: Record<string, DungeonState> | undefined,
): Record<string, DungeonState> {
  const result: Record<string, DungeonState> = {};
  for (const [level, empty] of Object.entries(base)) {
    result[level] = conform(empty, saved?.[level]);
  }
  return result;
}

// Read off the option lists the seed form offers, so a value added to
// one of them is kept on load rather than reset to the default.
const QUESTS: ReadonlySet<string> = new Set(DUNGEON_QUESTS.map((q) => q.value));
const OVERWORLD_QUEST_VALUES: ReadonlySet<string> = new Set(OVERWORLD_QUESTS.map((q) => q.value));
const SHUFFLES: ReadonlySet<string> = new Set(ITEM_SHUFFLES.map((s) => s.value));

/** Highest id in use, so a new hint can never reuse one. */
function hintSeqFrom(saved: unknown, hints: HintEntry[]): number {
  const base = truncWhole(saved);
  const used = hints.map((h) => Number(String(h.id).replace(/^h/, '')) || 0);
  return Math.max(base, ...used, 0);
}

/**
 * Drop marks whose kind no longer exists.
 *
 * The palette used to carry ten kinds; it carries three. A save written before
 * that still holds `bombable`, `warp` and the rest, and merging it in unchanged
 * left screens tagged with a kind no renderer has a definition for — they came
 * back as blank cells that still refused to look unmarked, and exporting wrote
 * them straight back out again.
 */
function conformMarks(saved: unknown): Record<string, MarkKind> {
  if (!isRecord(saved)) return {};
  const out: Record<string, MarkKind> = {};
  for (const [screen, kind] of Object.entries(saved as Record<string, unknown>)) {
    if (typeof kind !== 'string' || kind === 'none') continue;
    if (!MARKS_BY_KIND.has(kind as MarkKind)) continue;
    out[screen] = kind as MarkKind;
  }
  return out;
}

/**
 * Prices, keyed by stock id and clamped the way the reducer clamps them.
 *
 * Everything here is drawn as a numeral on a 50px map cell, so a NaN, an
 * Infinity or a negative would either print as nonsense or push the line off
 * the tile. Anything that is not a whole positive number is dropped rather
 * than repaired, and so is a price for an item this shop does not stock — an
 * orphan renders nowhere and would sit in the save forever.
 */
function conformShopPrices(saved: unknown, shop: readonly string[]): Record<string, number> {
  if (!isRecord(saved)) return {};
  const out: Record<string, number> = {};
  for (const [stock, value] of Object.entries(saved as Record<string, unknown>)) {
    if (!shop.includes(stock)) continue;
    // Truncated, not rejected, through the same helper as `setShopPrice`, so
    // the two cannot drift. Not a finite number, or 0 and below, is the empty
    // value: no key.
    const whole = truncWhole(Number(value));
    if (whole === 0) continue;
    out[stock] = whole;
  }
  return out;
}

/**
 * Structural check on per-screen detail, which is entirely new in v6.
 *
 * Everything here is drawn straight onto the map, so a bad shape is a render
 * error rather than a wrong number: `shop` is indexed and mapped over, and a
 * string where an array belongs would iterate character by character.
 */
function conformScreenNotes(saved: unknown, mirrored: boolean): Record<string, ScreenNote> {
  if (!isRecord(saved)) return {};
  const out: Record<string, ScreenNote> = {};
  for (const [screen, value] of Object.entries(saved)) {
    const conformed = conformScreenNote(screen, value, mirrored);
    if (conformed) out[screen] = conformed;
  }
  return out;
}

/** One screen's note, checked field by field. Null when nothing worth keeping is left. */
function conformScreenNote(screen: string, value: unknown, mirrored: boolean): ScreenNote | null {
  if (!isRecord(value)) return null;
  const note = value as Partial<ScreenNote>;

  const dungeon = clampWhole(Number(note.dungeon), 9);
  // Same treatment as the level: coerced, then clamped to the numbers that
  // exist. 0 is "unnumbered", which a stairway written by an older save is.
  const stairway = clampWhole(Number(note.stairway), OVERWORLD_STAIRWAY_COUNT);
  // Ids are looked up in a table to render, so an unknown one draws nothing
  // and would sit in the save forever as an invisible entry.
  const shop = knownIdList(note.shop, SHOP_STOCK_BY_ID);
  // Absent in every save written before v10, which is simply no prices.
  const shopPrices = conformShopPrices(note.shopPrices, shop);
  const blocks = knownIdList(note.blocks, DUNGEON_BLOCKS_BY_ID);
  const item = knownId(note.item, SCREEN_ITEMS_BY_ID);
  // Checked against the real list: an unknown spot id renders as nothing and
  // would sit in the save forever as an invisible entry.
  // The coast is a fixed screen, so a coast tag on any other screen — from
  // when it was a tag — is dropped, and the coast screen's item fills it.
  const spot = conformSpot(screen, knownId(note.spot, OVERWORLD_SPOTS_BY_ID), item, mirrored);
  // New in v12, so absent from every earlier save, which reads as not
  // collected. Strictly true, and never without an item: a flag with nothing
  // to be about would attach itself to whatever item is placed next.
  const collected = note.collected === true && item !== '';
  // New in v13; absent reads as unknown.
  const secret = knownId<SecretSize>(note.secret, SECRET_SIZES_BY_ID, '');

  const conformed = { dungeon, stairway, shop, shopPrices, blocks, spot, item, collected, secret };
  return noteIsBare(conformed) ? null : conformed;
}

/**
 * Door ids this model has retired, old id to current one.
 *
 * `bomb` marked a bombable wall, a way through, so it is open. `bombed`
 * marked a wall that was bombed and stayed shut, so it is a wall. Carried
 * across rather than dropped, because an edge somebody deliberately marked is
 * worth keeping on the sheet.
 */
const DOOR_STATE_RENAMES: ReadonlyMap<string, DoorState> = new Map([
  ['bomb', 'open'],
  ['bombed', 'wall'],
]);

/**
 * Each side checked against the table; anything else reads as `unknown`.
 *
 * Renamed ids are translated first, so they never reach the unknown-value path.
 */
function conformDoors(saved: unknown): RoomDoors {
  const doors = emptyRoom().doors;
  if (!isRecord(saved)) return doors;
  const source = saved as Record<string, unknown>;
  for (const side of ROOM_SIDES) {
    const value = source[side];
    if (typeof value !== 'string') continue;
    const renamed = DOOR_STATE_RENAMES.get(value);
    if (renamed) {
      doors[side] = renamed;
      continue;
    }
    if (!isDoorState(value)) continue;
    doors[side] = value;
  }
  return doors;
}

/**
 * Keep at most two rooms per transport number.
 *
 * A number names one staircase, so a save holding three is corrupt however it
 * got that way. The oldest claims go, which is the same comparison the reducer
 * evicts by — a repaired save then behaves exactly like one that was never
 * broken. The staircase itself stays recorded on the rooms that lose the
 * number; only the pairing was impossible.
 */
function conformPairs(rooms: Record<string, RoomNote>): Record<string, RoomNote> {
  const byNumber = new Map<number, [string, RoomNote][]>();
  for (const entry of Object.entries(rooms)) {
    if (entry[1].transport === 0) continue;
    const held = byNumber.get(entry[1].transport) ?? [];
    held.push(entry);
    byNumber.set(entry[1].transport, held);
  }

  const out = { ...rooms };
  for (const held of byNumber.values()) {
    if (held.length <= ROOM_TRANSPORT_PAIR_SIZE) continue;
    held.sort(([aId, a], [bId, b]) => a.transportSeq - b.transportSeq || aId.localeCompare(bId));
    for (const [room, note] of held.slice(0, held.length - ROOM_TRANSPORT_PAIR_SIZE)) {
      out[room] = { ...note, transport: 0, transportSeq: 0 };
    }
  }
  return out;
}

/**
 * Per-level room maps, new in v11; `collected` and `from` joined in v12.
 *
 * Absent in every earlier save, which is simply no rooms recorded. Everything
 * below is checked against the tables rather than merged, for the same reason
 * marks are: a door state, a staircase kind, a boss or an item id that has no
 * definition renders as nothing, and merging it in would keep it in the save
 * and in every export forever. Both key levels are validated too — a room id
 * off the 8x8 grid has no cell to draw in, and a level outside 1-9 has no grid
 * at all.
 */
function conformRooms(saved: unknown): Record<string, Record<string, RoomNote>> {
  if (!isRecord(saved)) return {};
  const out: Record<string, Record<string, RoomNote>> = {};
  for (const [level, value] of Object.entries(saved)) {
    const number = Number(level);
    if (!isRoomLevel(number)) continue;
    const kept = conformLevelRooms(value, number);
    // Keyed the way the reducer reads it: "03" is Level 3, stored as "3".
    if (kept) out[String(number)] = kept;
  }
  return out;
}

/** One level's rooms, each checked. Null when none is left worth keeping. */
function conformLevelRooms(value: unknown, level: number): Record<string, RoomNote> | null {
  if (!isRecord(value)) return null;
  const kept: Record<string, RoomNote> = {};
  for (const [room, raw] of Object.entries(value)) {
    if (!isRoomId(room)) continue;
    const conformed = conformRoom(raw, level);
    if (conformed) kept[room] = conformed;
  }
  return Object.keys(kept).length === 0 ? null : conformPairs(kept);
}

/**
 * A room's pair number and its eviction stamp.
 *
 * Only transport stairs carry a pair number, same rule the reducer holds.
 * Coerced then checked whole: a 2.5, a -1 and a NaN all read as unpaired
 * rather than being rounded into a pair nobody placed.
 */
function conformTransport(
  note: Partial<RoomNote>,
  stairs: RoomStairKind,
): Pick<RoomNote, 'transport' | 'transportSeq'> {
  const pair = Number(note.transport);
  const transport = stairs === 'transport' && isRoomTransport(pair) ? pair : 0;
  // The eviction stamp is meaningless without a number. A missing one
  // leaves 0, which simply makes that room the first candidate to evict.
  const seq = Number(note.transportSeq);
  const transportSeq = transport !== 0 && Number.isInteger(seq) && seq > 0 ? seq : 0;
  return { transport, transportSeq };
}

/** How a room's item was found. */
function conformFrom(from: unknown): RoomFrom {
  // `heart` was a third value until it folded into `floor`: the heart spot
  // is one of a level's floor spots.
  return isRoomFrom(from) ? from : from === 'heart' ? 'floor' : 'auto';
}

/**
 * A room's mark: known, cleared, or neither. Strictly true, so a truthy string
 * or 1 does not read as set. A room an older save marked visited is the same
 * fact as cleared: walked and fought through. Known never sits alongside it:
 * a save holding both keeps the stronger fact, that the room was cleared.
 */
function conformMark(note: { known?: unknown; cleared?: unknown; visited?: unknown }) {
  const cleared = note.cleared === true || note.visited === true;
  return { known: note.known === true && !cleared, cleared };
}

/** One room, checked field by field. Null when nothing worth keeping is left. */
function conformRoom(raw: unknown, level: number): RoomNote | null {
  if (!isRecord(raw)) return null;
  const note = raw as Partial<RoomNote> & { visited?: unknown };

  const { known, cleared } = conformMark(note);
  // Checked by the same per-field validators the reducer refuses with; here
  // a failure falls back to the empty value instead.
  const item = isRoomItem(note.item) ? note.item : '';
  // Ganon and Zelda on any level but 9 are dropped rather than moved: the
  // room they were recorded in cannot exist, so neither can the boss.
  const boss = isRoomBoss(note.boss, level) ? note.boss : '';
  const stairs: RoomStairKind = isRoomStairKind(note.stairs) ? note.stairs : 'none';
  const { transport, transportSeq } = conformTransport(note, stairs);
  const doors = conformDoors(note.doors);
  // Both new in v12. An earlier room loads as uncollected and `auto`, which
  // is what a room recorded before either existed meant. Collected follows
  // the reducer's rule that an empty room cannot be.
  const collected = note.collected === true && item !== '';
  const from = conformFrom(note.from);

  const conformed: RoomNote = {
    known,
    item,
    boss,
    stairs,
    transport,
    transportSeq,
    doors,
    collected,
    from,
    // Absent in every save before it existed, which is no water recorded.
    ladder: note.ladder === true,
    // Absent before it existed, which is no layout recorded. A save from
    // when chutes were marked by direction keeps them as the two chute
    // layouts; an id no longer known reads as unrecorded.
    layout: isRoomLayout(note.layout) ? note.layout : layoutFromChute((raw as { chute?: unknown }).chute),
    // Absent before it existed: nothing tried.
    pushBlock: isRoomPushBlock(note.pushBlock) ? note.pushBlock : '',
    cleared,
  };
  // Absence is the empty state, so a room that conformed down to nothing
  // must not be written back out as sixty-four unknown doors.
  return roomIsBare(conformed) ? null : conformed;
}

function conformLevelStarts(saved: unknown): Record<string, string> {
  if (!isRecord(saved)) return {};
  const out: Record<string, string> = {};
  for (const [level, room] of Object.entries(saved as Record<string, unknown>)) {
    if (!isRoomLevel(Number(level)) || typeof room !== 'string' || !isRoomId(room)) continue;
    out[String(Number(level))] = room;
  }
  return out;
}

/** Drops anything that isn't a well-formed hint object. */
function conformHints(saved: unknown): HintEntry[] {
  if (!Array.isArray(saved)) return [];
  const blank: HintEntry = { id: '', subject: '', region: '', screen: '', note: '' };
  return saved
    .filter((h): h is object => !!h && typeof h === 'object')
    .map((h) => conform(blank, h))
    .filter((h) => typeof h.id === 'string' && h.id !== '');
}

/** Enum-valued settings have to be checked, not merged — see `questForLevel`. */
function conformSeed(base: SeedSettings, saved: unknown): SeedSettings {
  const seed = conform(base, saved);
  if (!QUESTS.has(seed.dungeonQuest)) seed.dungeonQuest = base.dungeonQuest;
  // Absent before it existed, when the map was always the 1st Quest's.
  if (!OVERWORLD_QUEST_VALUES.has(seed.overworldQuest)) seed.overworldQuest = base.overworldQuest;
  if (!SHUFFLES.has(seed.itemShuffle)) seed.itemShuffle = base.itemShuffle;
  if (seed.questLow !== '1st' && seed.questLow !== '2nd') seed.questLow = base.questLow;
  if (seed.questHigh !== '1st' && seed.questHigh !== '2nd') seed.questHigh = base.questHigh;
  return seed;
}

/**
 * Stored slot entries from saves written before locations were read off the
 * maps. Only a fallback for slots the maps leave empty, but still checked:
 * spreading the raw value in let a string or an array arrive as index keys.
 * An entry saying nothing — no known item, not collected — is dropped, and so
 * is one for an id no seed produces, which would render nowhere and sit in
 * every save and export forever.
 */
function conformLocations(saved: unknown): Record<string, LocationState> {
  if (!isRecord(saved) || Array.isArray(saved)) return {};
  const out: Record<string, LocationState> = {};
  for (const [id, value] of Object.entries(saved)) {
    if (!isStorableLocationId(id)) continue;
    const entry = conformLocation(value);
    if (entry) out[id] = entry;
  }
  return out;
}

/** One stored slot entry. Null when it is malformed or says nothing. */
function conformLocation(value: unknown): LocationState | null {
  if (!isRecord(value)) return null;
  const { item, collected } = value as { item?: unknown; collected?: unknown };
  const entry: LocationState = {
    item: knownId(item, POOL_BY_ID),
    collected: collected === true,
  };
  return entry.item === '' && !entry.collected ? null : entry;
}

/**
 * Clear numbers and blockers left on screens no longer marked to carry them.
 *
 * Saves written before `writeMark` cleared them can still hold one, and the
 * placement actions treat any note carrying the number as the marker to move,
 * which would delete that screen. A note left with nothing in it is dropped.
 */
function fitNotesToMarks(
  notes: Record<string, ScreenNote>,
  marks: Record<string, MarkKind>,
): Record<string, ScreenNote> {
  const out: Record<string, ScreenNote> = {};
  for (const [screen, note] of Object.entries(notes)) {
    const kept = fitNoteToMark(note, marks[screen]);
    if (noteIsBare(kept)) continue;
    out[screen] = kept;
  }
  return out;
}

/** A saved epoch-milliseconds time, or `fallback` when it is not one. */
function timestamp(saved: unknown, fallback: number): number {
  return typeof saved === 'number' && Number.isFinite(saved) && saved >= 0 ? Math.trunc(saved) : fallback;
}

/**
 * A versioned object no newer than this build, carrying the two maps every
 * save has. `migrate` conforms everything else; this only decides whether
 * there is a save to conform at all.
 */
function isSaveShaped(raw: unknown): raw is Partial<TrackerState> {
  if (!isRecord(raw)) return false;
  const candidate = raw as Partial<TrackerState>;
  if (typeof candidate.version !== 'number' || candidate.version > STATE_VERSION) return false;
  // Require evidence this is actually a tracker save, not merely versioned JSON.
  return isRecord(candidate.items) && isRecord(candidate.dungeons);
}

/**
 * Accepts anything shaped like a tracker state; repairs older versions.
 *
 * Validation is structural, not just a version check. `{"version":1}` used to
 * be accepted as a save — so importing any JSON file with a numeric `version`
 * silently wiped the run and reported "Save loaded." Everything below is
 * conformed to the current model rather than spread in, which also stops
 * unknown top-level keys living forever in exports and broadcasts.
 */
export function migrate(raw: unknown): TrackerState | null {
  if (!isSaveShaped(raw)) return null;
  const candidate = raw;

  const base = createInitialState();
  const seed = conformSeed(base.seed, candidate.seed);
  const marks = conformMarks(candidate.marks);
  const hints = conformHints(candidate.hints);
  return {
    ...base,
    version: STATE_VERSION,
    // When the run started and was last edited are the save's, not this load's:
    // every load and every broadcast passes through here. Absent or not a
    // finite number, they fall back to now.
    startedAt: timestamp(candidate.startedAt, base.startedAt),
    updatedAt: timestamp(candidate.updatedAt, base.updatedAt),
    // Saves written before `rev` existed have none; start them at 0.
    //
    // Finite and integral, not merely "a number". JSON has no Infinity literal
    // but 1e400 overflows to one, and applyRemote gates on `rev <= current` —
    // so once both windows reach Infinity every later edit is silently dropped
    // by the OBS browser source, with no visible cause.
    rev: truncWhole(candidate.rev),
    // Prune, don't just merge. A plain spread would carry keys for items and
    // dungeon flags that have since been removed from the model — they'd
    // survive every future load and get written back into exported saves.
    items: pruneItems(base.items, candidate.items),
    dungeons: pruneDungeons(base.dungeons, candidate.dungeons),
    marks,
    // After the seed, which says whether the coast is F16 or F1, and after
    // the marks, which say which numbers a note may still carry.
    screenNotes: fitNotesToMarks(conformScreenNotes(candidate.screenNotes, seed.mirroredOverworld), marks),
    // Absent in every save written before v11, which loads as no rooms.
    rooms: conformRooms(candidate.rooms),
    // v1 saves predate seed tracking; merging over the defaults fills in any
    // setting added since without discarding what the save does carry.
    seed,
    locations: conformLocations(candidate.locations),
    // A null in this array threw on every render; the panel indexes into it.
    hints,
    // Restart ids above anything the save already used, or a new hint would
    // collide with an existing one and edits would hit the wrong row.
    //
    // Derived from the *conformed* hints and a coerced counter. A string
    // hintSeq used to make this NaN, giving every new hint the id "hNaN" —
    // after which editing one note edited all of them and removing one row
    // removed the lot.
    hintSeq: hintSeqFrom(candidate.hintSeq, hints),
    focusRegion: typeof candidate.focusRegion === 'string' ? candidate.focusRegion : '',
    // Both new in v13. A screen or room that does not exist would draw nowhere
    // and outlive every Clear, so it is dropped.
    startScreen:
      typeof candidate.startScreen === 'string' && isScreenId(candidate.startScreen)
        ? candidate.startScreen
        : '',
    levelStarts: conformLevelStarts(candidate.levelStarts),
  };
}

/**
 * `localStorage` throws on *access* when site data is blocked or the document
 * is a sandboxed iframe. Reading it in a default parameter put that throw
 * outside every try/catch below, so a blocked-cookies browser crashed in the
 * first statement of each app's `main()`.
 */
export function safeStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function load(storage: Storage | null = safeStorage()): TrackerState | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return migrate(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function save(state: TrackerState, storage: Storage | null = safeStorage()): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private-mode or quota failures must never take the tracker down.
  }
}

export interface SyncOptions {
  /** Set false in a read-only display (browser source) to never write back. */
  readonly write?: boolean;
  readonly storage?: Storage | null;
}

/**
 * Wires a store to localStorage plus a BroadcastChannel. Returns a teardown
 * function. Safe to call in any browser context; no-ops outside one.
 */
export function attachPersistence(store: Store, options: SyncOptions = {}): () => void {
  const { write = true, storage = safeStorage() } = options;
  if (!storage) return () => {};

  // A remote update must not be re-broadcast, or two windows ping-pong forever.
  let applyingRemote = false;

  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(CHANNEL_NAME) : null;

  const applyRemote = (state: TrackerState | null) => {
    if (!state) return;
    // Ordered by `rev`, never by `updatedAt` — see the note on TrackerState.rev.
    if (state.rev <= store.getState().rev) return;
    applyingRemote = true;
    try {
      store.dispatch({ type: 'replace', state });
    } finally {
      applyingRemote = false;
    }
  };

  const unsubscribe = store.subscribe((state) => {
    if (applyingRemote) return;
    if (write) save(state, storage);
    channel?.postMessage(state);
  });

  if (channel) {
    channel.onmessage = (event) => applyRemote(migrate(event.data));
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try {
      applyRemote(migrate(JSON.parse(event.newValue)));
    } catch {
      // Ignore a partially written value; the next write will be complete.
    }
  };
  globalThis.addEventListener?.('storage', onStorage);

  return () => {
    unsubscribe();
    channel?.close();
    globalThis.removeEventListener?.('storage', onStorage);
  };
}

/** Pretty-printed JSON for the Export button. */
export function exportState(state: TrackerState): string {
  return JSON.stringify(state, null, 2);
}

/** Throws with a readable message so the UI can surface it verbatim. */
export function importState(json: string): TrackerState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  const state = migrate(parsed);
  if (!state) throw new Error('That file is not a Z1R_Tracker save.');
  return state;
}
