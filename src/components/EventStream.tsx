import React from 'react';
import { LedgerEvent } from '../lib/ledgerCore';

interface EventStreamProps {
  events: LedgerEvent[];
  selectedEventId: string | null;
  onSelect: (eventId: string) => void;
}

const EventStream: React.FC<EventStreamProps> = ({ events, selectedEventId, onSelect }) => {
  return (
    <div className="space-y-3 overflow-y-auto pr-2" style={{ maxHeight: 'calc(100vh - 180px)' }}>
      {events.map((event) => {
        const isSelected = event.eventId === selectedEventId;
        return (
          <button
            key={event.eventId}
            onClick={() => onSelect(event.eventId)}
            className={`w-full text-left rounded-lg border bg-slate-900/60 px-4 py-3 transition-all hover:border-accent/50 hover:bg-slate-800/60 ${
              isSelected ? 'border-accent/60 shadow-lg shadow-accent/20' : 'border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between text-xs uppercase tracking-wide text-slate-400">
              <span>{event.eventType.replace('_', ' ')}</span>
              <span className="font-mono text-[11px] text-slate-500">{event.timestampUtc}</span>
            </div>
            <div className="mt-1 text-sm font-semibold text-slate-100">{event.actorRole}</div>
            <div className="text-xs text-slate-400">{event.actorId}</div>
            <div className="mt-2 rounded bg-slate-800/80 p-2 font-mono text-[11px] text-slate-300">
              {JSON.stringify(event.payload, null, 0)}
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default EventStream;
