import React, { useEffect, useMemo, useRef } from 'react';
import type { Signal } from '@/engine';
import { MAX_TIMING_SAMPLES, waveformPath, waveformWidth, type ChannelKind } from '@/model';
import { useTimingStore } from '@/store';
import { ToolbarButton } from '@/components/ToolbarButton';

interface TimingWaveformRowProps {
  name: string;
  kind: ChannelKind;
  values: Signal[];
  sampleCount: number;
  width: number;
}

const STEP_WIDTH = 24;
const ROW_HEIGHT = 28;
const PADDING = 5;

const TimingWaveformRow = React.memo(
  function TimingWaveformRow({ name, kind, values, sampleCount, width }: TimingWaveformRowProps) {
    const dotColor =
      kind === 'clock' ? 'bg-accent' : kind === 'output' ? 'bg-signal-high' : 'bg-text-muted';

    const strokeColor = kind === 'clock' ? 'var(--color-accent)' : 'var(--color-signal-high)';

    const d = useMemo(() => waveformPath(values, STEP_WIDTH, ROW_HEIGHT, PADDING), [values]);

    return (
      <div className="flex items-center h-7 border-b border-border/40">
        {/* Fixed Left Channel Column */}
        <div className="w-28 flex-none sticky left-0 z-10 bg-surface border-r border-border/40 h-full flex items-center px-2 gap-2 select-none">
          <span className={`w-2 h-2 rounded-full flex-none ${dotColor}`} />
          <span className="truncate text-xs font-medium text-text" title={name}>
            {name}
          </span>
        </div>

        {/* Waveform Area */}
        <div className="flex-none h-full" style={{ width }}>
          <svg
            width={width}
            height={ROW_HEIGHT}
            role="img"
            aria-label={`Waveform for ${name}`}
            className="block"
          >
            {/* Vertical sample grid lines */}
            {Array.from({ length: sampleCount }, (_, idx) => {
              const x = (idx + 1) * STEP_WIDTH;
              return (
                <line
                  key={idx}
                  x1={x}
                  y1={0}
                  x2={x}
                  y2={ROW_HEIGHT}
                  stroke="var(--color-border)"
                  strokeOpacity={0.3}
                  strokeWidth={1}
                />
              );
            })}

            {/* Faint horizontal baseline */}
            <line
              x1={0}
              y1={ROW_HEIGHT - PADDING}
              x2={width}
              y2={ROW_HEIGHT - PADDING}
              stroke="var(--color-border)"
              strokeOpacity={0.4}
              strokeWidth={1}
              strokeDasharray="2 2"
            />

            {/* Waveform path */}
            {d.length > 0 && (
              <path d={d} fill="none" strokeWidth={2} strokeLinejoin="round" stroke={strokeColor} />
            )}
          </svg>
        </div>
      </div>
    );
  },
  (prev, next) =>
    prev.name === next.name &&
    prev.kind === next.kind &&
    prev.sampleCount === next.sampleCount &&
    prev.width === next.width &&
    prev.values.length === next.values.length &&
    prev.values.every((v, i) => v === next.values[i]),
);

export function TimingPanel() {
  const channels = useTimingStore((state) => state.channels);
  const samples = useTimingStore((state) => state.samples);
  const recording = useTimingStore((state) => state.recording);
  const setRecording = useTimingStore((state) => state.setRecording);
  const clear = useTimingStore((state) => state.clear);

  const scrollRef = useRef<HTMLDivElement>(null);
  const isNearEndRef = useRef(true);

  const width = useMemo(() => waveformWidth(samples.length, STEP_WIDTH), [samples.length]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    isNearEndRef.current = el.scrollWidth - el.clientWidth - el.scrollLeft <= 40;
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (isNearEndRef.current) {
      el.scrollLeft = el.scrollWidth - el.clientWidth;
    }
  }, [samples.length]);

  const tickIndices = useMemo(() => {
    const ticks: number[] = [];
    for (let i = 0; i < samples.length; i += 5) {
      ticks.push(i);
    }
    return ticks;
  }, [samples.length]);

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-surface">
      {/* Header Row */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border bg-surface-2/40 flex-none gap-2">
        <div className="flex items-center gap-2">
          <ToolbarButton
            active={recording}
            onClick={() => setRecording(!recording)}
            aria-pressed={recording}
          >
            {recording ? 'Recording' : 'Paused'}
          </ToolbarButton>
          <ToolbarButton disabled={samples.length === 0} onClick={() => clear()}>
            Clear
          </ToolbarButton>
        </div>
        <span className="text-xs text-text-muted select-none">
          {samples.length} samples (latest {MAX_TIMING_SAMPLES} kept)
        </span>
      </div>

      {/* Body Area */}
      {channels.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-4">
          <p className="text-xs text-text-muted select-none">
            Add Input Switches, Clocks or Output LEDs to see their waveforms here.
          </p>
        </div>
      ) : samples.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-4">
          <p className="text-xs text-text-muted select-none">
            Toggle a switch, press Step, or start the auto clock to record samples.
          </p>
        </div>
      ) : (
        <div ref={scrollRef} onScroll={handleScroll} className="flex-1 min-h-0 overflow-auto">
          <div className="inline-flex flex-col min-w-full">
            {/* Time Axis Row */}
            <div className="flex items-center h-5 border-b border-border/40 select-none">
              <div className="w-28 flex-none sticky left-0 z-10 bg-surface border-r border-border/40 h-full flex items-center px-2">
                <span className="text-[10px] text-text-muted font-medium">Step</span>
              </div>
              <div className="relative h-full flex-none" style={{ width }}>
                {tickIndices.map((tick) => (
                  <span
                    key={tick}
                    className="absolute top-0.5 text-[10px] text-text-muted font-mono"
                    style={{ left: tick * STEP_WIDTH + 2 }}
                  >
                    {tick}
                  </span>
                ))}
              </div>
            </div>

            {/* Channel Waveform Rows */}
            {channels.map((ch, idx) => {
              const channelValues = samples.map((s) => s.values[idx] ?? 0);
              return (
                <TimingWaveformRow
                  key={ch.componentId}
                  name={ch.name}
                  kind={ch.kind}
                  values={channelValues}
                  sampleCount={samples.length}
                  width={width}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
