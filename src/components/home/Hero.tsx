import Image from "next/image";
import { DynamicIcon } from "@/components/shared/Icon";
import { SearchBox } from "@/components/shared/SearchBox";
import type { SiteSettingsData } from "@/lib/defaults";
import { HeroArt } from "./HeroArt";

export function Hero({ hero }: { hero: SiteSettingsData["hero"] }) {
  const hasPhoto = Boolean(hero.desktopImage);
  return (
    <section className="relative isolate overflow-hidden bg-navy-900 text-white" aria-labelledby="hero-heading">
      {/* Background: client photography when uploaded, otherwise vector scene */}
      <div className="absolute inset-0 -z-10">
        {hasPhoto ? (
          <>
            <Image
              src={hero.desktopImage}
              alt=""
              fill
              priority
              fetchPriority="high"
              sizes="100vw"
              className={`object-cover object-right ${hero.mobileImage ? "max-md:hidden" : ""}`}
            />
            {hero.mobileImage && (
              <Image src={hero.mobileImage} alt="" fill priority sizes="100vw" className="object-cover md:hidden" />
            )}
          </>
        ) : (
          <div className="absolute inset-0 max-md:opacity-60">
            <HeroArt />
          </div>
        )}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,17,31,0.96)_0%,rgba(5,17,31,0.82)_35%,rgba(5,17,31,0.25)_70%,transparent_100%)] max-md:bg-[linear-gradient(180deg,rgba(5,17,31,0.92)_0%,rgba(5,17,31,0.85)_55%,rgba(5,17,31,0.55)_100%)]" />
        {/* Angular overlay on the left */}
        <div className="absolute -left-40 top-0 h-full w-[46%] -skew-x-[18deg] bg-navy-950/40 max-lg:hidden" />
      </div>

      <div className="container-x relative pb-28 pt-14 sm:pb-36 sm:pt-20 lg:min-h-[600px] lg:pb-40 lg:pt-24">
        <div className="max-w-[650px]">
          <p className="hero-in flex items-center gap-4 text-[12px] font-semibold uppercase tracking-[0.42em] text-white/90 sm:text-[14px]">
            {hero.eyebrow}
            <span aria-hidden="true" className="h-[3px] w-16 rounded-full bg-brand" />
          </p>
          <h1
            id="hero-heading"
            className="hero-in hero-d1 mt-4 font-display text-[clamp(2.6rem,8.2vw,6rem)] font-black italic leading-[0.98] tracking-[-0.02em]"
          >
            <span className="text-white">{hero.headingPrimary}</span>
            <span className="text-gradient pr-2">{hero.headingAccent}</span>
          </h1>
          <p className="hero-in hero-d2 mt-5 max-w-[580px] text-[17px] leading-relaxed text-white/90 sm:text-[21px]">
            {hero.description}
          </p>
          <div className="hero-in hero-d3 mt-8">
            <SearchBox placeholder={hero.searchPlaceholder} />
          </div>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-5 md:flex md:flex-wrap md:items-center md:gap-0">
            {hero.features.map((f, i) => (
              <li
                key={i}
                className="hero-in flex items-center gap-3 md:border-l md:border-white/20 md:px-5 md:first:border-l-0 md:first:pl-0"
                style={{ animationDelay: `${420 + i * 90}ms` }}
              >
                <DynamicIcon name={f.icon} className="h-8 w-8 shrink-0 text-brand-bright sm:h-9 sm:w-9" strokeWidth={1.6} />
                <span className="max-w-[9.5rem] text-[13px] font-semibold leading-tight sm:text-[15px]">{f.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Curved white transition with blue wave */}
      <svg
        className="absolute bottom-[-1px] left-0 h-[70px] w-full sm:h-[110px]"
        viewBox="0 0 1440 110"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 40 C 360 110, 900 110, 1440 20 L1440 110 L0 110 Z" fill="#F4F7FC" />
        <path d="M0 30 C 360 98, 900 100, 1440 10" fill="none" stroke="url(#hero-wave)" strokeWidth="5" />
        <defs>
          <linearGradient id="hero-wave" x1="0" x2="1">
            <stop offset="0" stopColor="#006BFF" />
            <stop offset=".5" stopColor="#00A9F5" stopOpacity=".6" />
            <stop offset="1" stopColor="#00A9F5" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </section>
  );
}
