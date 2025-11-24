import React, { useState } from 'react';
import { IntegrityResult } from '../lib/ledgerCore';

interface IntegrityPanelProps {
  forwardResult: IntegrityResult | null;
  comparisonResult: IntegrityResult | null;
  onRunIntegrityCheck: () => void;
  onToggleHQ: (value: boolean) => void;
  showHQCopy: boolean;
}

const IntegrityPanel: React.FC<IntegrityPanelProps> = ({
  forwardResult,
  comparisonResult,
  onRunIntegrityCheck,
  onToggleHQ,
  showHQCopy,
}) => {
  const [activeTab, setActiveTab] = useState<'integrity' | 'hq'>('integrity');

  const renderIntegrity = () => (
    <div className="space-y-3">
      <button
        onClick={onRunIntegrityCheck}
        className="w-full rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-emerald-400"
      >
        Run Integrity Check
      </button>
      {forwardResult && (
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-300">Status</span>
            <span
              className={`rounded px-2 py-1 text-xs font-semibold uppercase ${
                forwardResult.isValid ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
              }`}
            >
              {forwardResult.isValid ? 'Valid' : 'Invalid'}
            </span>
          </div>
          {!forwardResult.isValid && forwardResult.firstMismatchIndex !== null && (
            <div className="mt-2 text-slate-400">
              First mismatch at block #{forwardResult.firstMismatchIndex}
            </div>
          )}
          {forwardResult.mismatches.length > 0 && (
            <div className="mt-3 space-y-2 text-[12px] text-slate-300">
              {forwardResult.mismatches.map((m) => (
                <div key={m.index} className="rounded bg-slate-800/80 p-2">
                  <div className="font-semibold text-slate-200">Block {m.index}</div>
                  <div className="font-mono text-[11px] text-amber-200">expected: {m.expectedHash.slice(0, 12)}</div>
                  <div className="font-mono text-[11px] text-red-300">found: {m.foundHash.slice(0, 12)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  const renderHQ = () => (
    <div className="space-y-3">
      <label className="flex items-center gap-2 text-sm text-slate-200">
        <input
          type="checkbox"
          checked={showHQCopy}
          onChange={(e) => onToggleHQ(e.target.checked)}
          className="h-4 w-4 accent-emerald-400"
        />
        Show HQ copy alongside Forward TCP
      </label>
      {comparisonResult && (
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-300">Divergence</span>
            <span
              className={`rounded px-2 py-1 text-xs font-semibold uppercase ${
                comparisonResult.isValid ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
              }`}
            >
              {comparisonResult.isValid ? 'In Sync' : 'Mismatch'}
            </span>
          </div>
          {!comparisonResult.isValid && comparisonResult.firstMismatchIndex !== null && (
            <p className="mt-2 text-sm text-slate-400">
              Forward TCP ledger diverges from HQ at block #{comparisonResult.firstMismatchIndex}
            </p>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
      <div className="flex gap-2 rounded-lg bg-slate-800/60 p-1 text-sm font-semibold text-slate-300">
        <button
          onClick={() => setActiveTab('integrity')}
          className={`flex-1 rounded-md px-3 py-2 ${activeTab === 'integrity' ? 'bg-slate-900 text-white' : ''}`}
        >
          Integrity Check
        </button>
        <button
          onClick={() => setActiveTab('hq')}
          className={`flex-1 rounded-md px-3 py-2 ${activeTab === 'hq' ? 'bg-slate-900 text-white' : ''}`}
        >
          HQ Comparison
        </button>
      </div>
      <div className="mt-4">{activeTab === 'integrity' ? renderIntegrity() : renderHQ()}</div>
    </div>
  );
};

export default IntegrityPanel;
