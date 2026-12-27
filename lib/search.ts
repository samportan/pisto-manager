/** Lowercase, no accents: "azucar" finds "Azúcar". */
function plain(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** True when every word typed appears in one of the fields. */
export function matchesSearch(
  search: string,
  ...fields: Array<string | number | null | undefined>
): boolean {
  const words = plain(search).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = plain(fields.filter((f) => f != null && f !== "").join(" "));
  return words.every((word) => haystack.includes(word));
}
