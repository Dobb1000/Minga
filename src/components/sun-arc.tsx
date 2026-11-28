/** Punkt auf quadratischer Bézierkurve + Teilkurve bis t (de Casteljau) */
function bezier(p0: number[], p1: number[], p2: number[], t: number) {
  const a = [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t];
  const b = [p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t];
  const pt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  return { pt, ctrl: a };
}

/** Großer Sonnenbogen (Stadtwunder) */
export function SunArcLarge({ progress, label }: { progress: number; label: string }) {
  const P0 = [20, 104], P1 = [160, -36], P2 = [300, 104];
  const { pt, ctrl } = bezier(P0, P1, P2, progress);
  const visible = progress > 0 && progress < 1;
  return (
    <svg width="100%" height="118" viewBox="0 0 320 118" role="img" aria-label={label}>
      <path d="M20 104 Q160 -36 300 104" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="3" strokeDasharray="5 6" strokeLinecap="round" />
      {visible && (
        <>
          <path d={`M20 104 Q${ctrl[0]} ${ctrl[1]} ${pt[0]} ${pt[1]}`} fill="none" stroke="#FFC81E" strokeWidth="3" strokeLinecap="round" />
          <circle cx={pt[0]} cy={pt[1]} r="13" fill="#FFC81E" />
          <circle cx={pt[0]} cy={pt[1]} r="22" fill="#FFC81E" opacity="0.18" />
        </>
      )}
      <path d="M8 104h304" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
    </svg>
  );
}

/** Kleiner Sonnenbogen (Kachel auf Start) */
export function SunArcSmall({ progress }: { progress: number }) {
  const { pt } = bezier([8, 50], [70, -10], [132, 50], Math.min(0.92, Math.max(0.08, progress)));
  return (
    <svg width="100%" height="54" viewBox="0 0 140 54" fill="none" aria-hidden="true">
      <path d="M8 50 Q70 -10 132 50" stroke="#F3D9B8" strokeWidth="3" strokeDasharray="4 5" strokeLinecap="round" />
      <circle cx={pt[0]} cy={pt[1]} r="9" fill="#F2A33A" />
      <path d="M2 50h136" stroke="#E1E5EB" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
