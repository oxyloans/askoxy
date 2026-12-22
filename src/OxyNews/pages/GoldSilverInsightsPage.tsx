import { Fragment, useCallback, useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AI_AUTOMATION_BASE_URL, getGoldJobsHeaders } from "../lib/api";
import bannerImg from "./assets/banner.jpg";

const PUBLISHED_API_URL = `${AI_AUTOMATION_BASE_URL}/oxy-gold/daily-report/published`;

export interface GoldReport {
  id: string | number;
  title?: string;
  summary?: string;
  htmlContent?: string;
  reportJson?: string;
  reportDate?: string;
  createdAt?: string;
  updatedAt?: string;
  status?: string;
  imageUrl?: string;
  blogUrl?: string;
  blogPostId?: string;
  errorMessage?: string;
  [key: string]: any;
}

export const DEFAULT_DISCLAIMER =
  "Disclaimer: For informational and educational purposes only, not financial advice. Gold and silver price ranges are estimates and may change.";

export const DISCLAIMER_INLINE_RE =
  /(?:[-•*]\s*)?(?:(?:OXYGold\.ai|OXYGold)\s+)?(?:research\s+)?disclaimer\s*:[^\n]*?(?:I am not a financial advisor\.|not a financial advisor\.|before investing\.|may change\.)/gi;

const SOURCE_SITE_NAMES: [RegExp, string][] = [
  [/reuters/i, "Reuters"],
  [/livemint/i, "Livemint"],
  [/ibja/i, "IBJA"],
  [/smifs/i, "SMIFS"],
  [/financial ?express/i, "Financial Express"],
  [/business recorder|brecorder/i, "Business Recorder"],
  [/mcxindia|mcx\b/i, "MCX India"],
  [/kitco/i, "Kitco"],
  [/bloomberg/i, "Bloomberg"],
  [/investing\.com/i, "Investing.com"],
  [/moneycontrol/i, "Moneycontrol"],
  [/economic times|economictimes/i, "Economic Times"],
  [/yahoo/i, "Yahoo Finance"],
  [/tradingview/i, "TradingView"],
  [/bullionvault/i, "BullionVault"],
  [/goldprice/i, "GoldPrice.org"],
  [/goodreturns/i, "Goodreturns"],
  [/world gold council|gold\.org/i, "World Gold Council"],
];

export function friendlySiteName(urlOrDomain: string): string {
  const m = SOURCE_SITE_NAMES.find(([re]) => re.test(urlOrDomain));
  if (m) return m[1];
  const host = urlOrDomain.replace(/^https?:\/\//i, "").replace(/^www\./i, "").split(/[/?#]/)[0];
  const base = host.split(".")[0] || host;
  if (!base) return "Source";
  return base.charAt(0).toUpperCase() + base.slice(1);
}

export function decodeHtmlEntities(text: string): string {
  if (!text) return "";
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&mdash;/gi, "—")
    .replace(/&ndash;/gi, "–")
    .replace(/&hellip;/gi, "…")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCharCode(parseInt(dec, 10)));
}

export function normalizeNextDayForecastLabels(text: string): string {
  return text.replace(/\b(Today)['’]s\s+(forecast)\b/gi, (_, todayWord: string, forecastWord: string) => {
    const isTitleToday = todayWord.charAt(0) === todayWord.charAt(0).toUpperCase();
    const isTitleForecast = forecastWord.charAt(0) === forecastWord.charAt(0).toUpperCase();
    if (isTitleToday && isTitleForecast) return "Next-Day Forecast";
    if (isTitleToday) return "Next-day forecast";
    return isTitleForecast ? "next-Day Forecast" : "next-day forecast";
  });
}

