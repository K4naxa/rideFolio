import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";

export { default as Badge } from "./Badge.vue";

export const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-xs w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none focus-visible:border-primary focus-visible:ring-primary/50 focus-visible:ring-[3px] aria-invalid:ring-error/20 dark:aria-invalid:ring-error/40 aria-invalid:border-error overflow-hidden",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-inverted [a&]:hover:bg-primary/90",
        accent: "border-transparent bg-accented text-highlighted [a&]:hover:bg-accented/90",
        secondary: "border-transparent bg-inverted text-highlighted [a&]:hover:bg-inverted/90",
        muted: "border-transparent bg-muted text-muted [a&]:hover:bg-muted/80",
        destructive:
          "border-transparent bg-destructive text-white [a&]:hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
        outline: "text-default [a&]:hover:bg-accented [a&]:hover:text-highlighted",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);
export type BadgeVariants = VariantProps<typeof badgeVariants>;
