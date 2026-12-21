import { AI_AUTOMATION_BASE_URL, getGoldJobsHeaders } from "../lib/api";

export const JOBS_API_BASE = `${AI_AUTOMATION_BASE_URL}/jobs`;
export { getGoldJobsHeaders };
export const JOBS_LATEST_API = (limit = 20) => `${JOBS_API_BASE}/latest?limit=${limit}`;
export const JOBS_FRESHERS_API = `${JOBS_API_BASE}/freshers`;
export const JOBS_SEARCH_API = (keyword?: string, location?: string) => {
  const qs = new URLSearchParams();
  if (keyword?.trim()) qs.set("keyword", keyword.trim());
  if (location?.trim()) qs.set("location", location.trim());
  const query = qs.toString();
  return query ? `${JOBS_API_BASE}?${query}` : JOBS_API_BASE;
};
export const JOB_DETAIL_API = (id: string | number) =>
  `${JOBS_API_BASE}/${encodeURIComponent(String(id))}`;
export const ASKOXY_JOBS_PORTAL_URL = "https://www.askoxy.ai/main/viewjobdetails/default/ALL";

export interface AIJob {
  id: string;
  title?: string;
  company?: string;
  location?: string;
  description?: string;
  applyUrl?: string;
  date?: string;
  source?: string;
}

const COMPANY_STYLES: Record<string, { label: string; bg: string; stripe: string }> = {
  gitlab: {
    label: "GitLab",
    bg: "#e24329",
    stripe: "linear-gradient(90deg, #e24329, #fc6d26, #fca326)",
  },
  stripe: {
    label: "Stripe",
    bg: "#635bff",
    stripe: "linear-gradient(90deg, #635bff, #0ea5e9)",
  },
  palantir: {
    label: "Palantir",
    bg: "#111827",
    stripe: "linear-gradient(90deg, #111827, #475569)",
  },
  ashby: {
    label: "Ashby",
    bg: "#6d28d9",
    stripe: "linear-gradient(90deg, #4a154b, #7c3aed)",
  },
};

export function getCompanyMeta(company?: string) {
  const key = (company ?? "").trim().toLowerCase();
  if (COMPANY_STYLES[key]) return COMPANY_STYLES[key];
  const label = company ? company.charAt(0).toUpperCase() + company.slice(1) : "Tech Company";
  return {
    label,
    bg: "#4a154b",
    stripe: "linear-gradient(90deg, #4a154b, #f59e0b)",
  };
}

