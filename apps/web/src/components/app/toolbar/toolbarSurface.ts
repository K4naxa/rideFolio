import { inject, provide, type InjectionKey } from "vue";

/**
 * Where an `AppToolbarFilter` is being drawn. AppToolbar renders its `#filters`
 * slot twice — once in the desktop row, once inside the phone sheet — and
 * provides the surface around each copy, so one declaration of a filter can
 * draw itself as a popover button or as a sheet section without the page
 * writing both.
 */
export type ToolbarSurface = "bar" | "sheet";

const KEY: InjectionKey<ToolbarSurface> = Symbol("toolbar-surface");

export const provideToolbarSurface = (surface: ToolbarSurface) => provide(KEY, surface);

/** `bar` outside a toolbar, so a filter panel dropped elsewhere still renders. */
export const useToolbarSurface = () => inject(KEY, "bar");

/**
 * One selectable option in a filter panel. `isActive` and `count` may be
 * getters, so a template reads them as plain values while Vue still tracks them.
 * Leave `count` out entirely for a list that has nothing to count; set it to
 * `undefined` for "not counted yet", which renders an em dash.
 */
export type FilterOption = {
  id: string;
  label: string;
  readonly isActive: boolean;
  readonly count?: number | undefined;
  onSelect: () => void;
};
