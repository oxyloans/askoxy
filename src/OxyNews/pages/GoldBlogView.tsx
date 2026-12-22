import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AI_AUTOMATION_BASE_URL,
  getGoldJobsHeaders,
} from "../lib/api";
import bannerImg from "./assets/banner.jpg";
import exploreGoldCoin from "./assets/explore-gold-coin.png";
import exploreSilverCoin from "./assets/explore-silver-coin.png";
import {
  cleanUserFriendlyText,
  decodeHtmlEntities,
  formatDate,
  friendlySiteName,
  renderOxyGoldBrand,
  type GoldReport,
} from "./GoldSilverInsightsPage";
import {
  DEFAULT_DISCLAIMER,
  Forecast,
  normalizeNextDayForecastLabels,
  parseSections,
  Rich,
  Tech,
  TITLES,
} from "./GoldReportDetailPage";
import "./GoldBlog.css";

const PUBLISHED_API_URL = `${AI_AUTOMATION_BASE_URL}/oxy-gold/daily-report/published`;
const REPORT_API_BASE = `${AI_AUTOMATION_BASE_URL}/oxy-gold/daily-report`;

const BLOG_HEADINGS: Record<number, string> = {
  1: "Market Snapshot",
  4: "Why Gold & Silver Moved Today",
  5: "Technical Outlook & Key Levels",
  6: "Gold & Silver Next-Day Forecast",
  9: "Key Takeaways",
  10: "Sources",
};

function getBlogRawContent(report: GoldReport): string {
  let raw = report.htmlContent ?? "";
  if (!raw && report.reportJson) {
    try {
      raw = JSON.parse(report.reportJson)?.reportContent ?? "";
    } catch {
      // ignore invalid JSON
    }
  }
  return raw.replace(/\r/g, "");
}

function estimateReadMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