/** Fix common UTF-8 / CP1252 mojibake sequences returned by upstream ATS feeds. */
export function cleanJobText(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .replace(/\u00e2\u20ac\u2122|â€™/g, "’")
    .replace(/\u00e2\u20ac\u0153|â€œ/g, "“")
    .replace(/\u00e2\u20ac\u009d|â€\u009d/g, "”")
    .replace(/\u00e2\u20ac\u201d|â€”/g, "—")
    .replace(/\u00e2\u20ac\u201c|â€“/g, "–")
    .replace(/\u00e2\u20ac\u00a2|â€¢/g, "•")
    .replace(/\u00c2\u00ae|Â®/g, "®")
    .replace(/\u00c2\u00a0|Â\s?/g, " ")
    .replace(/\r/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function extractSalarySnippet(text: string): string | null {
  const m =
    /(?:United States Salary Range\s*)?(\$\d[\d,]*(?:\s*[—–-]\s*\$\d[\d,]*)?(?:\s*USD)?|₹\s?\d[\d,]*(?:\s*[—–-]\s*₹?\s?\d[\d,]*)?)/i.exec(
      text
    );
  return m ? m[1].trim() : null;
}

export function formatJobDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function estimateJobReadMins(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export interface JobBlogMeta {
  category: string;
  headline: string;
  excerpt: string;
  coverGradient: string;
}

export function getJobBlogMeta(job: AIJob): JobBlogMeta {
  const companyMeta = getCompanyMeta(job.company);
  const title = cleanJobText(job.title) || "Open Tech Role";
  const loc = cleanJobText(job.location);
  const desc = cleanJobText(job.description);

  let category = "Tech Careers";
  if (/india/i.test(loc)) category = "India Tech Spotlight";
  else if (/security|privacy|risk/i.test(title)) category = "Security & Trust";
  else if (/sre|site reliability|infrastructure|platform|devops/i.test(title)) category = "Infrastructure & Cloud";
  else if (/ai|ml|data|machine learning|research/i.test(title)) category = "AI & Data Careers";
  else if (/engineer|developer|software/i.test(title)) category = "Engineering Deep-Dive";
  else if (/manager|lead|director|head/i.test(title)) category = "Leadership & Strategy";

  const gradients: Record<string, string> = {
    gitlab: "linear-gradient(135deg, #2b1218 0%, #9a3412 52%, #f97316 100%)",
    stripe: "linear-gradient(135deg, #1e1b4b 0%, #4338ca 55%, #0ea5e9 100%)",
    palantir: "linear-gradient(135deg, #090d16 0%, #1e293b 58%, #334155 100%)",
    ashby: "linear-gradient(135deg, #2e1065 0%, #6d28d9 58%, #d97706 100%)",
  };
  const key = (job.company ?? "").trim().toLowerCase();
  const coverGradient = gradients[key] || "linear-gradient(135deg, #3b0764 0%, #4a154b 55%, #b45309 100%)";

  // Jump past repetitive ATS intro boilerplate when an overview/role cue exists so the blog excerpt reads naturally
  let excerptSource = desc;
  const overviewMatch = /\b(?:An overview of this role|Overview of this role|The Role|About the Role|What you['’]ll do)\b[:\s-]*/i.exec(desc);
  if (overviewMatch && overviewMatch.index > 40) {
    excerptSource = desc.slice(overviewMatch.index + overviewMatch[0].length).trim();
  }
  const excerpt = excerptSource.slice(0, 230).trim();

  return {
    category,
    headline: title,
    excerpt,
    coverGradient,
  };
}

export interface JobArticleSection {
  heading: string;
  paragraphs: string[];
  bullets: string[];
}

const SECTION_CUE_RES: { heading: string; cue: RegExp }[] = [
  { heading: "Overview of This Role", cue: /\b(?:An overview of this role|Overview of this role|The Role|About the Role)\b/i },
  { heading: "How Hiring Works", cue: /\bHow our [\w\s-]+ works\b/i },
  { heading: "What You'll Do", cue: /\b(?:What [Yy]ou['’]ll [Dd]o|Responsibilities|Your Impact)\b/ },
  { heading: "What You'll Bring", cue: /\b(?:What [Yy]ou['’]ll [Bb]ring|Qualifications|Requirements|What We Look For)\b/ },
  { heading: "About the Team", cue: /\b(?:About the team|Who we are)\b/i },
  { heading: "Compensation & Benefits", cue: /\b(?:United States Salary Range|How GitLab Supports Full-Time Employees|Compensation|Benefits)\b/i },
];

const LEGAL_SPLIT_RE = /\b(?:Country Hiring Guidelines:|Privacy Policy:|GitLab is proud to be an equal opportunity|Equal Employment Opportunity)\b/i;

/**
 * Turn flattened ATS job descriptions into structured blog sections + trailing legal disclosure.
 */
export function parseJobArticle(rawDesc?: string): {
  intro: string;
  sections: JobArticleSection[];
  legalNote: string;
} {
  const cleaned = cleanJobText(rawDesc);
  if (!cleaned) return { intro: "", sections: [], legalNote: "" };

  const legalIdx = cleaned.search(LEGAL_SPLIT_RE);
  const bodyPart = legalIdx >= 0 ? cleaned.slice(0, legalIdx).trim() : cleaned;
  const legalNote = legalIdx >= 0 ? cleaned.slice(legalIdx).trim() : "";

  // Check if source already has clean multi-line breaks
  const rawParagraphs = bodyPart.split(/\n{2,}/).map(p => p.trim()).filter(Boolean);
  if (rawParagraphs.length >= 4) {
    const sections: JobArticleSection[] = [];
    const introParts: string[] = [];
    let current: JobArticleSection | null = null;

    for (const block of rawParagraphs) {
      const lines = block.split("\n").map(l => l.trim()).filter(Boolean);
      const first = lines[0] ?? "";
      const looksLikeHeading =
        lines.length === 1 && first.length <= 58 && !/[.!?]$/.test(first);

      if (looksLikeHeading) {
        if (current) sections.push(current);
        current = { heading: first, paragraphs: [], bullets: [] };
        continue;
      }

      const target: JobArticleSection = current ?? { heading: "Role Details", paragraphs: introParts, bullets: [] };
      for (const line of lines) {
        const b = /^[-•*]\s+(.*)$/.exec(line);
        if (b) target.bullets.push(b[1]);
        else target.paragraphs.push(line);
      }
      if (!current && target.bullets.length) {
        sections.push(target);
        current = target;
      }
    }
    if (current) sections.push(current);
    return {
      intro: introParts.join(" ").trim(),
      sections: sections.filter(s => s.paragraphs.length || s.bullets.length),
      legalNote,
    };
  }

  // Flattened single-line ATS text: split cleanly by semantic cue headings
  const hits: { index: number; end: number; heading: string }[] = [];
  for (const { heading, cue } of SECTION_CUE_RES) {
    const m = cue.exec(bodyPart);
    if (m && m.index >= 0) {
      hits.push({ index: m.index, end: m.index + m[0].length, heading });
    }
  }
  hits.sort((a, b) => a.index - b.index);

  if (!hits.length) {
    return { intro: bodyPart, sections: [], legalNote };
  }

  const intro = bodyPart.slice(0, hits[0].index).trim();
  const sections: JobArticleSection[] = hits.map((h, i) => {
    const nextIdx = hits[i + 1]?.index ?? bodyPart.length;
    const content = bodyPart.slice(h.end, nextIdx).trim();
    // Break dense inline sentences every ~2 sentences for readable blog cadence
    const sentences = content.split(/(?<=[.!?])\s+(?=[A-Z])/).filter(Boolean);
    const paragraphs: string[] = [];
    for (let k = 0; k < sentences.length; k += 2) {
      paragraphs.push(sentences.slice(k, k + 2).join(" "));
    }
    return { heading: h.heading, paragraphs, bullets: [] };
  });

  return {
    intro,
    sections: sections.filter(s => s.paragraphs.length > 0),
    legalNote,
  };
}
