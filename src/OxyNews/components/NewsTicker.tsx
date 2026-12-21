import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import type { NewsFeedItem } from "../types";
import { oxynewsPath } from "../lib/oxynewsLink";
import { isDisplayableArticle } from "./ArticleCard";

const robotCss = `
  .rn-float { animation: rnFloat 2s ease-in-out infinite; }
  .rn-eye { transform-box: fill-box; transform-origin: center; animation: rnBlink 3s infinite; }
  @keyframes rnFloat { 0%, 100% { transform: translateY(2px); } 50% { transform: translateY(-3px); } }
  @keyframes rnBlink { 0%, 92%, 100% { transform: scaleY(1); } 96% { transform: scaleY(0.1); } }
  @media (prefers-reduced-motion: reduce) { .rn-float, .rn-eye { animation: none; } }
`;

function RobotIcon({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 -4 64 72" aria-hidden="true">
      <g className="rn-float">
        <ellipse cx="32" cy="35" rx="25" ry="24" fill="#eceaf8" />
        <rect x="13" y="23" width="38" height="26" rx="13" fill="#1d1838" />
        <ellipse className="rn-eye" cx="24" cy="34" rx="4" ry="5" fill="#7ff0ff" />
        <ellipse className="rn-eye" cx="40" cy="34" rx="4" ry="5" fill="#7ff0ff" />
        <path d="M28 43q4 2.5 8 0" fill="none" stroke="#7ff0ff" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M7 33C7 1 57 1 57 33" fill="none" stroke="#8e6bd1" strokeWidth="5" />
        <ellipse cx="8" cy="38" rx="7" ry="11" fill="#8e6bd1" />
        <ellipse cx="56" cy="38" rx="7" ry="11" fill="#8e6bd1" />
        <path d="M9 47q3 13 19 12" fill="none" stroke="#4a2f80" strokeWidth="2.5" />
        <ellipse cx="30" cy="59" rx="5" ry="3.5" fill="#4a2f80" />
      </g>
    </svg>
  );
}

function RadhaiNewsLabel() {
  return (
    <span title="News analysed by AI" style={{ display: "inline-flex", alignItems: "center", gap: 6, whiteSpace: "nowrap", flexShrink: 0 }}>
      <style>{robotCss}</style>
      <RobotIcon />
      RADHAI NEWS
    </span>
  );
}

function displayTitle(item: NewsFeedItem): string {
  if (item.articleName && item.articleName.trim()) return item.articleName;
  const parts = [item.domain, item.category].filter(
    (v) => v && v.trim() && v !== "General"
  );
  return parts.length > 0 ? parts.join(" — ") : "Untitled";
}

export default function NewsTicker({ className }: { className?: string }) {
  const [items, setItems] = useState<NewsFeedItem[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .getFeed({ sort: "latest", page: 0, size: 12 })
      .then((res) => setItems(res.content.filter(isDisplayableArticle)))
      .catch(() => setItems([]));
  }, []);

  if (items.length === 0) return null;

  // Render the strip twice back to back so the marquee loop is seamless
  // (translateX(-50%) lands exactly on the duplicate's start).
  const strip = [...items, ...items];

  return (
    <div className={className ? className + " bg-royal/95 border-b border-gold/20 overflow-hidden" : "bg-royal/95 border-b border-gold/20 overflow-hidden"}>
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 flex items-stretch">
        <span className="shrink-0 flex items-center gap-1.5 bg-gold text-plum text-xs font-mono font-bold uppercase tracking-wide px-3 py-1.5 z-10 shadow-sm">
          <RadhaiNewsLabel />
        </span>
        <div className="flex-1 overflow-hidden">
          <div
            className="flex w-max animate-ticker py-1.5"
            style={{ animationDuration: "180s" }}
          >
            {strip.map((item, i) => (
              <button
                key={`${item.paperclipId}-${i}`}
                onClick={() => navigate(oxynewsPath(item))}
                className="focus-ring shrink-0 flex items-center gap-3 px-5 text-sm text-paper hover:text-gold transition-colors whitespace-nowrap"
              >
                {item.domain && (
                  <span className="text-[11px] font-mono uppercase text-gold font-bold tracking-wide">
                    {item.domain}
                  </span>
                )}
                <span className="font-semibold text-paper">
                  {displayTitle(item)}
                </span>
                <span className="text-gold/70">•</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}