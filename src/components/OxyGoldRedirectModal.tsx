import React from "react";
import { Modal } from "antd";
import { ArrowRight, ExternalLink, ShieldCheck, Sparkles, X } from "lucide-react";

export const OXYGOLD_URL = "https://www.oxygold.ai";
export const OXYGOLD_LOGO_URL = "https://i.ibb.co/gb9bNnTZ/oxygoldlogo-bk.png";
export const OXYGOLD_BANNER_IMAGE_URL =
  "https://i.ibb.co/JwL57M1V/ec97db32-115b-4a61-a28d-8165a5160e40.jpg";

export const OXYGOLD_COPY = {
  headline: "Buy Gold & Silver the Smart Way — OXYGOLD.AI",
  subline:
    "One place for pure 999 gold & silver — live rates, certified, insured.",
  campaignLine:
    "Live now — Buy 5g Silver, Win 5g Silver — a lucky winner every day!",
  buttonText: "Shop on OXYGOLD.AI",
} as const;

export const isGoldOrSilverCategory = (value?: string | null): boolean => {
  if (!value) return false;
  const normalized = value.trim().toUpperCase();
  return normalized === "SILVER" || normalized === "GOLD";
};

export const isGoldOrSilverItem = (item: any): boolean => {
  if (!item) return false;
  return (
    isGoldOrSilverCategory(item.categoryType) ||
    isGoldOrSilverCategory(item.categoryName) ||
    isGoldOrSilverCategory(item.catergoryName)
  );
};

interface OxyGoldRedirectBannerProps {
  className?: string;
}

