// A pilot must enter the luminous core from outside during one airborne dash.
export const coreRadius = 9,
  linkSeconds = 3,
  waveRadii = [22, 40, 60];
export const coreHeight = (o) => o.body * 0.72;
export function coreEntry(o, dash, length) {
  const x = dash.x - o.x,
    y = dash.y - coreHeight(o),
    z = dash.z - o.z;
  const outside = x * x + y * y + z * z - coreRadius * coreRadius;
  const toward = -(x * dash.dx + z * dash.dz);
  const disc = toward * toward - outside;
  if (outside <= 0 || toward <= 0 || disc <= 0) return null;
  const distance = toward - Math.sqrt(disc);
  if (distance > length) return null;
  const ex = x + dash.dx * distance,
    ez = z + dash.dz * distance,
    norm = Math.hypot(ex, ez);
  return { distance, sideX: ex / norm, sideZ: ez / norm };
}
export function crossImpact(first, next, now) {
  return (
    !!first &&
    first.who !== next.who &&
    first.id === next.id &&
    now >= first.at &&
    now - first.at <= linkSeconds &&
    first.dx * next.dx + first.dz * next.dz <= 0.26 &&
    first.sideX * next.sideX + first.sideZ * next.sideZ <= 0.26
  );
}
