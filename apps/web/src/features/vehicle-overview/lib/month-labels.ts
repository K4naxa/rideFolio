/**
 * Whether a month gets an x-axis label, given how many months the chart spans:
 * every month up to 6, every other up to 12, every third up to 24, and only
 * January (labelled with the year) beyond that.
 *
 * Anchored to the calendar rather than the window's edge, so the two overview
 * cards label the same months side by side.
 */
export function isLabelledMonth(month: number, monthsInView: number): boolean {
  const step = monthsInView <= 6 ? 1 : monthsInView <= 12 ? 2 : monthsInView <= 24 ? 3 : 12;
  return month % step === 0;
}

/** Past two years the labels switch from month names to years. */
export const showsYears = (monthsInView: number) => monthsInView > 24;
