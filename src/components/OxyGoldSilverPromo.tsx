import React from "react";
import { ArrowRight, Gift, Sparkles } from "lucide-react";

const OXYGOLD_LOGO_URL = "https://i.ibb.co/gb9bNnTZ/oxygoldlogo-bk.png";
const TVRK_LOGO_URL = "https://i.ibb.co/m56zwXvg/logo-tvrk-1.webp";
const SILVER_PROMO_IMAGE_URL =
  "https://i.ibb.co/JwL57M1V/ec97db32-115b-4a61-a28d-8165a5160e40.jpg";
const LOANS_WALKIN_ROUTE = "https://www.oxygold.ai";

const OxyGoldSilverPromo: React.FC = () => {

  return (
    <section
      aria-label="OXYGOLD.AI Silver Offer"
      className="w-full bg-white py-5 sm:py-7 md:py-9"
    >
      <div className="mx-auto w-full max-w-8xl px-3 sm:px-6 md:px-8 lg:px-10 xl:px-12">
        <div className="relative overflow-hidden rounded-2xl border border-[#5543C8]/15 bg-gradient-to-br from-[#faf8ff] via-white to-[#fffaf0] shadow-[0_12px_40px_rgba(85,67,200,0.08)] sm:rounded-3xl">
          {/* Subtle ambient brand glow matching landing page */}
          <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-[#5543C8]/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -right-16 h-64 w-64 rounded-full bg-[#E1A517]/15 blur-3xl" />

          <div className="relative grid grid-cols-1 items-center gap-6 p-5 sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10">
            {/* Left Side Content */}
            <div className="flex flex-col items-start text-left lg:col-span-7">
              {/* Brand Row: OXYGOLD.AI Logo + Tagline */}
              <div className="mb-4 flex flex-wrap items-center gap-3 sm:gap-4">
                <a
                  href="https://www.oxygold.ai/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visit OXYGOLD.AI"
                  className="inline-flex items-center transition-transform duration-200 hover:scale-[1.03]"
                >
                  <img
                    src={OXYGOLD_LOGO_URL}
                    alt="OXYGOLD.AI logo"
                    className="h-12 w-auto object-contain sm:h-14 md:h-16"
                    loading="lazy"
                    decoding="async"
                  />
                </a>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5543C8]/20 bg-[#5543C8]/5 px-3.5 py-1.5 text-xs font-semibold text-[#5543C8] sm:text-sm">
                  <Sparkles className="h-3.5 w-3.5 text-[#D71D8E]" />
                  Every journey, wealth secured.
                </span>
              </div>

              {/* Main Offer Headline */}
              <h2 className="text-2xl font-extrabold leading-tight tracking-tight text-[#1a1a1a] sm:text-3xl lg:text-4xl">
                Buy 5 Grams Silver.{" "}
                <span className="bg-gradient-to-r from-[#C48A00] via-[#E1A517] to-[#D71D8E] bg-clip-text text-transparent">
                  Win 5 Grams Silver!
                </span>
              </h2>

              <div className="mt-3 inline-flex items-center rounded-full bg-gradient-to-r from-[#5543C8] to-[#D71D8E] px-4 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-sm sm:text-sm">
                Every Day
              </div>

              {/* Lucky Winner Highlight */}
              <div className="mt-4 flex w-full items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E1A517]/15 text-[#C48A00]">
                  <Gift className="h-5 w-5" />
                </span>
                <p className="text-sm font-medium text-[#4c4c4c] sm:text-base">
                  One Lucky Winner Will Receive a{" "}
                  <strong className="font-extrabold text-[#1a1a1a]">
                    FREE 5-Gram Silver Coin!
                  </strong>
                </p>
              </div>

              {/* CTA & Sponsored By Row */}
              <div className="mt-6 flex w-full flex-col items-stretch justify-between gap-4 sm:flex-row sm:flex-wrap sm:items-center">
                <a
                  href={LOANS_WALKIN_ROUTE}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5543C8] to-[#D71D8E] px-6 py-3 text-sm font-bold text-white shadow-md shadow-[#5543C8]/20 transition-all duration-200 hover:scale-[1.03] hover:shadow-lg active:scale-95 sm:text-base"
                >
                  Buy 5 Grams Silver
                  <ArrowRight className="h-4 w-4" />
                </a>

                {/* Sponsored By TVRK Logo */}
                <a
                  href="https://tvradhakrishna.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Sponsored by TVRADHAKRISHNA.COM"
                  className="inline-flex items-center justify-center gap-3 rounded-xl border border-[#5543C8]/15 bg-white px-4 py-2 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5543C8]/35 hover:shadow-md"
                >
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#5E5E5E] sm:text-xs">
                    Sponsored by
                  </span>
                  <img
                    src={TVRK_LOGO_URL}
                    alt="TVRADHAKRISHNA.COM logo"
                    className="h-9 w-auto object-contain sm:h-10"
                    loading="lazy"
                    decoding="async"
                  />
                </a>
              </div>
            </div>

            {/* Right Side Image */}
            <div className="flex items-center justify-center lg:col-span-5">
              <a
                href={LOANS_WALKIN_ROUTE}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Explore Buy 5 Grams Silver offer"
                className="group relative block w-full cursor-pointer overflow-hidden bg-transparent p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5543C8] focus-visible:ring-offset-2"
              >
                <img
                  src={SILVER_PROMO_IMAGE_URL}
                  alt="OXYGOLD.AI Buy 5 Grams Silver and Win 5 Grams Silver Every Day"
                  className="block h-auto w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  loading="lazy"
                  decoding="async"
                />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default OxyGoldSilverPromo;