export function cleanUserFriendlyText(raw: string): string {
  if (!raw) return "";
  return normalizeNextDayForecastLabels(
    decodeHtmlEntities(
      raw
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<[^>]+>/g, " ")
    )
      .replace(DISCLAIMER_INLINE_RE, " ")
      .replace(/\b(?:OXYGold\.ai|OXYGold)?\s*(?:research\s+)?disclaimer\s*:[^.\n]*\./gi, " ")
      .replace(/\bI am not a financial advisor\./gi, " ")
      .replace(/\[([^\]]+)\]\(https?:\/\/[^)\s]+\)/g, "$1")
      .replace(/https?:\/\/[^\s)<>]+/gi, " ")
      .replace(/\|[\s:|-]+\|/g, " ")
      .replace(/\|/g, " ")
      .replace(/^#{1,6}\s*/gm, "")
      .replace(/[*_`~]+/g, "")
      .replace(/\bStatus\s*:\s*(?:ACTUAL|REPORTED|LIVE|RECEIVED|DRAFT|VERIFIED|OK|N\/A|PENDING)\b/gi, " ")
      .replace(/\b(?:Live\s+)?research\s+snapshot\s*(?:[:—–-]+\s*|\bfor\s+)?/gi, "")
      .replace(/^for\s+(?=(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|\d))/i, "")
      .replace(/\s+at\s+\d{1,2}:\d{2}(?:\s*(?:AM|PM))?(?:\s*(?:IST|UTC|GMT))?\b/gi, "")
      .replace(/\binternational bullion\b/gi, "global prices")
      .replace(/\bIBJA benchmark\b/gi, "IBJA")
      .replace(/\bfundamental analysis\b/gi, "key drivers")
      .replace(/\btechnical analysis\b/gi, "price levels")
      .replace(/\bnext-day forecast\b/gi, "next-day outlook")
      .replace(/\s+[—–-]\s+[—–-]\s+/g, " — ")
      .replace(/\(\s*\)/g, "")
      .replace(/\boxygold\.ai\b/gi, "OXYGOLD.AI")
      .replace(/\s+/g, " ")
      .trim()
  );
}

export function normalizeDateKey(val: string | null | undefined): string {
  if (!val) return "";
  const trimmed = String(val).trim();
  const iso = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  if (iso) return iso[1];
  const d = new Date(trimmed);
  if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return trimmed;
}

export function renderOxyGoldBrand(text: string): ReactNode {
  if (!text || !/oxygold\.ai/i.test(text)) return text;
  const parts = text.split(/(oxygold\.ai)/gi);
  return (
    <>
      {parts.map((part, idx) =>
        /^oxygold\.ai$/i.test(part) ? (
          <span
            key={idx}
            className="grd-oxygold-brand"
            style={{ fontWeight: 800, letterSpacing: "0.02em" }}
          >
            OXYGOLD.AI
          </span>
        ) : (
          <Fragment key={idx}>{part}</Fragment>
        )
      )}
    </>
  );
}

export function formatDate(val: string | null | undefined): string {
  if (!val) return "";
  const d = new Date(val);
  if (!isNaN(d.getTime())) return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  return val;
}

function SkeletonCard() {
  return (
    <div style={{ background: "#fff", border: "1.5px solid #fde68a", borderRadius: 16, overflow: "hidden" }}>
      <div style={{ height: 6, background: "linear-gradient(90deg,#fde68a,#fef3c7,#fde68a)", backgroundSize: "200% 100%", animation: "gs-skel 1.4s ease-in-out infinite" }} />
      <div style={{ padding: "16px 18px 18px" }}>
        {[80, 100, 60].map((w, i) => (
          <div key={i} style={{ height: 12, width: `${w}%`, background: "#fef3c7", borderRadius: 99, marginBottom: 10, animation: "gs-skel 1.4s ease-in-out infinite" }} />
        ))}
        <div style={{ height: 60, background: "#fef3c7", borderRadius: 8, animation: "gs-skel 1.4s ease-in-out infinite" }} />
      </div>
    </div>
  );
}

function BlogCard({
  report,
  onClick,
}: {
  report: GoldReport;
  onClick: () => void;
}) {
  const dateStr = formatDate(report.reportDate ?? report.createdAt);
  const titleText = cleanUserFriendlyText(report.title || "") || "Daily Gold & Silver Insight";
  const rawSnippet = report.summary || report.htmlContent || "";
  const cleanedSnippet = cleanUserFriendlyText(rawSnippet)
    .replace(/^\d+\.\s*(?:Market Comparison|Prices|Summary)\s*/i, "")
    .trim();
  const snippet = cleanedSnippet.length > 160
    ? cleanedSnippet.slice(0, 160).replace(/\s+\S*$/, "")
    : cleanedSnippet;

  return (
    <div
      onClick={onClick}
      style={{
        background: "#fff", border: "1.5px solid #fde68a", borderRadius: 16,
        overflow: "hidden", boxShadow: "0 2px 12px rgba(180,130,0,.08)",
        transition: "box-shadow .2s, transform .2s", cursor: "pointer",
        display: "flex", flexDirection: "column", height: "100%",
      }}
      onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = "0 8px 32px rgba(180,130,0,.22)"; (e.currentTarget as HTMLDivElement).style.transform = "translateY(-3px)"; }}
      onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = "0 2px 12px rgba(180,130,0,.08)"; (e.currentTarget as HTMLDivElement).style.transform = ""; }}
    >
      <div style={{ height: 6, background: "linear-gradient(90deg,#f59e0b,#fcd34d,#c0a060)" }} />
      <div style={{ position: "relative", height: 140, overflow: "hidden" }}>
        <img
          src={report.imageUrl || bannerImg}
          onError={e => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = bannerImg;
          }}
          alt={titleText}
          style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center", display: "block" }}
        />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,.45) 0%, transparent 60%)" }} />
        <span style={{ position: "absolute", bottom: 8, left: 10, background: "#fef3c7", color: "#92400e", borderRadius: 99, padding: "2px 10px", fontSize: 11, fontWeight: 700 }}>
          Insight
        </span>
        {dateStr && (
          <span style={{ position: "absolute", bottom: 8, right: 10, fontSize: 10, color: "#fff", fontWeight: 600, background: "rgba(0,0,0,.45)", borderRadius: 6, padding: "2px 7px" }}>
            🗓 {dateStr}
          </span>
        )}
      </div>
      <div style={{ padding: "16px 18px 18px", display: "flex", flexDirection: "column", flex: 1 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#1c1917", lineHeight: 1.45, flex: 1 }}>
            {renderOxyGoldBrand(titleText)}
          </h3>
        </div>

        {snippet && (
          <p style={{ margin: 0, fontSize: 12, color: "#78716c", lineHeight: 1.6, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical" as any, overflow: "hidden" }}>
            {renderOxyGoldBrand(snippet)}{cleanedSnippet.length > 160 ? "…" : ""}
          </p>
        )}

        <div style={{ marginTop: "auto", paddingTop: 12, display: "flex", alignItems: "center", justifyContent: "flex-end" }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: "#d97706", display: "flex", alignItems: "center", gap: 4 }}>
            Review Insights →
          </span>
        </div>
      </div>
    </div>
  );
}

export default function GoldSilverInsightsPage() {
  const navigate = useNavigate();
  const [blogs, setBlogs] = useState<GoldReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(PUBLISHED_API_URL, { headers: getGoldJobsHeaders(true) });
      if (!res.ok) throw new Error("Could not load insights right now. Please try again.");
      const body = await res.json();
      const data: GoldReport[] = Array.isArray(body) ? body : body.data ?? body.content ?? body.reports ?? [];
      data.sort((a, b) => (b.reportDate ?? b.createdAt ?? "") > (a.reportDate ?? a.createdAt ?? "") ? 1 : -1);
      setBlogs(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load insights right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const q = search.toLowerCase();
  const shown = q
    ? blogs.filter(r =>
        (r.title ?? "").toLowerCase().includes(q) ||
        (r.summary ?? "").toLowerCase().includes(q) ||
        (r.htmlContent ?? "").toLowerCase().includes(q)
      )
    : blogs;

  return (
    <div style={{ paddingBottom: 60 }}>
      <style>{`@keyframes gs-skel { 0%{background-position:200% 0} 100%{background-position:-200% 0} } .grd-oxygold-brand { color: #4f46e5; font-weight: 800; letter-spacing: 0.02em; } h3 .grd-oxygold-brand { color: #d97706; }`}</style>

      {/* Header */}
      <div style={{ marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 52, height: 52, borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, background: "linear-gradient(135deg,#f59e0b,#fcd34d)", boxShadow: "0 4px 16px rgba(245,158,11,.3)" }}>🥇</div>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "#1c1917" }}>Gold & Silver Insights</h1>
              <p style={{ margin: "3px 0 0", fontSize: 13, color: "#78716c" }}>Daily gold &amp; silver market updates and price outlooks</p>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {!loading && (
              <span style={{ background: "#fef3c7", color: "#b45309", borderRadius: 99, padding: "4px 14px", fontSize: 12, fontWeight: 700 }}>
                {shown.length} {shown.length === 1 ? "insight" : "insights"}
              </span>
            )}
            <button onClick={load} disabled={loading} style={{ display: "flex", alignItems: "center", gap: 6, border: "1.5px solid #fde68a", background: "#fff", color: "#b45309", borderRadius: 10, padding: "7px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
              ↻ {loading ? "Loading…" : "Refresh"}
            </button>
          </div>
        </div>
      </div>

      {/* Search */}
      <div style={{ position: "relative", marginBottom: 24 }}>
        <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", fontSize: 16, color: "#a8a29e" }}>🔍</span>
        <input
          type="search" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search insights…"
          style={{ width: "100%", padding: "10px 14px 10px 38px", border: "1.5px solid #fde68a", borderRadius: 12, fontSize: 14, color: "#1c1917", background: "#fffbeb", outline: "none", boxSizing: "border-box" }}
        />
      </div>

      {error && (
        <div style={{ background: "#fff1f2", border: "1px solid #fecdd3", borderRadius: 12, padding: "14px 16px", color: "#be123c", fontSize: 14, marginBottom: 20 }}>
          ⚠️ {error}
        </div>
      )}

      {loading && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 20 }}>
          {[1,2,3,4,5,6].map(i => <SkeletonCard key={i} />)}
        </div>
      )}

      {!loading && !error && shown.length === 0 && (
        <div style={{ textAlign: "center", padding: "60px 20px" }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🥇</div>
          <p style={{ color: "#a8a29e", fontSize: 15, fontWeight: 600 }}>
            {search ? `No insights for "${search}"` : "No insights available yet."}
          </p>
        </div>
      )}

      {!loading && shown.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 20 }}>
          {shown.map((r, i) => (
            <BlogCard
              key={r.id ?? i}
              report={r}
              onClick={() => navigate(`/gold-silver-insights/${r.id}/blog`, { state: { report: r } })}
            />
          ))}
        </div>
      )}
    </div>
  );
}

