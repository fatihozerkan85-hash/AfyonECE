/**
 * Kept in sync with flatfinder src/exterior-tour/hotspots.ts
 */
(function (global) {
  const FLOORS = 6;
  const UNITS = 6;
  const BOUNDS = {
    S_STREET: { u0: 0.66, u1: 0.85, v0: 0.185, v1: 0.395 },
    N_STREET: { u0: 0.63, u1: 0.83, v0: 0.155, v1: 0.375 },
    DRONE: { u0: 0.74, u1: 0.87, v0: 0.50, v1: 0.575 },
  };
  const LOOK = {
    S_STREET: { yaw: 5.11, pitch: 0.1 },
    N_STREET: { yaw: 5.05, pitch: 0.08 },
    DRONE: { yaw: 5.05, pitch: -0.46 },
  };
  function buildGrid(view) {
    const b = BOUNDS[view];
    if (!b) return [];
    const out = [];
    const du = (b.u1 - b.u0) / UNITS;
    const dv = (b.v1 - b.v0) / FLOORS;
    for (let floor = 1; floor <= FLOORS; floor++) {
      const row = FLOORS - floor;
      for (let unit = 1; unit <= UNITS; unit++) {
        const col = unit - 1;
        const padU = du * 0.06;
        const padV = dv * 0.08;
        out.push({
          id: `${floor}-${unit}`,
          floor,
          unit,
          label: `Kat ${floor} · Daire ${unit}`,
          u0: b.u0 + col * du + padU,
          u1: b.u0 + (col + 1) * du - padU,
          v0: b.v0 + row * dv + padV,
          v1: b.v0 + (row + 1) * dv - padV,
        });
      }
    }
    return out;
  }
  const CACHE = {};
  function hotspotsFor(view) {
    if (!CACHE[view]) CACHE[view] = buildGrid(view);
    return CACHE[view];
  }
  global.EXT360_HOTSPOTS = { FLOORS, UNITS, BOUNDS, LOOK, hotspotsFor };
})(typeof window !== "undefined" ? window : globalThis);