function formatBlogTitle(rawTitle?: string): string {
  if (!rawTitle) return "Daily Gold & Silver Insight";
  const cleaned = normalizeNextDayForecastLabels(decodeHtmlEntities(rawTitle)).replace(/[*_`#]+/g, "").trim();
  const letters = cleaned.replace(/[^A-Za-z]/g, "");
  const upperCount = cleaned.replace(/[^A-Z]/g, "").length;
  if (letters.length > 10 && upperCount / letters.length > 0.75) {
    const keepUpper = new Set(["AI", "MCX", "IBJA", "US", "RBI", "INR", "USD"]);
    return cleaned
      .toLowerCase()
      .replace(/\b([a-z]{2,})\b/g, (w) => {
        const up = w.toUpperCase();
        if (keepUpper.has(up)) return up;
        return w.charAt(0).toUpperCase() + w.slice(1);
      })
      .replace(/\boxygold\.ai\b/gi, "OXYGOLD.AI");
  }
  return cleaned.replace(/\boxygold\.ai\b/gi, "OXYGOLD.AI");
}

function curateBlogSection(num: number, text: string): string | null {
  let cleaned = text.trim();
  if (!cleaned) return null;

  cleaned = cleaned
    .split("\n")
    .filter(l => {
      const t = l.trim();
      if (/^[-*_]{3,}$/.test(t)) return false;
      if (num !== 10 && /^\s*Source:\s*https?:\/\//i.test(l)) return false;
      if (/^(Data availability:|Verification note:|Contracts used:|Technical readings and pivots below are|All prices are actual reported observations)/i.test(t)) return false;
      return true;
    })
    .join("\n")
    .trim();

  if (num === 1) {
    // Keep only the concise main market price snapshot table (drop redundant footnotes & calculation sub-tables)
    const lines = cleaned.split("\n");
    const kept: string[] = [];
    for (const line of lines) {
      const t = line.trim();
      if (/^(Sources and price basis|Price change calculations)$/i.test(t)) break;
      kept.push(line);
    }
    cleaned = kept.join("\n").trim();
  }

  return cleaned.trim() || null;
}

function extractSourceChips(text: string): { label: string; url: string }[] {
  const chips: { label: string; url: string }[] = [];
  const seen = new Set<string>();
  for (const line of text.split("\n")) {
    const mdMatch = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/i.exec(line);
    const bareMatch = /(https?:\/\/[^\s)<>]+)/i.exec(line);
    const url = (mdMatch?.[2] || bareMatch?.[1] || "").replace(/[.,;]+$/, "");
    if (!url || seen.has(url)) continue;
    seen.add(url);

    let label = (mdMatch?.[1] || "").replace(/[*_`[\]]+/g, "").trim();
    if (!label || /^https?/i.test(label) || label.length > 28) {
      const beforeUrl = /^[-•*\d.\s]*([^:([\n]+?)(?:\s*[:,(]|\s+https?:)/i.exec(line.trim());
      const candidate = (beforeUrl?.[1]?.split(",")[0] || "").replace(/[*_`[\]]+/g, "").trim();
      label = candidate && candidate.length <= 26 && !/^https?/i.test(candidate) && !/^source$/i.test(candidate)
        ? candidate
        : friendlySiteName(url);
    }
    chips.push({ label, url });
  }
  return chips;
}

function GoldSilverCoinsIcon() {
  return (
    <div className="oblog-explore-coins" aria-hidden="true">
      <img src={exploreGoldCoin} alt="" className="oblog-coin-img gold" />
      <img src={exploreSilverCoin} alt="" className="oblog-coin-img silver" />
    </div>
  );
}

export function GoldBlogArticle({
  report,
  backLabel = "← Back to Insights",
  onBackToPreviews,
}: {
  report: GoldReport;
  backLabel?: string;
  onBackToPreviews?: () => void;
}) {
  const content = getBlogRawContent(report);
  const { intro, sectionsByNum, sectionTitlesByNum, cleanRaw } = parseSections(content);

  // Show only the crispest, high-value sections for a fast blog read:
  // Market Snapshot (1), Why Prices Moved (4), Forecast (6, or Technical 5 fallback), Key Takeaways (9), Sources (10)
  const bestOrder = sectionsByNum[6] ? [1, 4, 6, 9, 10] : [1, 4, 5, 9, 10];
  const curatedNums = bestOrder.filter(n => Boolean(curateBlogSection(n, sectionsByNum[n] || "")));

  const curatedBodyText = curatedNums.map(n => curateBlogSection(n, sectionsByNum[n] || "") || "").join("\n");
  const readMins = estimateReadMinutes(curatedBodyText || content || report.summary || "");
  const dateStr = formatDate(report.reportDate ?? report.createdAt);

  const summaryClean = cleanUserFriendlyText((report.summary || "") || intro);
  const verdictLead = cleanUserFriendlyText(
    (sectionsByNum[9] || "")
      .split("\n")
      .find(l => l.trim() && !/^\d+\.\s+/.test(l.trim()))
      ?.trim() || ""
  );
  const standfirst = !summaryClean && verdictLead ? verdictLead : summaryClean || verdictLead;

  const disclaimerText = DEFAULT_DISCLAIMER;
  const discPrefixMatch = /^([^:]+:)\s*([\s\S]*)$/i.exec(disclaimerText);
  const titleText = formatBlogTitle(report.title);

  return (
    <div className="oblog-wrap oblog-article-shell">
      <div className="oblog-topbar">
        {onBackToPreviews ? (
          <button type="button" className="oblog-back-btn" onClick={onBackToPreviews}>
            {backLabel}
          </button>
        ) : (
          <span />
        )}
      </div>

      <article className="oblog-split-card">
        {/* Left Side: Fixed Full Blog Image */}
        <div className="oblog-left-media">
          <div className="oblog-left-top">
            <span className="oblog-cat-pill">OXYGOLD.AI Insights</span>
            <span className="oblog-read-pill">⏱ {readMins} min read</span>
          </div>
          <div className="oblog-left-img-frame">
            <img
              src={report.imageUrl || bannerImg}
              onError={e => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = bannerImg;
              }}
              alt={titleText}
            />
          </div>
          <div className="oblog-left-bottom">
            <span className="oblog-pub-tag">Published</span>
            <p className="oblog-left-caption">{renderOxyGoldBrand(titleText)}</p>
            {dateStr && <div className="oblog-left-date">📅 {dateStr}</div>}
          </div>
        </div>

        {/* Right Side: Scrollable Blog Content Card */}
        <div className="oblog-right-scroll">
          <header className="oblog-header">
            <div className="oblog-kicker-row">
              <span className="oblog-pub-tag">Published</span>
              {dateStr && <span>📅 {dateStr}</span>}
              <span>• ⏱ {readMins} min read</span>
            </div>

            <h1 className="oblog-h1">{renderOxyGoldBrand(titleText)}</h1>

            {standfirst && <p className="oblog-standfirst">{renderOxyGoldBrand(standfirst)}</p>}
          </header>

          <div className="oblog-body">
            <div className="oblog-explore-card">
              <div className="oblog-explore-info">
                <GoldSilverCoinsIcon />
                <div>
                  <span className="oblog-explore-title">Explore Gold &amp; Silver</span>
                  <span className="oblog-explore-sub">
                    Track gold &amp; silver and explore opportunities on <span className="grd-oxygold-brand">OXYGOLD.AI</span>
                  </span>
                </div>
              </div>
              <a
                href="https://www.oxygold.ai/"
                target="_blank"
                rel="noreferrer"
                className="oblog-explore-btn"
              >
                OXYGOLD.AI ↗
              </a>
            </div>

            {curatedNums.length > 0 ? (
              curatedNums.map(num => {
                const text = curateBlogSection(num, sectionsByNum[num] || "");
                if (!text) return null;

                if (num === 10) {
                  const chips = extractSourceChips(text);
                  if (!chips.length) return null;
                  return (
                    <section key={num} className="oblog-chapter">
                      <h2 className="oblog-h2">{BLOG_HEADINGS[10]}</h2>
                      <div className="oblog-sources-chips">
                        {chips.map((c, i) => (
                          <a
                            key={i}
                            href={c.url}
                            target="_blank"
                            rel="noreferrer"
                            className="oblog-source-chip"
                          >
                            {c.label} ↗
                          </a>
                        ))}
                      </div>
                    </section>
                  );
                }

                const Body = num === 5 ? Tech : num === 6 ? Forecast : Rich;
                const heading = BLOG_HEADINGS[num] || sectionTitlesByNum[num] || TITLES[num - 1];
                return (
                  <section
                    key={num}
                    className={`oblog-chapter${num === 1 ? " oblog-snapshot-chapter" : ""}`}
                  >
                    <h2 className="oblog-h2">{heading}</h2>
                    <Body text={text} />
                  </section>
                );
              })
            ) : cleanRaw ? (
              <Rich text={cleanRaw} />
            ) : (
              <Rich text={report.summary} />
            )}
          </div>

          <footer className="oblog-disclaimer" role="note">
            {discPrefixMatch ? (
              <>
                <strong>{discPrefixMatch[1]}</strong> {discPrefixMatch[2]}
              </>
            ) : (
              disclaimerText
            )}
          </footer>
        </div>
      </article>
    </div>
  );
}

export default function GoldBlogPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [report, setReport] = useState<GoldReport | null>((location.state as any)?.report ?? null);
  const [loading, setLoading] = useState(!report);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      let found: GoldReport | null = null;
      const pubRes = await fetch(PUBLISHED_API_URL, { headers: getGoldJobsHeaders(true) }).catch(() => null);
      if (pubRes && pubRes.ok) {
        const pubBody = await pubRes.json();
        const pubList: GoldReport[] = Array.isArray(pubBody) ? pubBody : pubBody.data ?? pubBody.content ?? [];
        found = pubList.find(r => String(r.id) === String(id)) ?? null;
      }
      if (!found) {
        const repRes = await fetch(`${REPORT_API_BASE}/${id}`, { headers: getGoldJobsHeaders(true) });
        if (!repRes.ok) throw new Error("Could not load this insight right now. Please try again.");
        const repBody = await repRes.json();
        found = repBody.data ?? repBody;
      }
      if (!found) throw new Error("This insight is not available right now.");
      setReport(found);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load this insight right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const stateReport = (location.state as any)?.report as GoldReport | undefined;
    if (stateReport && String(stateReport.id) === String(id)) {
      setReport(stateReport);
      setLoading(false);
    } else {
      load();
    }
  }, [id, location.state, load]);

  if (loading) return <div className="grd-state">Loading insight…</div>;
  if (error) return <div className="grd-state"><span>{error}</span><button onClick={load}>Retry</button></div>;
  if (!report) return null;

  return (
    <div style={{ paddingBottom: 60 }}>
      <GoldBlogArticle
        report={report}
        backLabel="← Back to Insights"
        onBackToPreviews={() => navigate("/gold-silver-insights")}
      />
    </div>
  );
}
