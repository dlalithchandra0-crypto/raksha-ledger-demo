import React, { useCallback, useEffect, useMemo, useState } from 'react';
import EventStream from '../components/EventStream';
import LedgerChainView from '../components/LedgerChainView';
import IntegrityPanel from '../components/IntegrityPanel';
import {
  appendEvent,
  IntegrityResult,
  LedgerEvent,
  LedgerEventType,
  verifyChain,
} from '../lib/ledgerCore';
import { compareWithHQ, simulateTamper } from '../lib/tamperSimulation';

interface BaseEvent extends Omit<LedgerEvent, 'hash' | 'prevHash'> {}

const canonicalEvents: BaseEvent[] = [
  {
    eventId: 'EVT_001',
    timestampUtc: '2025-11-24T08:00:00Z',
    corridorId: 'CORR_LEH_SGR',
    convoyId: 'CVY_101',
    eventType: 'PLAN_CREATED',
    payload: { route: 'Leh ➝ Sonamarg ➝ Srinagar', vehicles: 12 },
    actorId: 'SYSTEM_TRINETRA_CORE',
    actorRole: 'SYSTEM',
    signature: 'SIG_PLAN_CREATED',
  },
  {
    eventId: 'EVT_002',
    timestampUtc: '2025-11-24T09:30:00Z',
    corridorId: 'CORR_LEH_SGR',
    convoyId: 'CVY_101',
    eventType: 'PLAN_APPROVED',
    payload: { approvedBy: 'HQ_OFFICER_07', eta: '12h' },
    actorId: 'HQ_OFFICER_07',
    actorRole: 'OFFICER',
    signature: 'SIG_PLAN_APPROVED',
  },
  {
    eventId: 'EVT_003',
    timestampUtc: '2025-11-24T10:00:00Z',
    corridorId: 'CORR_LEH_SGR',
    convoyId: 'CVY_101',
    eventType: 'CONVOY_DEPLOYED',
    payload: { leadVehicle: 'ZR-21', tcp: 'TCP_FWD_05' },
    actorId: 'TCP_TERMINAL_05',
    actorRole: 'TCP',
    signature: 'SIG_CONVOY_DEPLOYED',
  },
  {
    eventId: 'EVT_004',
    timestampUtc: '2025-11-24T12:10:00Z',
    corridorId: 'CORR_LEH_SGR',
    convoyId: 'CVY_101',
    eventType: 'CHECKPOINT_PASSED',
    payload: { checkpoint: 'CP-DRASS', status: 'CLEAR' },
    actorId: 'CONVOY_TABLET_01',
    actorRole: 'CONVOY',
    signature: 'SIG_CHECKPOINT',
  },
  {
    eventId: 'EVT_005',
    timestampUtc: '2025-11-24T13:40:00Z',
    corridorId: 'CORR_LEH_SGR',
    convoyId: 'CVY_101',
    eventType: 'ROUTE_REROUTED',
    payload: { reason: 'Landslide near Zoji La', newRoute: 'Baltal bypass' },
    actorId: 'HQ_OFFICER_02',
    actorRole: 'OFFICER',
    signature: 'SIG_REROUTE',
  },
  {
    eventId: 'EVT_006',
    timestampUtc: '2025-11-24T15:20:00Z',
    corridorId: 'CORR_LEH_SGR',
    convoyId: 'CVY_101',
    eventType: 'ANOMALY_CONFIRMED',
    payload: { detail: 'GPS jitter near Baltal', severity: 'MEDIUM' },
    actorId: 'SYSTEM_TRINETRA_CORE',
    actorRole: 'SYSTEM',
    signature: 'SIG_ANOMALY',
  },
];

