export const number = (n: number) => Math.round(n).toLocaleString("en-IN");

/** 95 seconds is 1:35. */
export function clock(seconds: number) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export const percent = (share: number) => `${Math.round(share * 100)}%`;

export const people = (n: number) => (Math.round(n) === 1 ? "1 person" : `${number(n)} people`);

/** 3 metres, 2.5 metres. */
export const metres = (m: number) => `${Number(m.toFixed(1))} m`;

/** A few people in a crowd of hundreds can be chance, but that is not nobody. */
export const nobody = (n: number) => (n ? "almost nobody" : "nobody");
