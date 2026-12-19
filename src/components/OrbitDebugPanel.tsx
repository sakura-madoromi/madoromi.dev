import { type OrbitDebugState } from './orbitDebugTypes';
export { DEFAULT_ORBIT_DEBUG, type OrbitDebugState } from './orbitDebugTypes';

interface OrbitDebugPanelProps {
  open: boolean;
  state: OrbitDebugState;
  onChange: (next: OrbitDebugState) => void;
  onClose: () => void;
  onReset: () => void;
}

export function OrbitDebugPanel({
  open,
  state,
  onChange,
  onClose,
  onReset,
}: OrbitDebugPanelProps) {
  if (!open) return null;

  const set = <K extends keyof OrbitDebugState>(key: K, value: OrbitDebugState[K]) => {
    onChange({ ...state, [key]: value });
  };

  return (
    <aside className="orbit-debug-panel" aria-label="Orbit debug controls">
      <div className="orbit-debug-head">
        <span>SOLAR DEBUG (Alt+Shift+D)</span>
        <div className="orbit-debug-actions">
          <button type="button" onClick={onReset}>
            Reset
          </button>
          <button type="button" onClick={onClose}>
            ×
          </button>
        </div>
      </div>

      <label className="orbit-debug-check">
        <input
          type="checkbox"
          checked={state.overrideTime}
          onChange={(e) => set('overrideTime', e.target.checked)}
        />
        <span>手动覆写时间 (Override live ephemeris)</span>
      </label>

      <label className="orbit-debug-check">
        <input
          type="checkbox"
          checked={state.autoAdvance}
          onChange={(e) =>
            onChange({
              ...state,
              overrideTime: e.target.checked ? true : state.overrideTime,
              autoAdvance: e.target.checked,
            })
          }
        />
        <span>快进内太阳系公转 (Fast-forward)</span>
      </label>

      <div className="orbit-debug-row">
        <span>Epoch Offset (Days)</span>
        <span className="tabular">{Math.round(state.dayOfYear)}d</span>
      </div>
      <input
        type="range"
        min={0}
        max={687}
        step={1}
        value={state.dayOfYear}
        onChange={(e) =>
          onChange({ ...state, overrideTime: true, dayOfYear: Number(e.target.value) })
        }
      />

      <div className="orbit-debug-row">
        <span>Lunar Phase Offset</span>
        <span className="tabular">{Math.round(state.lunarPhaseDeg)}°</span>
      </div>
      <input
        type="range"
        min={0}
        max={360}
        step={1}
        value={state.lunarPhaseDeg}
        onChange={(e) =>
          onChange({ ...state, overrideTime: true, lunarPhaseDeg: Number(e.target.value) })
        }
      />

      <div className="orbit-debug-row">
        <span>View Yaw / Pitch</span>
        <span className="tabular">
          {state.viewYawDeg.toFixed(0)}° / {state.viewPitchDeg.toFixed(0)}°
        </span>
      </div>
      <div className="orbit-debug-pair">
        <input
          type="range"
          min={-180}
          max={180}
          step={1}
          value={state.viewYawDeg}
          onChange={(e) => set('viewYawDeg', Number(e.target.value))}
        />
        <input
          type="range"
          min={0}
          max={85}
          step={1}
          value={state.viewPitchDeg}
          onChange={(e) => set('viewPitchDeg', Number(e.target.value))}
        />
      </div>

      <div className="orbit-debug-row">
        <span>Orbit Spread / Earth Size</span>
        <span className="tabular">
          {state.systemScale.toFixed(2)}× / {state.earthSize.toFixed(0)}px
        </span>
      </div>
      <div className="orbit-debug-pair">
        <input
          type="range"
          min={0.75}
          max={1.35}
          step={0.02}
          value={state.systemScale}
          onChange={(e) => set('systemScale', Number(e.target.value))}
        />
        <input
          type="range"
          min={18}
          max={48}
          step={1}
          value={state.earthSize}
          onChange={(e) => set('earthSize', Number(e.target.value))}
        />
      </div>

      <div className="orbit-debug-row">
        <span>Moon Orbit R / Size</span>
        <span className="tabular">
          {state.moonRadius.toFixed(2)} / {state.moonSize.toFixed(1)}px
        </span>
      </div>
      <div className="orbit-debug-pair">
        <input
          type="range"
          min={0.22}
          max={0.75}
          step={0.01}
          value={state.moonRadius}
          onChange={(e) => set('moonRadius', Number(e.target.value))}
        />
        <input
          type="range"
          min={6}
          max={22}
          step={0.5}
          value={state.moonSize}
          onChange={(e) => set('moonSize', Number(e.target.value))}
        />
      </div>

      <div className="orbit-debug-row">
        <span>Nightside / Earthshine</span>
        <span className="tabular">{Math.round(state.nightDetail * 100)}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={0.55}
        step={0.01}
        value={state.nightDetail}
        onChange={(e) => set('nightDetail', Number(e.target.value))}
      />
    </aside>
  );
}
