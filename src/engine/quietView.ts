type Expiring = { expiresAt: number };

/** Leave already-expired bubbles behind, but remember those still collectible on entry. */
export function suspendBubbleExpiry<T extends Expiring>(bubbles: readonly T[], now: number): T[] {
  return bubbles.filter(bubble => bubble.expiresAt > now);
}

/** Quiet viewing pauses the countdown, not the player's BE earnings or wildlife. */
export function resumeBubbleExpiry<T extends Expiring>(held: readonly T[], since: number, now: number): T[] {
  const elapsed = Math.max(0, now - since);
  return held.map(bubble => ({ ...bubble, expiresAt: bubble.expiresAt + elapsed }));
}
