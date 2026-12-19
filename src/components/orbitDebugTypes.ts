export interface OrbitDebugState {
  overrideTime: boolean;
  dayOfYear: number; // 0..687 (full Mars year range)
  lunarPhaseDeg: number; // 0..360
  autoAdvance: boolean;
  viewYawDeg: number; // -180..180
  viewPitchDeg: number; // 0..85
  systemScale: number; // overall planet orbit spread multiplier
  earthSize: number; // Earth base pixel size (other planets scale proportionally)
  moonRadius: number; // Moon orbital radius around Earth
  moonSize: number; // Moon base pixel size
  nightDetail: number; // 0..0.55 ambient earthshine / nightside texture visibility
}

export const DEFAULT_ORBIT_DEBUG: OrbitDebugState = {
  overrideTime: false,
  dayOfYear: 354,
  lunarPhaseDeg: 125,
  autoAdvance: false,
  viewYawDeg: -33,
  viewPitchDeg: 32,
  systemScale: 1.0,
  earthSize: 30,
  moonRadius: 0.4,
  moonSize: 11.5,
  nightDetail: 0.24,
};
