import { memberById } from "./config";

export const nameOf = (id: string) => memberById(id)?.name ?? "?";

export function hasBatchim(word: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 !== 0;
}

/** josa("주은", "을", "를") → "주은을" */
export const josa = (word: string, withBatchim: string, without: string) =>
  word + (hasBatchim(word) ? withBatchim : without);
