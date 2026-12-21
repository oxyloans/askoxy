import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { AI_AUTOMATION_BASE_URL, getGoldJobsHeaders } from "../lib/api";
import type { GoldReport, GoldAccuracyReview } from "./GoldSilverInsightsPage";
import {
  cleanUserFriendlyText,
  decodeHtmlEntities,
  DEFAULT_DISCLAIMER,
  DISCLAIMER_INLINE_RE,
  formatDate,
  friendlySiteName,
  normalizeNextDayForecastLabels,
} from "./GoldSilverInsightsPage";
import bannerImg from "./assets/banner.jpg";
import goldImg from "./assets/gold.jpg";
import silverImg from "./assets/silver.jpg";
import "./GoldReportDetailPage.css";

export { DEFAULT_DISCLAIMER, DISCLAIMER_INLINE_RE, normalizeNextDayForecastLabels };

const API_BASE = `${AI_AUTOMATION_BASE_URL}/oxy-gold/daily-report`;
const ACCURACY_API_ALL = `${AI_AUTOMATION_BASE_URL}/oxy-gold/accuracy-review/all`;

export const TITLES = [
  "Today's Gold & Silver Prices",
  "Global Market Update",
  "India Market Update",
  "Why Prices Moved",
  "Key Price Levels & Trend",
  "Next-Day Price Outlook",
  "3–5 Day Outlook",
  "Previous Forecast vs Actual",
  "Key Takeaways",
  "Sources",
];
const NAV = ["Prices", "Global", "India", "Drivers", "Levels", "Forecast", "3–5 Days", "Accuracy", "Takeaways", "Sources"];

const SOURCE_LINKS: [RegExp, string, string][] = [
  [/reuters/i, "https://www.reuters.com/markets/commodities/", "Reuters"],
  [/livemint|mcx (gold|silver) quote/i, "https://www.livemint.com/market/commodities", "Livemint"],
  [/ibja/i, "https://ibjarates.com/", "IBJA"],
  [/smifs/i, "https://www.smifs.com/", "SMIFS"],
  [/financial ?express/i, "https://www.financialexpress.com/market/commodities/", "Financial Express"],
  [/business recorder|brecorder/i, "https://www.brecorder.com/", "Business Recorder"],
  [/mcxindia|mcx\b/i, "https://www.mcxindia.com/", "MCX India"],
  [/kitco/i, "https://www.kitco.com/", "Kitco"],
  [/bloomberg/i, "https://www.bloomberg.com/markets/commodities", "Bloomberg"],
  [/investing\.com/i, "https://www.investing.com/commodities/gold", "Investing.com"],
  [/moneycontrol/i, "https://www.moneycontrol.com/commodity/", "Moneycontrol"],
  [/economic times|economictimes/i, "https://economictimes.indiatimes.com/markets/commodities", "Economic Times"],
];
const matchSource = (s: string) => SOURCE_LINKS.find(([re]) => re.test(s));
const linkFor = (s: string) => matchSource(s)?.[1];

const Ext = ({ href, children }: { href: string; children: ReactNode }) => (
  <a className="grd-link" href={href} target="_blank" rel="noreferrer">{children}</a>
);

const SITE_NAMES_RE = /\b(Reuters|Livemint|LiveMint|Financial Express|Business Recorder|SMIFS|Bloomberg|Kitco|Investing\.com|Moneycontrol|Economic Times|Yahoo Finance|TradingView)\b/;
const PRODUCT_NAMES_RE = /\b(OXYGold\.ai|OXYGold|ASKOXY\.AI|Digital Gold|Sovereign Gold Bonds?|Gold ETFs?|Silver ETFs?|24K Gold|22K Gold|999 Silver|MCX|IBJA|COMEX|LBMA|SEBI|RBI)\b/;
const INLINE_TOKEN_RE = new RegExp(
  `${SITE_NAMES_RE.source}|${PRODUCT_NAMES_RE.source}`,
  "i"
);

function highlightBrands(chunk: string, keyPrefix: string, fallbackUrl?: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  const re = new RegExp(INLINE_TOKEN_RE.source, "gi");
  while ((m = re.exec(chunk)) !== null) {
    if (m.index > last) parts.push(chunk.slice(last, m.index));
    const token = m[0];
    const isSite = new RegExp(`^(${SITE_NAMES_RE.source})$`, "i").test(token);
    const siteHref = fallbackUrl || matchSource(token)?.[1];
    if (isSite && siteHref) {
      parts.push(
        <Ext key={`${keyPrefix}-${m.index}`} href={siteHref}>
          {token}
        </Ext>
      );
    } else {
      parts.push(
        <span
          key={`${keyPrefix}-${m.index}`}
          className={isSite ? "grd-site-name" : "grd-product-name"}
        >
          {token}
        </span>
      );
    }
    last = re.lastIndex;
  }
  if (last < chunk.length) parts.push(chunk.slice(last));
  return parts;
}

