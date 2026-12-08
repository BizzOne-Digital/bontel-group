/**
 * Vector automotive warehouse scene used until the client uploads hero photography
 * from the admin portal (Homepage → Hero images). Pure SVG — no text baked in.
 */
export function HeroArt() {
  const holes = Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * Math.PI * 2;
    const r = i % 2 ? 118 : 146;
    return <circle key={i} cx={1520 + r * Math.cos(a)} cy={760 + r * Math.sin(a)} r="7" fill="#1a2533" />;
  });
  const fins = Array.from({ length: 16 }, (_, i) => (
    <rect key={i} x="1196" y="660" width="12" height="54" rx="5" fill="#2b3746" transform={`rotate(${i * 22.5} 1202 810)`} />
  ));
  return (
    <svg
      viewBox="0 0 2400 1200"
      preserveAspectRatio="xMaxYMid slice"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="h-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0b1d31" />
          <stop offset="1" stopColor="#050f1b" />
        </linearGradient>
        <radialGradient id="h-glow" cx="70%" cy="55%" r="45%">
          <stop offset="0" stopColor="#1d4f86" stopOpacity="0.55" />
          <stop offset="1" stopColor="#071625" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="h-steel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#eef2f7" />
          <stop offset=".45" stopColor="#9aa6b6" />
          <stop offset="1" stopColor="#3c4857" />
        </linearGradient>
        <linearGradient id="h-red" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff4b3e" />
          <stop offset="1" stopColor="#9c1016" />
        </linearGradient>
        <linearGradient id="h-gold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffd84d" />
          <stop offset=".5" stopColor="#f2b100" />
          <stop offset="1" stopColor="#a87400" />
        </linearGradient>
        <linearGradient id="h-dark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a4657" />
          <stop offset="1" stopColor="#0b121c" />
        </linearGradient>
        <linearGradient id="h-box" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b98b57" />
          <stop offset="1" stopColor="#7b5832" />
        </linearGradient>
        <linearGradient id="h-car" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a5a6e" />
          <stop offset=".55" stopColor="#1d2836" />
          <stop offset="1" stopColor="#0a1018" />
        </linearGradient>
        <filter id="h-blur"><feGaussianBlur stdDeviation="6" /></filter>
        <filter id="h-soft"><feGaussianBlur stdDeviation="18" /></filter>
      </defs>

      <rect width="2400" height="1200" fill="url(#h-bg)" />

      {/* Warehouse shelving, softly out of focus */}
      <g filter="url(#h-blur)" opacity="0.55">
        {[0, 1, 2, 3, 4].map((col) => (
          <g key={col} transform={`translate(${880 + col * 300} 90)`}>
            <rect x="0" y="0" width="14" height="760" fill="#183552" />
            <rect x="270" y="0" width="14" height="760" fill="#183552" />
            {[0, 1, 2, 3].map((row) => (
              <g key={row}>
                <rect x="0" y={150 + row * 190} width="284" height="12" fill="#1f4468" />
                <rect x="24" y={150 + row * 190 - 86} width="110" height="86" fill="url(#h-box)" opacity="0.65" />
                <rect x="148" y={150 + row * 190 - 64} width="96" height="64" fill="url(#h-box)" opacity="0.5" />
              </g>
            ))}
          </g>
        ))}
      </g>
      <rect width="2400" height="1200" fill="url(#h-glow)" />

      {/* Ceiling lights */}
      {[1100, 1500, 1900, 2250].map((x) => (
        <ellipse key={x} cx={x} cy="40" rx="90" ry="14" fill="#cfe6ff" opacity="0.35" filter="url(#h-soft)" />
      ))}

      {/* Car silhouette */}
      <g opacity="0.95">
        <path
          d="M1180 560 C1260 430 1420 360 1640 350 L1900 350 C2040 352 2140 420 2230 520 L2400 560 L2400 760 L1200 760 C1150 700 1150 610 1180 560 Z"
          fill="url(#h-car)"
        />
        <path d="M1360 470 C1440 405 1540 380 1660 378 L1860 378 C1950 380 2030 420 2090 480 Z" fill="#0d1622" opacity="0.9" />
        <path d="M1200 600 L1420 580 L1400 620 L1210 640 Z" fill="#5fd0ff" opacity="0.95" />
        <path d="M1200 600 L1420 580 L1400 620 L1210 640 Z" fill="#00a9f5" filter="url(#h-soft)" opacity="0.9" />
        <rect x="1230" y="660" width="260" height="70" rx="18" fill="#05090f" />
        {Array.from({ length: 6 }, (_, i) => (
          <rect key={i} x={1248 + i * 40} y="672" width="26" height="46" rx="4" fill="#111b27" />
        ))}
      </g>

      {/* Floor reflection */}
      <rect x="0" y="930" width="2400" height="270" fill="#050d17" opacity="0.65" />
      <ellipse cx="1600" cy="960" rx="760" ry="60" fill="#000" opacity="0.5" filter="url(#h-soft)" />

      {/* Shipping boxes (unbranded) */}
      <g>
        <rect x="2050" y="560" width="330" height="250" fill="url(#h-box)" />
        <rect x="2050" y="560" width="330" height="26" fill="#9a7243" />
        <rect x="2190" y="560" width="40" height="250" fill="#d8c29c" opacity="0.35" />
        <rect x="1960" y="790" width="420" height="200" fill="url(#h-box)" />
        <rect x="2140" y="790" width="40" height="200" fill="#d8c29c" opacity="0.35" />
      </g>

      {/* Brake disc + caliper */}
      <g>
        <circle cx="1520" cy="760" r="190" fill="url(#h-steel)" />
        <circle cx="1520" cy="760" r="184" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="3" />
        {holes}
        <circle cx="1520" cy="760" r="84" fill="url(#h-dark)" />
        <circle cx="1520" cy="760" r="62" fill="url(#h-steel)" />
        <circle cx="1520" cy="760" r="18" fill="#141c27" />
        <path d="M1380 600 C1430 560 1520 548 1600 570 L1580 640 C1520 625 1460 632 1420 660 Z" fill="url(#h-red)" />
      </g>

      {/* Alternator */}
      <g>
        <circle cx="1202" cy="810" r="140" fill="url(#h-steel)" />
        {fins}
        <circle cx="1202" cy="810" r="82" fill="url(#h-dark)" />
        <circle cx="1202" cy="810" r="40" fill="url(#h-steel)" />
        <circle cx="1202" cy="810" r="14" fill="#0e1520" />
      </g>

      {/* Coil-over */}
      <g>
        <rect x="1800" y="470" width="28" height="460" rx="12" fill="url(#h-steel)" />
        <rect x="1786" y="720" width="56" height="230" rx="16" fill="url(#h-dark)" />
        {Array.from({ length: 7 }, (_, i) => (
          <ellipse key={i} cx="1814" cy={520 + i * 34} rx="76" ry="16" fill="none" stroke="url(#h-gold)" strokeWidth="18" />
        ))}
      </g>

      {/* Air filter + oil filter */}
      <g transform="rotate(-6 1650 980)">
        <rect x="1550" y="900" width="280" height="150" rx="14" fill="#111923" />
        <rect x="1562" y="912" width="256" height="126" rx="8" fill="url(#h-red)" />
        {Array.from({ length: 14 }, (_, i) => (
          <rect key={i} x={1570 + i * 18} y="912" width="5" height="126" fill="#6d0c10" opacity="0.6" />
        ))}
      </g>
      <g>
        <rect x="1340" y="900" width="150" height="190" rx="20" fill="url(#h-dark)" />
        <ellipse cx="1415" cy="900" rx="75" ry="20" fill="#3a4657" />
        <rect x="1340" y="970" width="150" height="24" fill="#0a5bd6" />
      </g>

      {/* Belt */}
      <ellipse cx="2000" cy="1040" rx="170" ry="52" fill="none" stroke="#111820" strokeWidth="22" />

      {/* Electric blue diagonal accents */}
      <path d="M2180 0 L2320 0 L1880 1200 L1740 1200 Z" fill="#006bff" opacity="0.22" />
      <path d="M2290 0 L2400 0 L2400 70 L2080 1200 L2000 1200 Z" fill="#006bff" opacity="0.85" />
    </svg>
  );
}
