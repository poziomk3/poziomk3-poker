/** How chip amounts are shown: as chips, or as a number of big blinds. */
export type AmountMode = 'chips' | 'bb';

/** A function that turns an amount in chips into the text shown on screen. */
export type Format = (chips: number) => string;

/** Chips as big blinds, to one decimal (so 125 chips at 50/100 is 1.3). A zero big blind keeps the chips. */
export function toBlinds(chips: number, bigBlind: number): number {
  return bigBlind > 0 ? Math.round((chips / bigBlind) * 10) / 10 : chips;
}

/** Big blinds typed by a player back to whole chips. */
export function fromBlinds(blinds: number, bigBlind: number): number {
  return Math.max(0, Math.round(blinds * bigBlind));
}

/** Reads a saved mode; anything unknown means chips. */
export function parseMode(value: string | null): AmountMode {
  return value === 'bb' ? 'bb' : 'chips';
}