const RakshaLedgerDemoPage: React.FC = () => {
  const [hqChain, setHqChain] = useState<LedgerEvent[]>([]);
  const [forwardChain, setForwardChain] = useState<LedgerEvent[]>([]);
  const [forwardIntegrity, setForwardIntegrity] = useState<IntegrityResult | null>(null);
  const [comparisonResult, setComparisonResult] = useState<IntegrityResult | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [showHQCopy, setShowHQCopy] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);

  const invalidFromIndex = useMemo(
    () => (forwardIntegrity?.isValid === false ? forwardIntegrity.firstMismatchIndex : null),
    [forwardIntegrity]
  );

  const buildChainsSequentially = useCallback(async () => {
    setIsReplaying(true);
    setHqChain([]);
    setForwardChain([]);
    setForwardIntegrity(null);
    setComparisonResult(null);
    setSelectedEventId(null);
    setShowHQCopy(false);

    let latestHQ: LedgerEvent[] = [];
    let latestForward: LedgerEvent[] = [];
    for (const baseEvent of canonicalEvents) {
      latestHQ = await appendEvent(latestHQ, baseEvent);
      latestForward = await appendEvent(latestForward, baseEvent);
      setHqChain(latestHQ);
      setForwardChain(latestForward);
      setSelectedEventId(baseEvent.eventId);
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    setIsReplaying(false);
  }, []);

  useEffect(() => {
    buildChainsSequentially();
  }, [buildChainsSequentially]);

  const handleTamper = async () => {
    const tampered = simulateTamper(forwardChain, 'EVT_005', { newRoute: 'Compromised Route via Unknown' });
    setForwardChain(tampered);
    const result = await verifyChain(tampered);
    setForwardIntegrity(result);
    setComparisonResult(compareWithHQ(hqChain, tampered));
    setShowHQCopy(true);
  };

  const handleIntegrityCheck = async () => {
    const result = await verifyChain(forwardChain);
    setForwardIntegrity(result);
    setComparisonResult(compareWithHQ(hqChain, forwardChain));
  };

  const reset = () => {
    setHqChain([]);
    setForwardChain([]);
    setForwardIntegrity(null);
    setComparisonResult(null);
    setSelectedEventId(null);
    setShowHQCopy(false);
  };

  const missionSummary = canonicalEvents.map((e) => e.eventType as LedgerEventType).join(' → ');

  return (
    <div className="min-h-screen bg-background px-6 py-6 text-slate-100">
      <header className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-emerald-300">Raksha-ledger // Trinetra-grid</p>
          <h1 className="text-3xl font-bold text-white">Cyber Ops Console</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">Tamper-evident mission ledger with hash chaining, insider tamper simulation, and HQ comparison.</p>
          <p className="text-xs text-slate-500">Mission flow: {missionSummary}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={buildChainsSequentially}
            disabled={isReplaying}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-emerald-700/60"
          >
            Replay mission
          </button>
          <button
            onClick={handleTamper}
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-amber-400"
          >
            Simulate insider tamper (ROUTE_REROUTED)
          </button>
          <button
            onClick={reset}
            className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
          >
            Reset
          </button>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[320px_1fr_320px]">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
          <h2 className="mb-3 text-lg font-semibold text-white">Event Stream</h2>
          <EventStream events={forwardChain} selectedEventId={selectedEventId} onSelect={setSelectedEventId} />
        </div>

        <div className="space-y-4">
          <LedgerChainView
            title={showHQCopy ? 'Forward TCP Ledger' : 'Hash Chain'}
            chain={forwardChain}
            selectedEventId={selectedEventId}
            invalidFromIndex={invalidFromIndex}
          />
          {showHQCopy && (
            <LedgerChainView
              title="HQ Ledger"
              chain={hqChain}
              selectedEventId={selectedEventId}
              invalidFromIndex={null}
            />
          )}
        </div>

        <IntegrityPanel
          forwardResult={forwardIntegrity}
          comparisonResult={comparisonResult}
          onRunIntegrityCheck={handleIntegrityCheck}
          onToggleHQ={setShowHQCopy}
          showHQCopy={showHQCopy}
        />
      </div>
    </div>
  );
};

export default RakshaLedgerDemoPage;
