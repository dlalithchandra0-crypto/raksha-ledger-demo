import React from 'react';
import { motion } from 'framer-motion';
import { LedgerEvent } from '../lib/ledgerCore';
import { clsx } from 'clsx';

interface LedgerChainViewProps {
  title: string;
  chain: LedgerEvent[];
  selectedEventId: string | null;
  invalidFromIndex: number | null;
}

const blockVariants = {
  initial: { opacity: 0, y: 30, scale: 0.98 },
  enter: (index: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      delay: index * 0.08,
      type: 'spring',
      stiffness: 220,
      damping: 22,
    },
  }),
};

const LedgerChainView: React.FC<LedgerChainViewProps> = ({ title, chain, selectedEventId, invalidFromIndex }) => {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-100">{title}</h3>
        <div className="text-xs uppercase tracking-wide text-slate-500">Hash chain</div>
      </div>
      <div className="relative overflow-x-auto">
        <div className="flex min-w-full items-stretch gap-4 pb-4">
          {chain.map((event, index) => {
            const isSelected = event.eventId === selectedEventId;
            const isInvalid = invalidFromIndex !== null && index >= invalidFromIndex;
            const preview = event.hash.slice(0, 8);
            return (
              <motion.div
                key={event.eventId}
                className={clsx(
                  'relative flex min-w-[220px] max-w-xs flex-col rounded-lg border px-4 py-3 transition-colors',
                  isInvalid ? 'border-red-500/70 bg-red-500/10 glow-invalid' : 'border-emerald-400/70 bg-emerald-400/5 glow-valid',
                  isSelected && 'ring-2 ring-offset-2 ring-offset-slate-900',
                )}
                variants={blockVariants}
                initial="initial"
                animate="enter"
                custom={index}
              >
                <div className="text-xs uppercase tracking-wide text-slate-300">{event.eventType.replace('_', ' ')}</div>
                <div className="text-[11px] text-slate-400">{event.timestampUtc}</div>
                <div className="mt-2 text-[12px] text-slate-300">{event.actorRole}</div>
                <div className="text-[11px] text-slate-500">{event.actorId}</div>
                <div className="mt-2 font-mono text-[11px] text-slate-200">prev: {event.prevHash.slice(0, 8)}</div>
                <div className="font-mono text-[11px] text-slate-200">hash: {preview}</div>
                {isInvalid && (
                  <span className="absolute -top-2 right-2 rounded bg-red-600 px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
                    hash mismatch
                  </span>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default LedgerChainView;
