// The final four quarter bells lead into twelve strokes. Compress the approach,
// then let the mechanism run in real time while the great bell is sounding.
export const MIDNIGHT = 6;
export const TOLL_INTERVAL = 3.6;
export const TOLLS = 12;

export function clockSeconds(visitSeconds: number) {
  const sinceMidnight = visitSeconds - MIDNIGHT;
  return sinceMidnight < 0 ? sinceMidnight * 50 : sinceMidnight;
}
