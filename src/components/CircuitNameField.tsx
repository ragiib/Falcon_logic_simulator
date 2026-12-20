import { useState } from 'react';
import { useCircuitStore } from '@/store/circuitStore';

export interface CircuitNameFieldProps {
  className?: string;
}

export function CircuitNameField({ className }: CircuitNameFieldProps) {
  const circuitName = useCircuitStore((state) => state.circuit.name);
  const setCircuitName = useCircuitStore((state) => state.setCircuitName);

  const [prevCircuitName, setPrevCircuitName] = useState(circuitName);
  const [nameDraft, setNameDraft] = useState(circuitName);
  if (circuitName !== prevCircuitName) {
    setPrevCircuitName(circuitName);
    setNameDraft(circuitName);
  }

  return (
    <input
      id="circuit-name"
      name="circuitName"
      type="text"
      aria-label="Circuit name"
      maxLength={80}
      value={nameDraft}
      onChange={(e) => setNameDraft(e.target.value)}
      onBlur={() => setCircuitName(nameDraft)}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Enter') {
          (e.target as HTMLInputElement).blur();
        }
      }}
      className={
        className ??
        'bg-surface-2 border border-border focus:border-accent rounded px-2 py-0.5 text-xs text-text focus:outline-none min-w-[5rem] w-40 shrink truncate'
      }
    />
  );
}
