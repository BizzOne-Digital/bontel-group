import { cn } from "@/utils";

/** Inline gear + speed-stripe mark. Scales cleanly at any size. */
export function LogoMark({ className, light = false }: { className?: string; light?: boolean }) {
  const fg = light ? "#FFFFFF" : "#071625";
  const teeth = 10;
  const pts: string[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const w = step * 0.22;
    const p = (r: number, ang: number) => `${(60 + r * Math.cos(ang)).toFixed(2)},${(60 + r * Math.sin(ang)).toFixed(2)}`;
    pts.push(p(42, a - step / 2 + w), p(54, a - w), p(54, a + w), p(42, a + step / 2 - w));
  }
  return (
    <svg viewBox="0 0 124 124" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="fyp-lg" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#006BFF" />
          <stop offset="1" stopColor="#00A9F5" />
        </linearGradient>
      </defs>
      <path d={`M${pts.join("L")}Z`} fill={fg} />
      <circle cx="60" cy="60" r="22" fill={light ? "#071625" : "#fff"} />
      <circle cx="60" cy="60" r="12" fill={fg} />
      <path d="M14 92 L86 20 L104 20 L32 92 Z" fill="url(#fyp-lg)" />
      <path d="M40 104 L108 36 L118 36 L50 104 Z" fill="#00A9F5" opacity="0.9" />
    </svg>
  );
}

interface LogoProps {
  light?: boolean;
  compact?: boolean;
  logoUrl?: string;
  tagline?: string;
  className?: string;
}

export function Logo({ light = false, compact = false, logoUrl, tagline = "By Bontel Group", className }: LogoProps) {
  if (logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logoUrl} alt="FindYourParts by Bontel Group" className={cn("h-12 w-auto", className)} />;
  }
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark light={light} className={compact ? "h-9 w-9" : "h-11 w-11 sm:h-14 sm:w-14"} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display font-black italic tracking-tight",
            compact ? "text-[22px]" : "text-[24px] sm:text-[31px]"
          )}
        >
          <span className={light ? "text-white" : "text-navy-950"}>FindYour</span>
          <span className="text-brand">Parts</span>
        </span>
        {!compact && (
          <span
            className={cn(
              "mt-1 self-center pl-6 text-[9px] font-bold uppercase tracking-[0.32em] sm:text-[10px]",
              light ? "text-white/80" : "text-navy-950"
            )}
          >
            {tagline}
          </span>
        )}
      </span>
    </span>
  );
}
