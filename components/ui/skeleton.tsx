import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * A pencil bar that ink fills from the left. `index` staggers neighbours so a
 * group reads as one line being written after another. `still` is for big
 * blocks (fields, cards): only lines of text get written.
 */
function Skeleton({
  className,
  index = 0,
  still,
  style,
  ...props
}: React.ComponentProps<"div"> & { index?: number; still?: boolean }) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn(still ? "bg-pencil-bar" : "writing", "rounded-sm", className)}
      style={{ "--i": index, ...style } as React.CSSProperties}
      {...props}
    />
  );
}

export { Skeleton };
