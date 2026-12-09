// The composition → timeline projection: pure, no DOM, no Svelte.
//
// Exported alongside StoryPlayer rather than hidden inside it because a host needs the
// same arithmetic for playback (which element is under the playhead?) as the component
// needs for layout (where does that element sit?). Two implementations of the placement
// maths is how the highlight and the bar under it drift apart.
//
// Input is Khaos Engine's composition item's `segments`, verbatim —
// `GET /v0/stories/{id}/compositions/{id}` (Engine 0.11.2, src/data/engine-v0/capture.json):
//
//   segments: [
//     { kind: 'scene', sceneId, index, heading, durationMs, events },
//     { kind: 'section', sectionId, level, title, events } ]
//   events: [ { id, kind, startMs, durationMs, timing, characterId? } ]
//
// Capture places every event back to back from 0 across the whole composition, so an
// event's `startMs` is COMPOSITION-ABSOLUTE and no segment carries a `startMs`. A section
// carries no `durationMs`. The item carries no words: `characters` (the item's id → name map)
// and `sceneEvents` (the Scene items' events, `{ id, text, parenthetical? }`) are looked up by
// id, which is all the kit does with them (frame decision 5, ruling (f)).
//
// **This is a DECODER WITH A REPORT, not a reader.** A scene segment must carry `durationMs`
// (RFC 0069 §3.1.1: presence, never plausibility). `'durationMs' in segment` is the
// assertion, and a scene that fails it lands in `unreadable` rather than being sized zero.
//
// **Everything Engine sends is read here, field by field, and nothing is spread.** The view
// rows keep the names every reader of them already uses (`elementId`, `elementType`,
// `characterName`, `text`, `label`), so Engine's `id`, `kind`, `heading` and `title` are
// mapped once, in this file, and a view read never meets Engine's names.

/** A section is structure over the ruler; a scene is a timed row on the track. */
const isSection = (segment) => segment?.kind === 'section'

/** Engine's string, or null when it is absent or `""`: absent means hidden. */
const present = (value) => (typeof value === 'string' && value !== '' ? value : null)

/**
 * Milliseconds → seconds, preserving `null`.
 *
 * `null` means *not measured* and stays `null` all the way to the render. It is NOT coerced
 * to `0`: zero is a different fact — a real measurement below the model's resolution — and
 * collapsing the two is the defect #124 exists to remove.
 *
 * **KNOWN GAP — #127.** The assertion is on presence, not type, so a non-numeric `durationMs`
 * reaches this line and divides. Left as-is deliberately; see #127.
 */
const toSeconds = (ms) => (ms === null ? null : ms / 1000)

/**
 * A section's level, as a number. Engine sends the section document's raw value, which may
 * be a string (m9): compared as strings, `"10" <= "2"`. A null or non-numeric level is 1.
 */
function levelOf(level) {
  const n = typeof level === 'number' ? level : typeof level === 'string' && level.trim() !== '' ? Number(level) : NaN
  return Number.isFinite(n) ? n : 1
}

/**
 * A scene's label: its heading; else "Scene {index + 1}" from Engine's own index (P9a); else
 * the phrase for a scene the composition places but the story no longer holds (P9b).
 */
function sceneLabel(segment) {
  const heading = present(segment.heading)
  if (heading) return heading
  if (Number.isInteger(segment.index)) return `Scene ${segment.index + 1}`
  return 'A scene no longer in this story'
}

/**
 * Flatten an Engine composition into placed scenes, structural sections, and a report of
 * the rows that could not be read.
 *
 * ```
 * { total, segments, sections, unreadable }
 * ```
 *
 * - **`segments`** — the scene rows, `{ kind, sceneId, label, start, duration, events }`, in
 *   SECONDS. `duration` is the scene's own `durationMs` (`number | null`; `null` preserved).
 * - **`sections`** — the section rows, `{ kind, sectionId, level, label, start, next, span,
 *   events }`. `level` is a number. `label` is the title, or `null` (P17). `next` is the start
 *   of the next section at the same or a shallower level, or `null`; `span` runs to it, else
 *   to `total`.
 * - **beats** (each row's `events`) — `{ elementId, elementType, characterName, text,
 *   parenthetical, timing, start, duration }`. `characterName` is `characters[characterId]`;
 *   `text` and `parenthetical` are the Scene item event's, by id; each is `null` when absent or
 *   `""`. `timing` is `'estimated'` or `null`.
 * - **`unreadable`** — `{ index, key, kind, label, sceneId?, sectionId? }` per scene missing
 *   `durationMs`. The loud channel. Such a row is not drawn.
 * - **`total`** — the extent: the greatest event end, in seconds. Placement, never printed
 *   as a figure (ruling (f)).
 *
 * **Placement (ruling (f)).** An event sits at its own `startMs`. A segment starts at the
 * first event placed at or after it in the composition's order: its own first event if it has
 * one, else the next segment's; with none after it, at the extent. That reads Engine's
 * placement; it sums nothing.
 *
 * @param {readonly any[]} [segments]
 * @param {{ characters?: Record<string, string> | null, sceneEvents?: readonly any[] | null }} [lookups]
 */
