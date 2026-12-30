import React, { useEffect, useState, useRef, Suspense, lazy } from "react";
import { useNavigate } from "react-router-dom";

import Header from "./Header";
import Whiteboardtheme from "./whiteboardtheme";
import { PhoneCall, X } from "lucide-react";
import tollFreeIcon from "../assets/img/toll-free-icon.webp";

// Below-the-fold components lazy-loaded for peak Lighthouse Speed Index & TBT
const OXYGroupCompanies = lazy(() => import("./OXYGroupCompanies"));
const OxyGoldSilverPromo = lazy(() => import("./OxyGoldSilverPromo"));
const UnicornGrid = lazy(() => import("./SuperOurApp"));
const FreeAiBook = lazy(() => import("./FreeAiBook"));
const ServicesSlider = lazy(() => import("./ServicesSlider"));
const RadhAISection = lazy(() => import("./radhAIsection"));
const BMVCoinPromo = lazy(() => import("./BMVCoinPromo"));
const FreeGPTs = lazy(() => import("./FreeGPTs"));
const AwardPage = lazy(() => import("./Award"));
const PartnerSection = lazy(() => import("./PartnerSection"));
const OurPeople = lazy(() => import("./OurTeam"));
const PdfPages = lazy(() => import("./Presentation"));
const Footer = lazy(() => import("./LandingPageFooter"));

const WalkInInterviewStepsModal = lazy(
  () => import("./WalkInInterviewStepsModal"),
);

const ASK_OXY_ICON_URL = "https://i.ibb.co/d0Hs3TVv/hireicon.png";

// Minimal placeholder during deferred loading to preserve layout stability (zero CLS)
const SectionPlaceholder: React.FC<{ minHeight?: string }> = ({
  minHeight = "260px",
}) => (
  <div
    style={{ minHeight }}
    className="w-full flex items-center justify-center opacity-0 pointer-events-none"
    aria-hidden="true"
  />
);

// Viewport-aware deferred loader: mounts sections ~400px before reaching viewport
const LazySection: React.FC<{
  children: React.ReactNode;
  minHeight?: string;
  fallbackDelay?: number;
}> = ({ children, minHeight = "240px", fallbackDelay = 3000 }) => {
  const [isVisible, setIsVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!("IntersectionObserver" in window)) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    // Idle fallback ensures everything loads seamlessly even without scroll
    const fallbackTimer = setTimeout(() => {
      setIsVisible(true);
    }, fallbackDelay);

    return () => {
      observer.disconnect();
      clearTimeout(fallbackTimer);
    };
  }, [fallbackDelay]);

  return (
    <div
      ref={containerRef}
      style={{ minHeight: isVisible ? undefined : minHeight }}
    >
      {isVisible ? (
        <Suspense fallback={<SectionPlaceholder minHeight={minHeight} />}>
          {children}
        </Suspense>
      ) : (
        <SectionPlaceholder minHeight={minHeight} />
      )}
    </div>
  );
};

const CurrentLandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [isWalkInModalOpen, setIsWalkInModalOpen] = useState(false);
  const [isTollFreeOpen, setIsTollFreeOpen] = useState(false);
  const tollFreeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isTollFreeOpen) return;
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        tollFreeRef.current &&
        !tollFreeRef.current.contains(event.target as Node)
      ) {
        setIsTollFreeOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isTollFreeOpen]);

  return (
    <div className="relative z-[1] overflow-x-hidden bg-white">
      <Header />

      <main className="overflow-visible pt-[60px]">
        {/* Above-the-fold Hero Section: renders synchronously for instant FCP and LCP */}
        <section className="relative z-[1]">
          <Whiteboardtheme />
        </section>

        {/* Below-the-fold Sections: lazy-loaded with intersection observer */}
        <section className="relative z-[1]">
          <LazySection minHeight="140px" fallbackDelay={1200}>
            <OXYGroupCompanies />
          </LazySection>
        </section>

        <section className="relative z-[1]">
          <LazySection minHeight="260px" fallbackDelay={1400}>
            <OxyGoldSilverPromo />
          </LazySection>
        </section>

        <section className="relative z-[1]">
          <LazySection minHeight="450px" fallbackDelay={1800}>
            <UnicornGrid />
          </LazySection>
        </section>

        <section className="relative z-[1]">
          <LazySection minHeight="400px" fallbackDelay={2200}>
            <FreeAiBook />
          </LazySection>
        </section>

        <section className="relative z-[1]">
          <LazySection minHeight="500px" fallbackDelay={2600}>
            <ServicesSlider />
          </LazySection>
        </section>

        <section className="relative z-[1]">
          <LazySection minHeight="380px" fallbackDelay={3000}>
            <RadhAISection />
          </LazySection>
        </section>

        <section className="relative z-[1]">
          <LazySection minHeight="320px" fallbackDelay={3400}>
            <BMVCoinPromo />
          </LazySection>
        </section>

        {/* <section className="relative z-[1]">
          <LazySection minHeight="260px" fallbackDelay={3800}>
            <FreeGPTs />
          </LazySection>
        </section> */}

        <section className="relative z-[1]">
          <LazySection minHeight="420px" fallbackDelay={4200}>
            <AwardPage />
          </LazySection>
        </section>

        <section className="relative z-[1]">
          <LazySection minHeight="360px" fallbackDelay={4600}>
            <PartnerSection />
          </LazySection>
        </section>

        <section className="relative z-[1]">
          <LazySection minHeight="400px" fallbackDelay={5000}>
            <OurPeople />
          </LazySection>
        </section>

        <section className="relative z-[1]">
          <LazySection minHeight="420px" fallbackDelay={5400}>
            <PdfPages />
          </LazySection>
        </section>

        <LazySection minHeight="360px" fallbackDelay={5800}>
          <Footer />
        </LazySection>
      </main>

      {/* Floating "We Are Hiring" button (Left side) - Aligned on the same bottom level */}
      <div
        className="fixed bottom-3.5 left-3 z-[9999] pointer-events-auto flex items-center translate-y-0 opacity-100 transition-transform duration-300 sm:bottom-4 sm:left-4 md:bottom-5 md:left-5"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <button
          onClick={() => setIsWalkInModalOpen(true)}
          className="flex items-center transition-transform duration-300 hover:scale-105 active:scale-95 cursor-pointer border-0 bg-transparent p-0"
          aria-label="We are hiring"
          title="We are hiring"
          type="button"
        >
          <img
            src={ASK_OXY_ICON_URL}
            alt="We are hiring"
            className="h-12 sm:h-14 md:h-16 w-auto select-none drop-shadow-md block"
            draggable={false}
            loading="lazy"
            decoding="async"
            width="80"
            height="80"
          />
        </button>
      </div>

      {/* Floating Toll Free Helpline Widget (Right side) - Expandable pill on click */}
      <div
        ref={tollFreeRef}
        className="fixed bottom-3.5 right-3 z-[9999] pointer-events-auto flex flex-col items-end gap-2.5 sm:bottom-4 sm:right-4 md:bottom-5 md:right-5"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {/* Expanded Floating Toll Free Pill */}
        {isTollFreeOpen && (
          <a
            href="tel:04041897778"
            className="group flex items-center gap-2.5 sm:gap-3 rounded-full bg-[#f0f6ff]/95 hover:bg-white backdrop-blur-md pl-4 pr-2 py-1.5 sm:pl-5 sm:pr-2 sm:py-2 border-2 border-[#5b7fa8]/70 hover:border-[#3b82f6] shadow-xl shadow-blue-900/15 transition-all duration-200 hover:scale-[1.03] active:scale-95 cursor-pointer select-none animate-fadeIn"
            aria-label="Call Toll Free Helpline 040 4189 7778 (24/7 · 365 Days Available)"
            title="Toll Free Helpline: 040 4189 7778 (24/7 · 365 Days Available)"
          >
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-sm sm:text-[15px] md:text-base font-bold text-[#0d2e63] tracking-tight">
                Toll Free: 040 4189 7778
              </span>
              <span className="rounded-full bg-[#eaf8ee] px-2.5 py-0.5 text-xs font-bold text-[#16a34a] border border-[#bbf7d0]/60">
                24/7
              </span>
            </div>

            <div className="relative flex h-9 w-9 sm:h-10 sm:w-10 md:h-11 md:w-11 items-center justify-center rounded-full bg-[#dce8fa] text-[#1e40af] shadow-xs shrink-0 group-hover:rotate-12 transition-transform">
              <PhoneCall className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-[#1e40af]" />
              <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5 sm:h-3 sm:w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 sm:h-3 sm:w-3 bg-emerald-500 border border-white"></span>
              </span>
            </div>
          </a>
        )}

        {/* Circular Floating Toggle Button */}
        <button
          type="button"
          onClick={() => setIsTollFreeOpen((prev) => !prev)}
          aria-expanded={isTollFreeOpen}
          aria-label={
            isTollFreeOpen
              ? "Close Toll Free Helpline"
              : "Open Toll Free Helpline"
          }
          title={
            isTollFreeOpen
              ? "Close Toll Free Helpline"
              : "Toll Free Helpline: 040 4189 7778 (24/7)"
          }
          className={`relative flex items-center justify-center h-12 w-12 sm:h-14 sm:w-14 md:h-16 md:w-16 rounded-full backdrop-blur-md shadow-lg transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer select-none ${
            isTollFreeOpen
              ? "bg-[#0d2e63] text-white border-2 border-[#5b7fa8]/80 shadow-blue-950/25 hover:bg-[#1e40af]"
              : "bg-[#f0f6ff]/95 hover:bg-white border-2 border-[#5b7fa8]/70 hover:border-[#3b82f6] shadow-blue-900/15 p-2 sm:p-2.5"
          }`}
        >
          {isTollFreeOpen ? (
            <X className="h-6 w-6 sm:h-7 sm:w-7 md:h-8 md:w-8" />
          ) : (
            <>
              <img
                src={tollFreeIcon}
                alt="Toll Free"
                className="w-full h-full object-contain select-none"
                draggable={false}
              />
              <span className="absolute top-0 right-0 flex h-3 w-3 sm:h-3.5 sm:w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 sm:h-3.5 sm:w-3.5 bg-emerald-500 border-2 border-white"></span>
              </span>
            </>
          )}
        </button>
      </div>

      {/* Modal loaded only when open */}
      {isWalkInModalOpen && (
        <Suspense fallback={null}>
          <WalkInInterviewStepsModal
            isOpen={isWalkInModalOpen}
            onClose={() => setIsWalkInModalOpen(false)}
            onActionClick={() => navigate("/wearehiring")}
          />
        </Suspense>
      )}
    </div>
  );
};

export default CurrentLandingPage;
