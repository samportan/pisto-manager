import { useState } from "react";

/** Keeps the last thing shown while its sheet slides away, so it does not go blank. */
export function useLastValue<T>(value: T | null): T | null {
  const [last, setLast] = useState<T | null>(value);
  if (value !== null && value !== last) setLast(value);
  return value ?? last;
}
