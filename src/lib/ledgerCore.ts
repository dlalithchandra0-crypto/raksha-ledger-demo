/*
 * Core ledger primitives for the RAKSHA-LEDGER demo.
 *
 * Each event is hashed against the previous event's hash to create an immutable
 * chain. Mutating any event invalidates its own hash and therefore cascades to
 * every subsequent event because their prevHash field is now incorrect.
 */

export type LedgerEventType =
  | 'PLAN_CREATED'
  | 'PLAN_APPROVED'
  | 'CONVOY_DEPLOYED'
  | 'CHECKPOINT_PASSED'
  | 'ANOMALY_RAISED'
  | 'ANOMALY_CONFIRMED'
  | 'ROUTE_REROUTED'
  | 'OVERRIDE_MANUAL_ROUTE'
  | 'CONVOY_COMPLETED'
  | 'INTEGRITY_CHECK';

export interface LedgerEvent {
  eventId: string;
  timestampUtc: string;
  corridorId: string;
  convoyId: string | null;
  eventType: LedgerEventType;
  payload: Record<string, unknown>;
  actorId: string;
  actorRole: 'SYSTEM' | 'OFFICER' | 'TCP' | 'CONVOY';

  prevHash: string;
  hash: string;
  signature: string;
}

export interface IntegrityResult {
  isValid: boolean;
  firstMismatchIndex: number | null;
  mismatches: Array<{
    index: number;
    expectedHash: string;
    foundHash: string;
  }>;
}

// Deterministically serialise the payload (sorted keys, no whitespace) to ensure
// identical data always hashes to the same string.
export function canonicalizePayload(payload: Record<string, unknown>): string {
  const sortedKeys = Object.keys(payload).sort();
  const ordered: Record<string, unknown> = {};
  sortedKeys.forEach((key) => {
    ordered[key] = payload[key];
  });
  return JSON.stringify(ordered);
}

// Build the raw string that feeds the hash function.
export function canonicalizeEventForHash(e: LedgerEvent): string {
  return [
    e.prevHash,
    e.eventId,
    e.timestampUtc,
    e.corridorId,
    e.convoyId ?? '',
    e.eventType,
    canonicalizePayload(e.payload),
    e.actorId,
    e.actorRole,
  ].join('|');
}

async function sha256(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function computeEventHash(
  prevHash: string,
  eWithoutHashes: Omit<LedgerEvent, 'hash' | 'prevHash'>
): Promise<string> {
  const materialised: LedgerEvent = { ...eWithoutHashes, prevHash, hash: '', signature: eWithoutHashes.signature };
  const raw = canonicalizeEventForHash(materialised);
  return sha256(raw);
}

export async function appendEvent(
  chain: LedgerEvent[],
  eWithoutHashes: Omit<LedgerEvent, 'hash' | 'prevHash'>
): Promise<LedgerEvent[]> {
  const prevHash = chain.length === 0 ? 'GENESIS' : chain[chain.length - 1].hash;
  const hash = await computeEventHash(prevHash, eWithoutHashes);
  const newEvent: LedgerEvent = {
    ...eWithoutHashes,
    prevHash,
    hash,
  };
  return [...chain, newEvent];
}

export async function verifyChain(chain: LedgerEvent[]): Promise<IntegrityResult> {
  const mismatches: IntegrityResult['mismatches'] = [];
  for (let i = 0; i < chain.length; i += 1) {
    const expectedPrevHash = i === 0 ? 'GENESIS' : chain[i - 1].hash;
    const recomputedHash = await computeEventHash(expectedPrevHash, {
      ...chain[i],
      prevHash: expectedPrevHash,
      hash: chain[i].hash,
    });
    if (recomputedHash !== chain[i].hash || chain[i].prevHash !== expectedPrevHash) {
      mismatches.push({ index: i, expectedHash: recomputedHash, foundHash: chain[i].hash });
      break;
    }
  }

  return {
    isValid: mismatches.length === 0,
    firstMismatchIndex: mismatches.length ? mismatches[0].index : null,
    mismatches,
  };
}