function stripInlineMarkdownNoise(text: string): string {
  return decodeHtmlEntities(text)
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/__([^_\n]+)__/g, "$1")
    .replace(/\*([^*\n]+)\*/g, "$1")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/\bStatus\s*:\s*(?:ACTUAL|REPORTED|LIVE|RECEIVED|DRAFT|VERIFIED|OK|N\/A|PENDING)\b/gi, "")
    .replace(/\s+[—–-]\s*$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function renderRichInline(text: string, fallbackUrl?: string): ReactNode {
  const decoded = stripInlineMarkdownNoise(text);
  // First handle markdown links [Label](https://...) and bare URLs cleanly without showing brackets or raw URLs
  const tokenRe = /(\[[^\]]+\]\(https?:\/\/[^)\s]+\)|https?:\/\/[^\s)<>]+)/gi;
  if (tokenRe.test(decoded)) {
    const out: ReactNode[] = [];
    let last = 0;
    let m: RegExpExecArray | null;
    const re = new RegExp(tokenRe.source, "gi");
    while ((m = re.exec(decoded)) !== null) {
      const before = decoded.slice(last, m.index).replace(/\(\s*$/, "").replace(/[:\s—–-]+$/, "").trim();
      const tok = m[1];
      const mdMatch = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/i.exec(tok);
      if (mdMatch) {
        if (before) out.push(...highlightBrands(decoded.slice(last, m.index), `b-${m.index}`, fallbackUrl));
        const label = mdMatch[1].trim();
        const url = mdMatch[2].replace(/[.,;]+$/, "");
        const displayLabel = /^https?:\/\//i.test(label) ? friendlySiteName(url) : label;
        out.push(<Ext key={`md-${m.index}`} href={url}>{displayLabel}</Ext>);
      } else {
        const rawUrl = tok.replace(/[.,;]+$/, "");
        if (before) {
          const colonIdx = before.lastIndexOf(":");
          if (colonIdx > 0 && colonIdx < before.length - 1) {
            out.push(...highlightBrands(before.slice(0, colonIdx + 1) + " ", `b-${m.index}`));
            out.push(<Ext key={`u-${m.index}`} href={rawUrl}>{before.slice(colonIdx + 1).trim()}</Ext>);
          } else if (before.length <= 50 && !/[,;.]\s/.test(before)) {
            out.push(<Ext key={`u-${m.index}`} href={rawUrl}>{before}</Ext>);
          } else {
            out.push(...highlightBrands(before + " ", `b-${m.index}`));
            out.push(<Ext key={`u-${m.index}`} href={rawUrl}>{friendlySiteName(rawUrl)}</Ext>);
          }
        } else {
          out.push(<Ext key={`u-${m.index}`} href={rawUrl}>{friendlySiteName(rawUrl)}</Ext>);
        }
      }
      last = re.lastIndex;
    }
    if (last < decoded.length) {
      const tail = decoded.slice(last).replace(/^\s*\)/, "");
      if (tail.trim()) out.push(...highlightBrands(tail, "tail", fallbackUrl));
    }
    return <>{out}</>;
  }

  const cleanText = decoded;
  const sideMatch = /^([A-Za-z0-9][A-Za-z0-9 &/().+'-]{1,42})(:|\s+—)(\s+)(.+)$/.exec(cleanText);
  if (sideMatch) {
    const [, label, sep, space, rest] = sideMatch;
    const labelUrl = fallbackUrl || linkFor(label);
    return (
      <>
        {labelUrl && matchSource(label) ? (
          <Ext href={labelUrl}>{label}</Ext>
        ) : (
          <span className="grd-side-head">{label}</span>
        )}
        <span className="grd-side-head">{sep}</span>
        {space}
        {highlightBrands(rest, "rest", fallbackUrl)}
      </>
    );
  }

  if (fallbackUrl && !matchSource(cleanText)) {
    return <Ext href={fallbackUrl}>{cleanText}</Ext>;
  }

  return <>{highlightBrands(cleanText, "txt", fallbackUrl)}</>;
}

const DISCLAIMER_LINE_RE = /^(?:[-•*]\s*)?(?:(?:OXYGold\.ai|OXYGold)\s+)?(?:research\s+)?disclaimer\s*:?/i;
const DISCLAIMER_BODY_RE =
  /(?:this report is for education and market information.*(?:financial advisor|guaranteed returns)|^for information only\.\s*not investment advice|^i am not a financial advisor\.?$)/i;

function htmlToStructuredText(html: string): string {
  if (typeof DOMParser === "undefined") {
    return html.replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<[^>]+>/g, "\n");
  }
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("style, script, noscript").forEach(el => el.remove());

  const walk = (node: Node): string => {
    if (node.nodeType === 3) {
      return (node.textContent || "").replace(/\s+/g, " ");
    }
    if (node.nodeType !== 1) return "";
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === "br") return "\n";
    if (tag === "table") {
      const rows = Array.from(el.querySelectorAll("tr"))
        .map(tr =>
          Array.from(tr.querySelectorAll("th, td"))
            .map(cell => (cell.textContent || "").replace(/\s+/g, " ").trim())
            .join("\t")
        )
        .filter(Boolean);
      return `\n${rows.join("\n")}\n`;
    }
    if (tag === "a") {
      const label = (el.textContent || "").replace(/\s+/g, " ").trim();
      const href = el.getAttribute("href") || "";
      if (href && /^https?:\/\//i.test(href) && label) {
        return `${label} (${href})`;
      }
      return label;
    }

    const inner = Array.from(el.childNodes).map(walk).join("");
    if (tag === "li") {
      const line = inner.replace(/\s*\n\s*/g, " ").trim();
      return line ? `\n- ${line}\n` : "";
    }
    if (/^(h[1-6]|p|div|section|article|header|footer|blockquote|tr|ul|ol)$/.test(tag)) {
      const trimmed = inner.trim();
      return trimmed ? `\n${trimmed}\n` : "";
    }
    return inner;
  };

  return walk(doc.body)
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const SECTION_TITLE_PATTERNS: [number, RegExp][] = [
  [1, /^(?:Prices|(?:Today'?s\s+)?(?:Gold\s*(?:&|and)\s*Silver\s+)?Market\s+Comparison)$/i],
  [2, /^International\s+(?:Bullion\s+|Gold\s*(?:&|and)\s*Silver\s+)?Market\s+Analysis/i],
  [3, /^Indian\s+(?:Bullion\s+|MCX\s+|Gold\s*(?:&|and)\s*Silver\s+)?Market\s+Analysis/i],
  [4, /^(?:Why\s+prices\s+moved|Fundamental\s+Analysis)/i],
  [5, /^(?:Trend\s+and\s+levels|Technical\s+Analysis)/i],
  [6, /^(?:Outlook|(?:OXYGold\s+)?Forecast(?:\s*(?:—|–|-|:)?\s*Next\s+Trading\s+Day)?)/i],
  [7, /^(?:Three[\s-]+to[\s-]+Five|3[\s-]+to[\s-]+5)[\s-]+Session\s+Outlook/i],
  [8, /^(?:What\s+changed\s+since\s+the\s+previous\s+report|Forecast\s+vs\.?\s*Actual\s+Performance)/i],
  [9, /^(?:Watch\s+in\s+the\s+next|(?:Today'?s\s+)?Final\s+(?:OXYGold\s+)?Assessment)/i],
  [10, /^(?:Sources|(?:Original\s+)?Sources\s*(?:&|and)?\s*Verification)/i],
];

const NOISY_META_LINE_RE =
  /^(?:Contracts used:|Data availability:|Technical readings and pivots below are|All prices are actual reported observations|Verification note:|Note:\s*(?:All|Prices reflect latest|Data (?:was )?captured)|---+|___+|\*\*\*+)$/i;

function normalizeMarkdownText(raw: string): string {
  const rawLines = normalizeNextDayForecastLabels(decodeHtmlEntities(raw)).split("\n");
  // First merge split number-only lines ("1" or "1." followed by a title line)
  const mergedLines: string[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    const trimmed = rawLines[i].trim();
    const numOnly = /^(?:#{1,4}\s*)?(?:\*\*|__)?(\d{1,2})\.?(?:\*\*|__)?$/.exec(trimmed);
    if (numOnly && Number(numOnly[1]) >= 1 && Number(numOnly[1]) <= 10) {
      let j = i + 1;
      while (j < rawLines.length && !rawLines[j].trim()) j++;
      if (j < rawLines.length) {
        const nextLine = rawLines[j].trim().replace(/^\*\*|\*\*$/g, "");
        mergedLines.push(`${numOnly[1]}. ${nextLine}`);
        i = j;
        continue;
      }
    }
    mergedLines.push(rawLines[i]);
  }

  const out: string[] = [];
  for (let i = 0; i < mergedLines.length; i++) {
    const trimmed = mergedLines[i].trim();
    if (/^[-*_]{3,}$/.test(trimmed)) continue;
    if (NOISY_META_LINE_RE.test(trimmed)) continue;
    // Convert markdown pipe tables into tab-delimited lines
    if (/^\|.*\|$/.test(trimmed)) {
      if (/^\|[\s:|-]+\|$/.test(trimmed)) continue;
      const cells = trimmed
        .slice(1, -1)
        .split("|")
        .map(c => c.replace(/\*\*|__|`/g, "").trim());
      out.push(cells.join("\t"));
      continue;
    }
    // Strip markdown heading/bold/emoji wrappers around numbered section headings (1..10)
    const cleanedHeading = trimmed
      .replace(/^(?:#{1,4}\s*)/, "")
      .replace(/^(?:[\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF])\s*/, "")
      .replace(/\*\*|__/g, "")
      .trim();
    const secMatch = /^(?:Section\s+)?(\d{1,2})(?:\s*[.):-]|\s+)(?=[A-Z])(.+)$/.exec(cleanedHeading);
    if (secMatch && Number(secMatch[1]) >= 1 && Number(secMatch[1]) <= 10) {
      out.push(`${secMatch[1]}. ${secMatch[2].trim()}`);
      continue;
    }
    // Match unnumbered standard section titles
    const matchedTitle = SECTION_TITLE_PATTERNS.find(([, re]) => re.test(cleanedHeading));
    if (matchedTitle && cleanedHeading.length < 90) {
      out.push(`${matchedTitle[0]}. ${cleanedHeading}`);
      continue;
    }
    // Strip markdown heading prefix (#) on subheadings and clean inline bold/code markers
    const deHeaded = /^#{1,6}\s+(.+)$/.exec(mergedLines[i].trim())?.[1] ?? mergedLines[i];
    out.push(deHeaded.replace(/\*\*([^*\n]+)\*\*/g, "$1").replace(/__([^_\n]+)__/g, "$1").replace(/`([^`\n]+)`/g, "$1"));
  }
  return out.join("\n");
}

export function parseSections(raw: string) {
  const normalizedInput = /^\s*</.test(raw) ? htmlToStructuredText(raw) : raw;
  const normalized = normalizeMarkdownText(normalizedInput);

  let disclaimer = "";
  const strippedInline = normalized.replace(DISCLAIMER_INLINE_RE, (match) => {
    const cleaned = match.replace(/^[-•*\s]+/, "").trim();
    if (!disclaimer && cleaned) disclaimer = cleaned;
    return "";
  });

  const keptLines: string[] = [];
  for (const line of strippedInline.split("\n")) {
    const trimmed = line.trim();
    if (DISCLAIMER_LINE_RE.test(trimmed) || DISCLAIMER_BODY_RE.test(trimmed)) {
      const cleaned = trimmed.replace(/^[-•*]\s*/, "");
      if (!disclaimer && /education and market information/i.test(cleaned)) {
        disclaimer = cleaned;
      }
      continue;
    }
    keptLines.push(line);
  }
  const cleanRaw = keptLines.join("\n").trim();

  // Match all present numbered sections 1..10 without aborting if one number is missing
  const found: { num: number; at: number; title: string }[] = [];
  let searchFrom = 0;
  for (let n = 1; n <= 10; n++) {
    const m = new RegExp(`(?:^|\\n)([ \\t\\n]*)(${n}\\.\\s+([^\\n]+))`).exec(cleanRaw.slice(searchFrom));
    if (!m) continue;
    const at = searchFrom + m.index + (m[0].startsWith("\n") ? 1 : 0) + m[1].length;
    found.push({ num: n, at, title: m[3].trim() });
    searchFrom = at + 3;
  }

  const sectionsByNum: Record<number, string> = {};
  const sectionTitlesByNum: Record<number, string> = {};
  for (let i = 0; i < found.length; i++) {
    const start = found[i].at;
    const end = found[i + 1]?.at ?? cleanRaw.length;
    sectionsByNum[found[i].num] = cleanRaw.slice(start, end).split("\n").slice(1).join("\n").trim();
    sectionTitlesByNum[found[i].num] = found[i].title;
  }

  // If Prices (section 1) has a table with International & Indian rows and sections 2/3 were omitted,
  // derive International (2) and Indian (3) media blocks so all reports render uniform Gold/Silver cards.
  if (sectionsByNum[1] && (!sectionsByNum[2] || !sectionsByNum[3])) {
    const s1Lines = sectionsByNum[1].split("\n");
    const tableRows = s1Lines.filter(l => l.includes("\t")).map(l => l.split("\t").map(c => c.trim()));
    if (tableRows.length > 1) {
      const dataRows = tableRows.slice(1);
      const formatRowLine = (r: string[]) => {
        const [label = "", price = "", src = "", status = ""] = r;
        const friendlyStatus = /^(actual|reported|live|ok|verified|n\/a|pending|received|draft)$/i.test(status.trim())
          ? ""
          : status.trim();
        const parts = [price, src ? `Source: ${src}` : "", friendlyStatus].filter(Boolean);
        return parts.length ? `${label}: ${parts.join(" — ")}` : label;
      };

      if (!sectionsByNum[2]) {
        const intlGold = dataRows.filter(r => /international/i.test(r[0] || "") && /gold/i.test(r[0] || ""));
        const intlSilver = dataRows.filter(r => /international/i.test(r[0] || "") && /silver/i.test(r[0] || ""));
        if (intlGold.length && intlSilver.length) {
          sectionsByNum[2] = [
            "International Gold — Spot Market",
            ...intlGold.map(r => `- ${formatRowLine(r)}`),
            "",
            "International Silver — Spot Market",
            ...intlSilver.map(r => `- ${formatRowLine(r)}`),
          ].join("\n");
        }
      }

      if (!sectionsByNum[3]) {
        const indGold = dataRows.filter(r => /(mcx|ibja|hyderabad|india)/i.test(r[0] || "") && /gold/i.test(r[0] || ""));
        const indSilver = dataRows.filter(r => /(mcx|ibja|hyderabad|india)/i.test(r[0] || "") && /silver/i.test(r[0] || ""));
        const ibjaNote = s1Lines.find(l => /ibja.*gst|gst.*ibja/i.test(l) && !l.includes("\t"));
        if (indGold.length && indSilver.length) {
          sectionsByNum[3] = [
            "Indian Gold (MCX / IBJA / Hyderabad)",
            ...indGold.map(r => `- ${formatRowLine(r)}`),
            "",
            "Indian Silver (MCX / IBJA / Hyderabad)",
            ...indSilver.map(r => `- ${formatRowLine(r)}`),
            ...(ibjaNote ? ["", ibjaNote.trim()] : []),
          ].join("\n");
        }
      }
    }
  }

  const presentNums = Array.from({ length: 10 }, (_, idx) => idx + 1).filter(n => Boolean(sectionsByNum[n]));

  return {
    intro: found.length ? cleanRaw.slice(0, found[0].at).trim() : "",
    presentNums,
    sectionsByNum,
    sectionTitlesByNum,
    disclaimer,
    cleanRaw,
  };
}

const isDomain = (t: string) => /^[a-z0-9-]+\.com(\+\d+)?$/i.test(t);
const isHeading = (t: string) =>
  t.length < 70 && !/[.₹$]/.test(t.replace(/vs\./g, "")) && !/^(View|Source:)/.test(t);

function Table({ rows }: { rows: string[][] }) {
  const [head, ...body] = rows;
  return (
    <div className="grd-table-wrap">
      <table className="grd-table">
        <thead><tr>{head.map((c, i) => <th key={i}>{cleanUserFriendlyText(c)}</th>)}</tr></thead>
        <tbody>
          {body.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className={/^\+|increase|higher/i.test(c) ? "td-pos" : ""}>
                  {renderRichInline(c)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Rich({ text }: { text?: string }) {
  if (!text?.trim()) return null;
  const out: ReactNode[] = [];
  let rows: string[][] = [];
  let bullets: string[] = [];
  const flush = () => {
    if (rows.length) out.push(<Table key={out.length} rows={rows} />);
    if (bullets.length)
      out.push(
        <ul className="grd-ul" key={out.length}>
          {bullets.map((b, i) => {
            const url = linkFor(b);
            return <li key={i}>{renderRichInline(b, url)}</li>;
          })}
        </ul>
      );
    rows = [];
    bullets = [];
  };
  for (const line of text.split("\n")) {
    const t = line.trim();
    if (!t) { flush(); continue; }
    if (line.includes("\t")) { if (bullets.length) flush(); rows.push(t.split("\t")); continue; }
    const bullet = /^(-|•|\d+\.)\s+(.*)/.exec(t);
    if (bullet) { if (rows.length) flush(); bullets.push(bullet[2]); continue; }
    flush();
    const key = out.length;
    if (isDomain(t)) {
      const d = t.split("+")[0];
      out.push(<p className="grd-src" key={key}>Source: <Ext href={`https://${d}`}>{friendlySiteName(d)}</Ext></p>);
    } else if (/^View /i.test(t)) {
      const cleanName = t.replace(/^View\s+/i, "").trim();
      const href = linkFor(t);
      if (href) {
        out.push(<p className="grd-src" key={key}><Ext href={href}>{cleanName || t}</Ext></p>);
      } else if (cleanName) {
        out.push(<p className="grd-p" key={key}>{cleanName}</p>);
      }
    } else if (isHeading(t)) {
      out.push(<h3 className="grd-sub-h" key={key}>{t}</h3>);
    } else {
      out.push(<p className="grd-p" key={key}>{renderRichInline(t)}</p>);
    }
  }
  flush();
  return <>{out}</>;
}

/** Splits a section into intro, Gold block, Silver block and trailing text. */
function splitMetals(text: string, tailStart?: RegExp) {
  const g = text.search(/^(?:[-•*]\s*)?(?:🥇\s*|🪙\s*)?(?:International\s+|Indian\s+|MCX\s+|Spot\s+)?Gold(?:\s*(?:—|–|-|:|\(|,)|$)/im);
  const s = text.search(/^(?:[-•*]\s*)?(?:🥈\s*|🪙\s*)?(?:International\s+|Indian\s+|MCX\s+|Spot\s+)?Silver(?:\s*(?:—|–|-|:|\(|,)|$)/im);
  if (g < 0 || s < g) return null;
  let silver = text.slice(s);
  let tail = "";
  const t = tailStart ? silver.search(tailStart) : -1;
  if (t >= 0) { tail = silver.slice(t); silver = silver.slice(0, t); }
  return { intro: text.slice(0, g), gold: text.slice(g, s), silver, tail };
}

const clean = (block: string) => block.split("\n").map(l => l.trim()).filter(Boolean);

export function Media({ text }: { text: string }) {
  const p = splitMetals(text, /^(?:The\s+)?IBJA/im);
  if (!p) return <Rich text={text} />;
  return (
    <>
      {p.intro.trim() && <Rich text={p.intro} />}
      {[p.gold, p.silver].map((block, i) => {
        const [rawTitle = "", ...rest] = clean(block);
        const title = rawTitle.replace(/^[-•*]\s*/, "");
        return (
          <div className="grd-media-item" key={i}>
            <img className="grd-media-thumb" src={i ? silverImg : goldImg} alt="" />
            <div className="grd-media-body">
              <h3 className={`grd-media-title ${i ? "silver" : "gold"}`}>{title}</h3>
              <Rich text={rest.join("\n\n")} />
            </div>
          </div>
        );
      })}
      {p.tail && <div className="grd-ok"><Rich text={p.tail} /></div>}
    </>
  );
}

export function Tech({ text }: { text: string }) {
  const p = splitMetals(text);
  if (!p) return <Rich text={text} />;
  return (
    <>
      <Rich text={p.intro} />
      <div className="grd-duo">
        {[p.gold, p.silver].map((block, i) => {
          const lines = block.split("\n").map(l => l.replace(/^[-•*]\s*/, ""));
          const rows = lines.filter(l => l.includes("\t")).map(l => l.split("\t"));
          const rest = lines.slice(1).filter(l => !l.includes("\t")).map(l => l.trim()).filter(Boolean);
          let headTitle = lines[0]?.trim() ?? "";
          let [badge, close, ...notes] = rest;

          // Handle single-line bullets like "Gold — Neutral short term. Rest of details..."
          if (!badge && !rows.length && !notes.length) {
            const inlineMatch = /^([^—–:\-]+?)\s*(?:—|–|-|:)\s*([^.]+)\.\s*(.*)$/.exec(headTitle);
            if (inlineMatch) {
              headTitle = inlineMatch[1].trim();
              badge = inlineMatch[2].trim();
              if (inlineMatch[3].trim()) {
                notes = [inlineMatch[3].trim()];
              }
            }
          }

          return (
            <div className={`grd-metal ${i ? "silver" : "gold"}`} key={i}>
              <div className="grd-metal-head">
                <img src={i ? silverImg : goldImg} alt="" />
                <div>
                  <strong>{headTitle}</strong>
                  {badge && <span className="grd-badge">{badge}</span>}
                  {close && <small>{close}</small>}
                </div>
              </div>
              {rows.length > 1 && <Table rows={rows} />}
              <Rich text={notes.join("\n")} />
            </div>
          );
        })}
      </div>
    </>
  );
}

export function Forecast({ text }: { text: string }) {
  const p = splitMetals(text, /^(?:These are conditional|Conditional\s+scenarios)/im);
  if (!p) return <Rich text={text} />;
  return (
    <>
      <Rich text={p.intro} />
      <div className="grd-duo">
        {[p.gold, p.silver].map((block, i) => {
          const parts = clean(block).map(l => l.replace(/^[-•*]\s*/, ""));
          const isHorizonList = parts.length > 0 && /^(Gold|Silver),\s*\d+\s*(months?|days?|weeks?):/i.test(parts[0]);
          if (isHorizonList) {
            const label = i ? "Silver" : "Gold";
            return (
              <div className={`grd-metal ${i ? "silver" : "gold"} center`} key={i}>
                <div className="grd-metal-head">
                  <img src={i ? silverImg : goldImg} alt="" />
                  <div>
                    <strong>{label}</strong>
                    <span className="grd-badge solid">Scenario Outlook</span>
                  </div>
                </div>
                <ul className="grd-ul">
                  {parts.map((b, j) => (
                    <li key={j}>{renderRichInline(b.replace(/^(Gold|Silver),\s*/i, ""))}</li>
                  ))}
                </ul>
              </div>
            );
          }

          const title = parts[0] ?? "";
          let badge = parts[1] ?? "";
          let range = parts[2] ?? "";
          let sub = parts[3] ?? "";
          let rest = parts.slice(4);
          if (badge && /[₹$\d]/.test(badge) && !range.match(/[₹$]/)) {
            rest = [parts[2], parts[3], ...parts.slice(4)].filter(Boolean);
            range = badge;
            badge = "Forecast";
            sub = "";
          }
          return (
            <div className={`grd-metal ${i ? "silver" : "gold"} center`} key={i}>
              <div className="grd-metal-head">
                <img src={i ? silverImg : goldImg} alt="" />
                <div>
                  <strong>{title}</strong>
                  {badge && <span className="grd-badge solid">{badge}</span>}
                </div>
              </div>
              {range && <div className="grd-range">{range}</div>}
              {sub && <small>{sub}</small>}
              {rest.length > 0 && (
                <ul className="grd-ul">
                  {rest.map((b, j) => <li key={j}>{renderRichInline(b.replace(/^[-•]\s*/, ""))}</li>)}
                </ul>
              )}
            </div>
          );
        })}
      </div>
      <Rich text={p.tail} />
    </>
  );
}

function Section({ num, title, idPrefix = "section", children }: { num: number; title?: string; idPrefix?: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <section className="grd-section" id={`${idPrefix}-${num}`} style={{ order: num }}>
      <button className="grd-section-header" onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <span className="grd-section-num">{num}</span>
        <span className="grd-section-title">{title || TITLES[num - 1]}</span>
        <span>{open ? "−" : "+"}</span>
      </button>
      {open && <div className="grd-section-body">{children}</div>}
    </section>
  );
}

export function GoldReportArticle({
  report,
  idPrefix = "section",
}: {
  report: GoldReport;
  idPrefix?: string;
}) {
  const [activeNav, setActiveNav] = useState<number | null>(null);

  let rawContent = report.htmlContent ?? "";
  if (!rawContent && report.reportJson) {
    try {
      rawContent = JSON.parse(report.reportJson)?.reportContent ?? "";
    } catch {
      // ignore invalid reportJson
    }
  }
  const content = rawContent.replace(/\r/g, "");
  const { intro, presentNums, sectionsByNum, sectionTitlesByNum, cleanRaw } = parseSections(content);
  const disclaimerText = DEFAULT_DISCLAIMER;
  const discPrefixMatch = /^([^:]+:)\s*([\s\S]*)$/i.exec(disclaimerText);
  const reportTitle = cleanUserFriendlyText(report.title || "") || "Daily Gold & Silver Market Report";
  const heroSummary = cleanUserFriendlyText((report.summary || "") || intro);

  const jump = (n: number) => {
    setActiveNav(n);
    document.getElementById(`${idPrefix}-${n}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const section = (n: number) => {
    const text = sectionsByNum[n];
    if (!text) return null;
    const Body = n === 2 || n === 3 ? Media : n === 5 ? Tech : n === 6 ? Forecast : Rich;
    return (
      <Section num={n} title={TITLES[n - 1] || sectionTitlesByNum[n]} idPrefix={idPrefix}>
        <Body text={text} />
      </Section>
    );
  };

  return (
    <article className="grd-sheet">
      <div className="grd-disclaimer-scroller" role="note" aria-label="Disclaimer scroller">
        <div className="grd-disclaimer-track">
          <span>
            ℹ️ <strong>{discPrefixMatch ? discPrefixMatch[1] : "Disclaimer:"}</strong>{" "}
            {discPrefixMatch ? discPrefixMatch[2] : disclaimerText} &nbsp;&nbsp;&bull;&nbsp;&nbsp;
          </span>
          <span aria-hidden="true">
            ℹ️ <strong>{discPrefixMatch ? discPrefixMatch[1] : "Disclaimer:"}</strong>{" "}
            {discPrefixMatch ? discPrefixMatch[2] : disclaimerText} &nbsp;&nbsp;&bull;&nbsp;&nbsp;
          </span>
        </div>
      </div>

      <div className="grd-hero">
        <div className="grd-hero-media">
          <img
            className="grd-banner"
            src={bannerImg}
            alt={reportTitle}
          />
        </div>
        <header className="grd-head">
          <h1 className="grd-report-title">{reportTitle}</h1>
          <div className="grd-meta">
            <span className="grd-live">Daily Market Report</span>
            <span>📅 {formatDate(report.reportDate ?? report.createdAt)}</span>
          </div>
          <div className="grd-coverage">
            🎯 <strong>What's Inside:</strong> Global prices • India (MCX &amp; IBJA) • Key drivers • Price levels • Next-day outlook
          </div>
          {heroSummary && <p className="grd-p">{heroSummary}</p>}
        </header>
      </div>

      {presentNums.length > 0 && (
        <nav className="grd-nav" aria-label="Report sections">
          {presentNums.map((num) => (
            <button
              key={num}
              type="button"
              className={activeNav === num ? "active" : ""}
              onClick={() => jump(num)}
            >
              {NAV[num - 1] ?? `Section ${num}`}
            </button>
          ))}
        </nav>
      )}

      {presentNums.length > 0 ? (
        <>
          <div className="grd-columns">
            <div className="grd-col">{section(1)}{section(2)}{section(3)}{section(4)}</div>
            <div className="grd-col">{section(5)}{section(6)}{section(7)}{section(8)}</div>
          </div>
          {(sectionsByNum[9] || sectionsByNum[10]) && (
            <div className="grd-columns grd-columns-bottom">
              <div className="grd-col">{section(9)}</div>
              <div className="grd-col">{section(10)}</div>
            </div>
          )}
        </>
      ) : cleanRaw ? (
        <Rich text={cleanRaw} />
      ) : /^\s*</.test(content) ? (
        <iframe className="grd-frame" title="Report" sandbox="allow-popups" srcDoc={content} />
      ) : (
        <Rich text={report.summary} />
      )}

      <div className="grd-disclaimer" role="note" aria-label="Disclaimer">
        {discPrefixMatch ? (
          <>
            <strong>{discPrefixMatch[1]}</strong> {discPrefixMatch[2]}
          </>
        ) : (
          disclaimerText
        )}
      </div>
    </article>
  );
}

export default function GoldReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [report, setReport] = useState<GoldReport | null>((location.state as any)?.report ?? null);
  const [matchedReview, setMatchedReview] = useState<GoldAccuracyReview | null>((location.state as any)?.matchedReview ?? null);
  const [loading, setLoading] = useState(!report);
  const [error, setError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [publishMsg, setPublishMsg] = useState("");

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/${id}`, { headers: getGoldJobsHeaders(true) });
      if (!res.ok) throw new Error("Could not load this report right now. Please try again.");
      const body = await res.json();
      setReport(body.data ?? body);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load this report right now. Please try again.");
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

  useEffect(() => {
    const stateRev = (location.state as any)?.matchedReview as GoldAccuracyReview | undefined;
    if (stateRev) {
      setMatchedReview(stateRev);
      return;
    }
    const targetDate = report?.reportDate;
    if (!targetDate) return;
    let cancelled = false;
    fetch(ACCURACY_API_ALL, { headers: getGoldJobsHeaders(true) })
      .then(r => (r.ok ? r.json() : null))
      .then(body => {
        if (cancelled || !body) return;
        const list: GoldAccuracyReview[] = Array.isArray(body) ? body : body.data ?? body.content ?? [];
        const match = list.find(rv => rv.sessionDate === targetDate) ?? null;
        if (match) setMatchedReview(match);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [report?.reportDate, location.state]);

  const publish = async () => {
    if (!report?.id) return;
    setPublishing(true);
    setPublishMsg("");
    try {
      const res = await fetch(`${API_BASE}/${report.id}/publish`, {
        method: "POST",
        headers: getGoldJobsHeaders(false),
      });
      if (!res.ok) throw new Error("Could not publish right now. Please try again.");
      let updated: any = null;
      try {
        const body = await res.json();
        updated = body?.data ?? body;
      } catch {
        // non-JSON response body
      }
      setPublishMsg("Published");
      setReport(r =>
        r
          ? {
              ...r,
              status: updated?.status || "PUBLISHED",
              blogUrl: updated?.blogUrl || r.blogUrl,
              blogPostId: updated?.blogPostId || r.blogPostId,
            }
          : r
      );
    } catch (e) {
      setPublishMsg(e instanceof Error ? e.message : "Publish failed");
    } finally {
      setPublishing(false);
    }
  };

  if (loading) return <div className="grd-state">Loading report…</div>;
  if (error) return <div className="grd-state"><span>{error}</span><button onClick={load}>Retry</button></div>;
  if (!report) return null;

  const published = report.status?.toUpperCase() === "PUBLISHED";
  return (
    <div className="grd-page">
      <div className="grd-toolbar">
        <button className="grd-back-btn" onClick={() => navigate("/gold-silver-insights")}>
          ← Back to Reports
        </button>
        <div className="grd-toolbar-right">
          {publishMsg && <span className="grd-publish-msg">{publishMsg}</span>}
          {published
            ? <span className="grd-badge">Published</span>
            : <button className="grd-publish-btn" onClick={publish} disabled={publishing}>{publishing ? "Publishing…" : "Publish Blog"}</button>}
          {(published || Boolean(report.blogUrl)) && (
            <button
              type="button"
              className="grd-blog-btn"
              onClick={() => navigate(`/gold-silver-insights/${report.id}/blog`, { state: { report, matchedReview } })}
            >
              🌐 View Blog
            </button>
          )}
          {matchedReview && (
            <button
              type="button"
              className="grd-back-btn"
              onClick={() => navigate(`/gold-silver-insights/accuracy-review/${matchedReview.id}`, { state: { review: matchedReview } })}
            >
              📊 Accuracy Review →
            </button>
          )}
        </div>
      </div>

      <GoldReportArticle report={report} />
    </div>
  );
}