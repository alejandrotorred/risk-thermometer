// [CODE] Company names as the SEC writes them, made readable (used by the 8-K feed and its homepage preview).
/** "CENTURY CASINOS INC /CO/" -> "Century Casinos Inc". The SEC often writes names in capitals
 *  with a state tag at the end; mixed-case names are kept as they are. */
export function displayName(sec: string): string {
  const name = sec.replace(/\s*\/[A-Z]{2,3}\/?\s*$/, "").trim();
  if (name !== name.toUpperCase()) return name;
  return name.toLowerCase().replace(/(^|[\s(&-])(\p{L})/gu, (_, sep, ch) => sep + ch.toUpperCase());
}
