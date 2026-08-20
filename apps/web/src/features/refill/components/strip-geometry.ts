/**
 * Shared layout for the range strip and its placeholder.
 *
 * Both draw the same track at the same offsets so the card keeps its footprint
 * when the real strip replaces the placeholder — no reflow under the cursor
 * once the vehicle's series lands.
 *
 * All values are px, measured down from the top of the SVG.
 */
export const STRIP_GEOMETRY = {
  /** Desktop: adds the distribution dots below the track. */
  full: { markerY: 0, markerH: 22, trackY: 4, trackH: 14, height: 38 },
  /** Mobile drawer: track, band, median and marker only. */
  compact: { markerY: 0, markerH: 20, trackY: 4, trackH: 12, height: 22 },
} as const;

export type StripVariant = keyof typeof STRIP_GEOMETRY;
