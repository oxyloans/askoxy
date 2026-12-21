import { Fragment, ReactNode, useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { AI_AUTOMATION_BASE_URL, getGoldJobsHeaders } from "../lib/api";
import bannerImg from "./assets/banner.jpg";
import goldImg from "./assets/gold.jpg";
import silverImg from "./assets/silver.jpg";
import {
  cleanUserFriendlyText,
  decodeHtmlEntities,
  DEFAULT_DISCLAIMER,
  formatDate,
  friendlySiteName,
} from "./GoldSilverInsightsPage";
import "./GoldReportDetailPage.css";

const ACCURACY_API_ALL = `${AI_AUTOMATION_BASE_URL}/oxy-gold/accuracy-review/all`;

export interface AccuracyReview {
  id: string | number;
  sessionDate?: string;
  content?: string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
}

const REVIEW_NAV: Record<number, string> = {
  1: "Summary",
  2: "Previous Forecast",
  3: "Actual Prices",
  4: "Forecast vs Actual",
  5: "Key Levels",
  6: "Scorecard",
  7: "Why It Moved",
  8: "Key Lessons",
  9: "Sources",
};

const BRAND_SPLIT_RE = /(\bOXYGold\.ai\b|\bOXYGold\b|\bMCX\b|\bIBJA\b|\bCOMEX\b)/g;
const BRAND_TEST_RE = /^(\bOXYGold\.ai\b|\bOXYGold\b|\bMCX\b|\bIBJA\b|\bCOMEX\b)$/i;

function highlightBrands(text: string, keyPrefix: string): ReactNode {
  const parts = text.split(BRAND_SPLIT_RE);
  if (parts.length === 1) return text;
  return (
    <>
      {parts.map((part, idx) =>
        BRAND_TEST_RE.test(part) ? (
          <strong key={`${keyPrefix}-${idx}`} className="grd-product-name">
            {part}
          </strong>
        ) : (
          <Fragment key={`${keyPrefix}-${idx}`}>{part}</Fragment>
        )
      )}
    </>
  );
}

function renderInlineMarkdown(text: string, keyPrefix = "md"): ReactNode {
  // Parse markdown links [label](url), bare URLs, **bold**, *italic*, and `code` cleanly.
  const cleaned = decodeHtmlEntities(text).replace(/`([^`\n]+)`/g, "$1");
  const tokenRe = /(\[[^\]]+\]\(https?:\/\/[^)\s]+\)|\*\*[^*]+\*\*|\*[^*\n]+\*|https?:\/\/[^\s)<>]+)/g;
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;

  while ((m = tokenRe.exec(cleaned)) !== null) {
    if (m.index > last) {
      out.push(<Fragment key={`${keyPrefix}-t-${k++}`}>{highlightBrands(cleaned.slice(last, m.index), `${keyPrefix}-hb-${k}`)}</Fragment>);
    }
    const tok = m[0];
    if (tok.startsWith("[")) {
      const lm = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(tok);
      if (lm) {
        const label = /^https?:\/\//i.test(lm[1].trim()) ? friendlySiteName(lm[2]) : lm[1].trim();
        out.push(
          <a key={`${keyPrefix}-a-${k++}`} href={lm[2].replace(/[.,;]+$/, "")} target="_blank" rel="noreferrer" className="grd-link">
            {label} ↗
          </a>
        );
      }
    } else if (tok.startsWith("**") && tok.endsWith("**")) {
      const inner = tok.slice(2, -2);
      const badgeCls =
        /breakout confirmed|correct/i.test(inner)
          ? "grd-ar-mark pos"
          : /inconclusive|not verifiable/i.test(inner)
            ? "grd-ar-mark warn"
            : /partially correct|rejected|not tested/i.test(inner)
              ? "grd-ar-mark info"
              : "";
      out.push(
        badgeCls ? (
          <span key={`${keyPrefix}-b-${k++}`} className={badgeCls}>
            {inner}
          </span>
        ) : (
          <strong key={`${keyPrefix}-s-${k++}`}>{highlightBrands(inner, `${keyPrefix}-hs-${k}`)}</strong>
        )
      );
    } else if (tok.startsWith("*") && tok.endsWith("*")) {
      out.push(<em key={`${keyPrefix}-i-${k++}`}>{highlightBrands(tok.slice(1, -1), `${keyPrefix}-hi-${k}`)}</em>);
    } else {
      const url = tok.replace(/[.,;]+$/, "");
      out.push(
        <a key={`${keyPrefix}-u-${k++}`} href={url} target="_blank" rel="noreferrer" className="grd-link">
          {friendlySiteName(url)} ↗
        </a>
      );
    }
    last = m.index + tok.length;
  }

  if (last < cleaned.length) {
    out.push(<Fragment key={`${keyPrefix}-end-${k}`}>{highlightBrands(cleaned.slice(last), `${keyPrefix}-he`)}</Fragment>);
  }
  return out.length ? <>{out}</> : cleaned;
}

interface ReviewSection {
  num: number;
  title: string;
  body: string;
}

function parseReviewSections(raw: string): { intro: string; sections: ReviewSection[] } {
  const lines = raw.replace(/\r/g, "").split("\n");
  const sections: ReviewSection[] = [];
  const introLines: string[] = [];
  let current: { num: number; title: string; lines: string[] } | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^[-*_]{3,}$/.test(trimmed)) continue;
    if (/\b(?:I am not a financial advisor\.|research disclaimer\s*:)/i.test(trimmed)) continue;
    const hMatch = /^#{1,4}\s*(\d{1,2})\.\s+(.+)$/.exec(trimmed);
    if (hMatch) {
      if (current) {
        sections.push({ num: current.num, title: current.title, body: current.lines.join("\n").trim() });
      }
      const cleanTitle = hMatch[2].replace(/[*_`]+/g, "").replace(/:$/, "").trim();
      current = { num: Number(hMatch[1]), title: cleanTitle, lines: [] };
      continue;
    }
    if (current) current.lines.push(line);
    else if (trimmed && !/^#{1,4}\s+/.test(trimmed)) introLines.push(line);
  }
  if (current) {
    sections.push({ num: current.num, title: current.title, body: current.lines.join("\n").trim() });
  }
  return { intro: introLines.join("\n").trim(), sections };
}