export function buildTimeline(segments = [], { characters = null, sceneEvents = null } = {}) {
  const rows = [...(segments ?? [])]

  // The Scene items' words, by event id. A partial list is fine: a beat not found has none.
  const words = new Map()
  for (const event of sceneEvents ?? []) words.set(event.id, event)

  const beatOf = (event) => {
    const found = words.get(event.id)
    const duration = 'durationMs' in event ? toSeconds(event.durationMs) : null
    return {
      elementId: event.id,
      elementType: event.kind,
      characterName: 'characterId' in event ? present(characters?.[event.characterId]) : null,
      text: present(found?.text),
      parenthetical: present(found?.parenthetical),
      timing: event.timing === 'estimated' ? 'estimated' : null,
      start: event.startMs / 1000,
      duration,
    }
  }
  const beats = rows.map((segment) => (segment?.events ?? []).map(beatOf))

  // The extent: the greatest event end, over every row's events.
  const total = beats.flat().reduce((max, b) => Math.max(max, b.start + (b.duration ?? 0)), 0)

  // Each row's start, from the back: its first event, else the next row's start, else the extent.
  const starts = new Array(rows.length)
  let next = total
  for (let i = rows.length - 1; i >= 0; i -= 1) {
    if (beats[i].length > 0) next = beats[i][0].start
    starts[i] = next
  }

  const built = []
  const sections = []
  /** @type {{ index: number, key: string, kind: any, label: string, sceneId: any, sectionId: any }[]} */
  const unreadable = []
  rows.forEach((segment, index) => {
    if (isSection(segment)) {
      sections.push({
        kind: 'section',
        sectionId: segment.sectionId,
        level: levelOf(segment.level),
        label: present(segment.title),
        start: starts[index],
        events: beats[index],
      })
      return
    }
    const label = sceneLabel(segment ?? {})
    if (!(segment && 'durationMs' in segment)) {
      unreadable.push({ index, key: 'durationMs', kind: segment?.kind, label, sceneId: segment?.sceneId, sectionId: segment?.sectionId })
      return
    }
    built.push({
      kind: 'scene',
      sceneId: segment.sceneId,
      label,
      start: starts[index],
      duration: toSeconds(segment.durationMs),
      events: beats[index],
    })
  })

  // A section's band: to the next section at the same level OR SHALLOWER, else to the extent.
  // "Or shallower" supplies the parent: a level-2 sequence ends at the next level-2 sequence
  // or the next level-1 act, whichever comes first.
  for (let i = 0; i < sections.length; i += 1) {
    const here = sections[i]
    const bound = sections.slice(i + 1).find((s) => s.level <= here.level)
    here.next = bound ? bound.start : null
    here.span = (bound ? bound.start : total) - here.start
  }

  return { total, segments: built, sections, unreadable }
}

/**
 * The segment playing at `time`, or null.
 *
 * Half-open [start, start + duration): a boundary belongs to the segment starting there,
 * so a playhead exactly on a cut is inside the new scene rather than the old one.
 *
 * A `null`-duration row is skipped EXPLICITLY. `time < start + null` evaluates to
 * `time < start`, which is already false for every time at or past the start — so the
 * arithmetic gets the right answer for the wrong reason, and a later refactor could lose
 * it without a test noticing.
 */
export function segmentAt(timeline, time) {
  if (!timeline || time < 0) return null
  for (const segment of timeline.segments) {
    if (segment.duration === null) continue
    if (time >= segment.start && time < segment.start + segment.duration) return segment
  }
  return null
}

