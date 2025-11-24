import { IntegrityResult, LedgerEvent } from './ledgerCore';

export function simulateTamper(
  forwardTcpChain: LedgerEvent[],
  eventIdToModify: string,
  partialPayloadOverride: Record<string, unknown>
): LedgerEvent[] {
  return forwardTcpChain.map((event) => {
    if (event.eventId !== eventIdToModify) return event;
    return {
      ...event,
      payload: { ...event.payload, ...partialPayloadOverride },
      // Preserve prevHash/hash to intentionally keep stale values for the demo.
    };
  });
}

export function compareWithHQ(hqChain: LedgerEvent[], forwardTcpChain: LedgerEvent[]): IntegrityResult {
  const mismatches: IntegrityResult['mismatches'] = [];
  const length = Math.min(hqChain.length, forwardTcpChain.length);
  for (let i = 0; i < length; i += 1) {
    if (hqChain[i].hash !== forwardTcpChain[i].hash) {
      mismatches.push({ index: i, expectedHash: hqChain[i].hash, foundHash: forwardTcpChain[i].hash });
      break;
    }
  }
  return {
    isValid: mismatches.length === 0,
    firstMismatchIndex: mismatches.length ? mismatches[0].index : null,
    mismatches,
  };
}
