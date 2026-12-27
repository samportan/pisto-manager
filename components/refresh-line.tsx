"use client";

import * as React from "react";
import { useIsFetching } from "@tanstack/react-query";

/** Data already on screen is being read again: it stays put, only this line moves. */
export function RefreshLine() {
  const refreshing =
    useIsFetching({ predicate: (query) => query.state.data !== undefined }) > 0;
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => setVisible(refreshing), refreshing ? 250 : 150);
    return () => clearTimeout(timer);
  }, [refreshing]);

  if (!visible) return null;
  return <div aria-hidden className="refresh-line absolute inset-x-0 -bottom-px h-[3px]" />;
}
