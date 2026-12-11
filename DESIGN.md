# Design

## Table and property-row density

This kit-owned record implements K's C1 ruling for desktop and tablet tables
(#174, D126). Authority: khaos-home `DESIGN.md`, "Desktop rules", at
`6fa16611b49c46e3ed3b65ce49eb82c9a86e6eea`, and the revised Cast design on
khaos-machine/khaos-alpine#81, comment 7625216142. Other kit conventions remain
owned by `RULES.md` and the decision register.

- Fine pointers retain DataTable's 24px default, PropertyRow's 24px minimum,
  and 28px standalone controls (D124). Native chart tables keep their existing
  natural fine-pointer heights. A standalone control does not size a cell glyph.
- Under `(pointer: coarse)`, table and property rows have a 32px minimum.
  Explicitly taller rows, including ImageTable's 48px rows, and multiline
  content remain taller; C1 is a minimum, not a forced shrink.
- DataTable uses the same effective height for its CSS row, virtual window,
  offscreen estimates, total, reveal offsets and Page navigation. A pointer
  change invalidates measurements made at the previous density.
- In-cell button targets span their cell; the icon remains the caller's glyph.
  With `onspace`, rows own the roving tab stop and the host supplies the cell's
  keyboard action; cell controls stay outside Tab. Without that opt-in, native
  cell focus is preserved. Removing it restores the original tab indices.
  ReviewOccurrences maps row Space to the same controlled include/exclude request
  as its checkbox, with the same busy/single-occurrence guards.
- Optional column `priority` drops the highest positive priority first when
  track minima exceed the measured width. Omitted/zero priorities stay.
  All original columns still participate in filtering and sorting.

The optional `onspace(id)` callback reports unmodified Space for the visible
selection. Modified shortcuts and keys from editable fields or controls remain
with the host/control. `busy(row)` marks pending rows without replacing their
previous values or changing controlled selection. These seams perform no
playback, casting, network read or write.
