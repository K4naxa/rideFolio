import { computed, inject, provide, type InjectionKey, type MaybeRefOrGetter, type Ref, toValue } from "vue";

/*
  Whether the current subtree renders inside a vaul drawer.

  A drawer opened from inside another drawer must be `nested`, but a nested one
  opened *outside* a drawer throws on setup ("Injection `Symbol(DrawerRootContext)`
  not found"), taking its whole parent down with it. vaul-vue does not export its
  root context, so the shells that mount a drawer declare it here and the
  components that open a drawer read it, instead of each caller hardcoding a
  `nested` flag that is only right in one of the places the component is used.
*/
const insideDrawerKey: InjectionKey<Ref<boolean>> = Symbol("insideDrawer");

/** Call from a shell whose slot content is rendered inside a drawer while `active` is true. */
export function provideDrawerScope(active: MaybeRefOrGetter<boolean>) {
  provide(
    insideDrawerKey,
    computed(() => toValue(active)),
  );
}

export function useInsideDrawer(): Ref<boolean> {
  return inject(insideDrawerKey, () => computed(() => false), true);
}