function MarkdownTable({ rows }: { rows: string[][] }) {
  if (!rows.length) return null;
  const [head, ...body] = rows;
  return (
    <div className="grd-table-wrap">
      <table className="grd-table">
        <thead>
          <tr>
            {head.map((c, i) => (
              <th key={i}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{renderInlineMarkdown(c, `tbl-${i}-${j}`)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReviewRich({ text }: { text?: string }) {
  if (!text?.trim()) return null;
  const out: ReactNode[] = [];
  let tableRows: string[][] = [];
  let bullets: { ordered: boolean; items: string[] } | null = null;

  const flush = () => {
    if (tableRows.length) {
      out.push(<MarkdownTable key={`t-${out.length}`} rows={tableRows} />);
      tableRows = [];
    }
    if (bullets) {
      const Tag = bullets.ordered ? "ol" : "ul";
      out.push(
        <Tag className="grd-ul" key={`l-${out.length}`}>
          {bullets.items.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item, `li-${out.length}-${idx}`)}</li>
          ))}
        </Tag>
      );
      bullets = null;
    }
  };

  for (const line of text.split("\n")) {
    const t = line.trim();
    if (!t || /^[-*_]{3,}$/.test(t)) {
      flush();
      continue;
    }
    if (/^\|.*\|$/.test(t)) {
      if (bullets) flush();
      if (/^\|[\s:|-]+\|$/.test(t)) continue;
      const cells = t
        .slice(1, -1)
        .split("|")
        .map(c => c.trim());
      tableRows.push(cells);
      continue;
    }
    const ulMatch = /^[-•*]\s+(.*)$/.exec(t);
    const olMatch = /^\d+\.\s+(.*)$/.exec(t);
    if (ulMatch || olMatch) {
      if (tableRows.length) flush();
      const ordered = Boolean(olMatch);
      const item = (ulMatch?.[1] ?? olMatch?.[1] ?? "").trim();
      if (bullets && bullets.ordered !== ordered) flush();
      if (!bullets) bullets = { ordered, items: [] };
      bullets.items.push(item);
      continue;
    }
    flush();
    out.push(
      <p className="grd-p" key={`p-${out.length}`}>
        {renderInlineMarkdown(t, `p-${out.length}`)}
      </p>
    );
  }
  flush();
  return <>{out}</>;
}

function splitReviewMetals(text: string): {
  intro: string;
  gold: string;
  silver: string;
  tail: string;
} | null {
  const lines = text.split("\n");
  let gIdx = -1;
  let sIdx = -1;
  let tailStart = -1;

  for (let i = 0; i < lines.length; i++) {
    const stripped = lines[i].trim().replace(/^[-•*]\s*/, "").replace(/^\*\*/, "");
    if (gIdx < 0 && /^Gold\b(?:\s*(?:—|–|-|:))/i.test(stripped)) {
      gIdx = i;
    } else if (gIdx >= 0 && sIdx < 0 && /^Silver\b(?:\s*(?:—|–|-|:))/i.test(stripped)) {
      sIdx = i;
    } else if (sIdx >= 0 && i > sIdx && /^[-•*]\s+/.test(lines[i].trim())) {
      tailStart = i;
      break;
    }
  }
  if (gIdx < 0 || sIdx < 0) return null;

  return {
    intro: lines.slice(0, gIdx).join("\n").trim(),
    gold: lines[gIdx],
    silver: lines[sIdx],
    tail: tailStart >= 0 ? lines.slice(tailStart).join("\n").trim() : lines.slice(sIdx + 1).join("\n").trim(),
  };
}

function MetalSplitReview({ text }: { text: string }) {
  const split = splitReviewMetals(text);
  if (!split) return <ReviewRich text={text} />;

  const parseMetalLine = (raw: string, fallbackName: string) => {
    const cleanLine = raw.trim().replace(/^[-•*]\s*/, "");
    const m = /^\*\*([^:*]+?)(?:\s*(?:—|–|-|:)\s*([^*:]*))?\*\*\s*(.*)$/.exec(cleanLine);
    if (m) {
      const sub = (m[2] || "").trim();
      const firstPart = m[1].trim();
      const label =
        sub ||
        (firstPart.toLowerCase() !== fallbackName.toLowerCase() ? firstPart : "");
      return {
        label,
        rest: m[3].trim() || cleanLine.replace(/^\*\*[^*]+\*\*\s*/, "").trim(),
      };
    }
    return { label: "", rest: cleanLine };
  };

  const gold = parseMetalLine(split.gold, "Gold");
  const silver = parseMetalLine(split.silver, "Silver");

  return (
    <>
      {split.intro && <ReviewRich text={split.intro} />}
      <div className="grd-duo">
        {[
          { ...gold, isSilver: false },
          { ...silver, isSilver: true },
        ].map((item, idx) => (
          <div className={`grd-metal ${item.isSilver ? "silver" : "gold"}`} key={idx}>
            <div className="grd-metal-head">
              <img src={item.isSilver ? silverImg : goldImg} alt={item.isSilver ? "Silver" : "Gold"} />
              <div>
                <strong>{item.isSilver ? "Silver" : "Gold"}</strong>
                {item.label && <small>{item.label}</small>}
              </div>
            </div>
            <p className="grd-p">{renderInlineMarkdown(item.rest, `metal-${idx}`)}</p>
          </div>
        ))}
      </div>
      {split.tail && <div className="grd-ok"><ReviewRich text={split.tail} /></div>}
    </>
  );
}

function ReviewSectionCard({ section }: { section: ReviewSection }) {
  const [open, setOpen] = useState(true);
  const usesMetalSplit = section.num === 4 || section.num === 5;
  return (
    <section className="grd-section" id={`review-sec-${section.num}`}>
      <button className="grd-section-header" onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <span className="grd-section-num">{section.num}</span>
        <span className="grd-section-title">{section.title}</span>
        <span>{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="grd-section-body">
          {usesMetalSplit ? <MetalSplitReview text={section.body} /> : <ReviewRich text={section.body} />}
        </div>
      )}
    </section>
  );
}

export default function GoldAccuracyReviewDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [review, setReview] = useState<AccuracyReview | null>((location.state as any)?.review ?? null);
  const [loading, setLoading] = useState(!review);
  const [error, setError] = useState("");
  const [activeNav, setActiveNav] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(ACCURACY_API_ALL, { headers: getGoldJobsHeaders(true) });
      if (!res.ok) throw new Error("Could not load the accuracy review right now. Please try again.");
      const body = await res.json();
      const list: AccuracyReview[] = Array.isArray(body) ? body : body.data ?? body.content ?? [];
      const found = list.find(r => String(r.id) === String(id)) ?? list[0] ?? null;
      if (!found) throw new Error("Accuracy review is not available right now.");
      setReview(found);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the accuracy review right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const stateReview = (location.state as any)?.review as AccuracyReview | undefined;
    if (stateReview && String(stateReview.id) === String(id)) {
      setReview(stateReview);
      setLoading(false);
    } else {
      load();
    }
  }, [id, location.state, load]);

  if (loading) return <div className="grd-state">Loading accuracy review…</div>;
  if (error) return <div className="grd-state"><span>{error}</span><button onClick={load}>Retry</button></div>;
  if (!review) return null;

  const { intro, sections } = parseReviewSections(review.content ?? "");
  const leftSections = sections.filter(s => s.num <= 4);
  const rightSections = sections.filter(s => s.num >= 5 && s.num <= 8);
  const bottomSections = sections.filter(s => s.num >= 9);

  const jump = (num: number) => {
    setActiveNav(num);
    document.getElementById(`review-sec-${num}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const discPrefixMatch = /^([^:]+:)\s*([\s\S]*)$/i.exec(DEFAULT_DISCLAIMER);
  const summarySection = sections.find(s => s.num === 1);
  const rawFirstBlock = (intro || summarySection?.body || "")
    .split("\n\n")
    .find(block => block.trim() && !/^\s*\|/.test(block)) ?? "";
  const firstPara = cleanUserFriendlyText(rawFirstBlock);

  return (
    <div className="grd-page">
      <div className="grd-toolbar">
        <button className="grd-back-btn" onClick={() => navigate("/gold-silver-insights")}>
          ← Back to Reports
        </button>
        <div className="grd-toolbar-right">
          <span className="grd-badge solid">Forecast Review</span>
        </div>
      </div>

      <article className="grd-sheet">
        <div className="grd-disclaimer-scroller" role="note" aria-label="Disclaimer scroller">
          <div className="grd-disclaimer-track">
            <span>
              ℹ️ <strong>{discPrefixMatch ? discPrefixMatch[1] : "Disclaimer:"}</strong>{" "}
              {discPrefixMatch ? discPrefixMatch[2] : DEFAULT_DISCLAIMER} &nbsp;&nbsp;&bull;&nbsp;&nbsp;
            </span>
            <span aria-hidden="true">
              ℹ️ <strong>{discPrefixMatch ? discPrefixMatch[1] : "Disclaimer:"}</strong>{" "}
              {discPrefixMatch ? discPrefixMatch[2] : DEFAULT_DISCLAIMER} &nbsp;&nbsp;&bull;&nbsp;&nbsp;
            </span>
          </div>
        </div>

        <div className="grd-hero">
          <div className="grd-hero-media">
            <img className="grd-banner" src={bannerImg} alt="Gold & Silver Forecast Review" />
          </div>
          <header className="grd-head">
            <h1 className="grd-report-title">
              Gold &amp; Silver Forecast Accuracy Review{review.sessionDate ? ` — ${formatDate(review.sessionDate)}` : ""}
            </h1>
            <div className="grd-meta">
              <span className="grd-live">Accuracy Review</span>
              {review.sessionDate && <span>📅 {formatDate(review.sessionDate)}</span>}
            </div>
            <div className="grd-coverage">
              📊 <strong>What's Inside:</strong> Actual prices • Forecast vs results • Key levels • Key lessons • Sources
            </div>
            {firstPara && <p className="grd-p">{firstPara}</p>}
          </header>
        </div>

        {sections.length > 0 && (
          <nav className="grd-nav" aria-label="Review sections">
            {sections.map(s => (
              <button
                key={s.num}
                type="button"
                className={activeNav === s.num ? "active" : ""}
                onClick={() => jump(s.num)}
              >
                {REVIEW_NAV[s.num] ?? s.title}
              </button>
            ))}
          </nav>
        )}

        <div className="grd-columns">
          <div className="grd-col">
            {leftSections.map(s => <ReviewSectionCard key={s.num} section={s} />)}
          </div>
          <div className="grd-col">
            {rightSections.map(s => <ReviewSectionCard key={s.num} section={s} />)}
          </div>
        </div>

        {bottomSections.length > 0 && (
          <div className="grd-columns grd-columns-bottom">
            {bottomSections.map(s => (
              <div className="grd-col" key={s.num} style={{ gridColumn: bottomSections.length === 1 ? "1 / -1" : undefined }}>
                <ReviewSectionCard section={s} />
              </div>
            ))}
          </div>
        )}

        <div className="grd-disclaimer" role="note" aria-label="Disclaimer">
          {discPrefixMatch ? (
            <>
              <strong>{discPrefixMatch[1]}</strong> {discPrefixMatch[2]}
            </>
          ) : (
            DEFAULT_DISCLAIMER
          )}
        </div>
      </article>
    </div>
  );
}