export const OxyGoldRedirectBanner: React.FC<OxyGoldRedirectBannerProps> = ({
  className = "",
}) => {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-[#5543C8]/20 bg-gradient-to-br from-[#faf8ff] via-white to-[#fffaf0] p-4 sm:p-6 shadow-[0_10px_30px_rgba(85,67,200,0.08)] ${className}`}
    >
      <div className="pointer-events-none absolute -left-12 -top-12 h-40 w-40 rounded-full bg-[#5543C8]/10 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-12 -right-12 h-40 w-40 rounded-full bg-[#E1A517]/15 blur-2xl" />

      <div className="relative grid grid-cols-1 items-center gap-4 sm:gap-6 lg:grid-cols-12">
        <div className="order-2 lg:order-1 flex flex-col items-center text-center sm:items-start sm:text-left lg:col-span-8">
          <div className="mb-2.5 sm:mb-3 flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-2.5">
            <img
              src={OXYGOLD_LOGO_URL}
              alt="OXYGOLD.AI"
              className="h-8 w-auto object-contain sm:h-10"
              loading="lazy"
            />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5543C8]/20 bg-[#5543C8]/5 px-2.5 py-0.5 sm:px-3 sm:py-1 text-[11px] sm:text-xs font-semibold text-[#5543C8]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#5543C8]" />
              ASKOXY.AI → OXYGOLD.AI
            </span>
          </div>

          <h3 className="text-base sm:text-xl md:text-2xl font-extrabold leading-snug text-[#1a1a1a]">
            {OXYGOLD_COPY.headline}
          </h3>

          <p className="mt-1.5 text-xs sm:text-sm md:text-base font-medium text-[#4c4c4c]">
            {OXYGOLD_COPY.subline}
          </p>

          <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-[#E1A517]/30 bg-gradient-to-r from-[#fff8e6] to-[#fdf2f8] px-3 py-2 sm:px-3.5 text-left text-xs sm:text-sm font-bold text-[#7c2d12]">
            <Sparkles className="h-4 w-4 shrink-0 text-[#D71D8E]" />
            <span>{OXYGOLD_COPY.campaignLine}</span>
          </div>

          <div className="mt-4 flex w-full sm:w-auto flex-wrap items-center justify-center sm:justify-start gap-3">
            <a
              href={OXYGOLD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5543C8] to-[#D71D8E] px-5 py-2.5 text-sm sm:text-base font-bold text-white shadow-md shadow-[#5543C8]/20 transition-all duration-200 hover:scale-[1.02] hover:shadow-lg active:scale-95"
            >
              <span>{OXYGOLD_COPY.buttonText}</span>
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div className="order-1 lg:order-2 flex items-center justify-center lg:col-span-4">
          <a
            href={OXYGOLD_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={OXYGOLD_COPY.buttonText}
            className="group block w-full max-w-[240px] sm:max-w-[280px] overflow-hidden rounded-xl border border-[#5543C8]/15 bg-white shadow-sm"
          >
            <img
              src={OXYGOLD_BANNER_IMAGE_URL}
              alt={OXYGOLD_COPY.headline}
              className="block h-auto max-h-[180px] sm:max-h-none w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              loading="lazy"
            />
          </a>
        </div>
      </div>
    </div>
  );
};

export type OxyGoldRedirectAction = "category" | "add_to_cart" | "buy_now";

interface OxyGoldRedirectModalProps {
  open: boolean;
  onClose: () => void;
  action?: OxyGoldRedirectAction;
  itemName?: string;
}

export const OxyGoldRedirectModal: React.FC<OxyGoldRedirectModalProps> = ({
  open,
  onClose,
  action = "category",
  itemName,
}) => {
  const actionNotice =
    action === "buy_now"
      ? `Ready to buy ${itemName ? `"${itemName}"` : "Gold & Silver"}? Complete your purchase on OXYGOLD.AI for live rates, certified purity, and insured delivery.`
      : action === "add_to_cart"
        ? `Gold & Silver items ${itemName ? `like "${itemName}" ` : ""}are now exclusively on OXYGOLD.AI with live rates, certified purity, and insured delivery.`
        : "Gold & Silver shopping has moved to OXYGOLD.AI — your dedicated destination for pure 999 gold & silver.";

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      centered
      closable={false}
      width={660}
      style={{ maxWidth: "calc(100vw - 24px)" }}
      styles={{
        content: {
          padding: 0,
          borderRadius: "22px",
          overflow: "hidden",
        },
        body: {
          maxHeight: "90vh",
          overflowY: "auto",
        },
      }}
    >
      <div className="relative bg-gradient-to-br from-[#faf8ff] via-white to-[#fffaf0] p-4 sm:p-7 md:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 sm:right-4 sm:top-4 z-10 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-gray-200 bg-white/95 text-gray-500 shadow-sm transition-colors hover:bg-gray-100 hover:text-gray-800 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Top Brand Row */}
        <div className="mb-3.5 sm:mb-4 flex flex-wrap items-center justify-center sm:justify-start gap-2.5 sm:gap-3 pr-8 sm:pr-10">
          <img
            src={OXYGOLD_LOGO_URL}
            alt="OXYGOLD.AI"
            className="h-8 sm:h-10 md:h-11 w-auto object-contain"
          />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5543C8]/20 bg-[#5543C8]/5 px-3 py-1 text-[11px] sm:text-xs md:text-sm font-semibold text-[#5543C8]">
            <ShieldCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            ASKOXY.AI → OXYGOLD.AI
          </span>
        </div>

        {/* Friendly User Communication Banner */}
        <div className="mb-4 sm:mb-5 rounded-xl border border-purple-200/80 bg-purple-50/85 px-3.5 py-2.5 sm:px-4 sm:py-3 text-center sm:text-left text-xs sm:text-sm md:text-[15px] leading-relaxed font-medium text-purple-950">
          {actionNotice}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 items-center gap-4 sm:gap-6 sm:grid-cols-12">
          <div className="order-2 sm:order-1 sm:col-span-7 flex flex-col items-center text-center sm:items-start sm:text-left">
            <h3 className="text-lg sm:text-xl md:text-2xl font-extrabold leading-tight tracking-tight text-[#1a1a1a]">
              {OXYGOLD_COPY.headline}
            </h3>

            <p className="mt-2 sm:mt-2.5 text-xs sm:text-sm md:text-base leading-relaxed font-medium text-[#4c4c4c]">
              {OXYGOLD_COPY.subline}
            </p>

            <div className="mt-3 sm:mt-3.5 inline-flex items-start gap-2 rounded-xl border border-[#E1A517]/35 bg-gradient-to-r from-[#fff8e6] to-[#fdf2f8] px-3 py-2 sm:px-3.5 sm:py-2.5 text-left text-xs sm:text-sm leading-snug font-bold text-[#7c2d12]">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#D71D8E]" />
              <span>{OXYGOLD_COPY.campaignLine}</span>
            </div>
          </div>

          <div className="order-1 sm:order-2 sm:col-span-5 flex items-center justify-center">
            <a
              href={OXYGOLD_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="group block w-full max-w-[220px] sm:max-w-[260px] overflow-hidden rounded-2xl border border-[#5543C8]/15 bg-white shadow-sm"
            >
              <img
                src={OXYGOLD_BANNER_IMAGE_URL}
                alt={OXYGOLD_COPY.headline}
                className="block h-auto max-h-[165px] sm:max-h-none w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </a>
          </div>
        </div>

        {/* Centered Medium-Sized Action Buttons (Responsive across Mobile, Tablet & Desktop) */}
        <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-2.5 sm:gap-3 border-t border-purple-100/80 pt-4 sm:pt-5">
          <a
            href={OXYGOLD_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="inline-flex w-full sm:w-auto sm:min-w-[210px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5543C8] to-[#D71D8E] px-6 py-2.5 text-sm sm:text-base font-bold text-white shadow-md shadow-[#5543C8]/25 transition-all duration-200 hover:scale-[1.02] hover:shadow-lg active:scale-95"
          >
            <span>{OXYGOLD_COPY.buttonText}</span>
            <ArrowRight className="h-4 w-4" />
            <ExternalLink className="h-3.5 w-3.5 opacity-85" />
          </a>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex w-full sm:w-auto sm:min-w-[160px] items-center justify-center rounded-xl border border-gray-300 bg-white px-5 py-2.5 text-xs sm:text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 hover:text-gray-900 cursor-pointer"
          >
            Continue on ASKOXY.AI
          </button>
        </div>
      </div>
    </Modal>
  );
};