/**
 * The element playing at `time`, or null.
 *
 * Returns null inside a segment whose elements do not cover `time` — a gap is reported
 * rather than papered over with the nearest neighbour, so a data problem stays visible.
 *
 * **On live data today this returns null for every time**, because no composition event
 * carries a duration and every event is therefore `null`-duration. That is not a
 * regression #124 introduced; it is a fact #124 makes visible, and it was equally true
 * before, when a missing duration was silently read as zero.
 */
export function elementAt(timeline, time) {
  const segment = segmentAt(timeline, time)
  if (!segment) return null
  for (const event of segment.events) {
    if (event.duration === null) continue
    if (time >= event.start && time < event.start + event.duration) return event
  }
  return null
}

/**
 * Seconds → `m:ss`, or `h:mm:ss` once there is an hour to show.
 *
 * Compositions here run to five hours, so a fixed `m:ss` would print "311:46" and a fixed
 * `h:mm:ss` would print "0:09:56" for a short film. Neither reads well; the width follows
 * the material.
 *
 * The `Number.isFinite` clamp is NOT the plausibility guard `seconds()` was. This takes a
 * COMPUTED SCALAR, never a JSON field read by key — presence is a property of a key in an
 * object, and an argument has no key, so there is nothing here for a presence assertion to
 * be about. It is a range clamp.
 */
export function formatTimecode(totalSeconds) {
  const t = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0))
  const s = t % 60
  const m = Math.floor(t / 60) % 60
  const h = Math.floor(t / 3600)
  const pad = (n) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

/**
 * The typed lanes of a composition (#22).
 *
 * khaos.machine.x's timeline has six — `ruler, scenes, action, dialogue,
 * transition, audio` — each with its own height, label and tint. The ruler is
 * drawn by the component rather than derived, so this returns the other five.
 *
 * DERIVED from the segments rather than taken as a prop. The issue suggested a
 * `lanes` prop carrying its own segment lists, but every lane is already
 * recoverable from the timeline's beats: element kinds live on `beat.elementType`,
 * and audio on `audioUrl` / `hasAudio`. Khaos Engine's composition carries no
 * audio, so `buildTimeline` sets neither and the audio lane drops as empty; the
 * reads stay for recordings (khaos-engine #178). Asking a consumer
 * to supply what we can compute would mean two sources for one truth and a
 * second chance to disagree with the scene list — and every existing caller
 * would have had to change to get a feature they already have the data for.
 *
 * A lane with no content is omitted, which is what "as few or as many as it has
 * data for" comes to in practice. Measured on the real composition of BROKEN IN
 * 4 PLACES: action 289, dialogue 1050, transition 46, audio 16 — five lanes with
 * content, and any kind the engine adds later appears on its own lane rather
 * than being dropped.
 *
 * **The extras rule is untouched by #124 and deliberately so.** The synopsis lane it was
 * appending was never an element kind the engine added: it was a SECTION, arriving on the
 * segment axis, leaking into an element-axis function through `timeline.segments`. That is
 * fixed in `buildTimeline` by partitioning sections out, upstream of this. A genuinely new
 * element kind — `sound`, `shot` — still gets its own lane, which is the guarantee this
 * rule was written for.
 */
export function buildLanes(timeline, order = ['scenes', 'action', 'dialogue', 'transition', 'audio']) {
  const events = (timeline?.segments ?? []).flatMap((s) => s.events ?? [])

  const byKind = new Map()
  for (const event of events) {
    const kind = event.elementType || 'other'
    if (!byKind.has(kind)) byKind.set(kind, [])
    byKind.get(kind).push(event)
  }

  const audio = events.filter((e) => e.audioUrl || e.hasAudio)

  const contentFor = (lane) => {
    if (lane === 'scenes') return timeline?.segments ?? []
    if (lane === 'audio') return audio
    return byKind.get(lane) ?? []
  }

  // Declared order first, then any element kind the engine sent that the order
  // does not mention — appended, never dropped.
  const extras = [...byKind.keys()].filter((k) => !order.includes(k)).sort()

  return [...order, ...extras]
    .map((lane) => ({ lane, items: contentFor(lane) }))
    .filter(({ items }) => items.length > 0)
}
