import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AIJob,
  ASKOXY_JOBS_PORTAL_URL,
  cleanJobText,
  estimateJobReadMins,
  extractSalarySnippet,
  formatJobDate,
  getCompanyMeta,
  getGoldJobsHeaders,
  getJobBlogMeta,
  JOBS_FRESHERS_API,
  JOBS_LATEST_API,
  JOBS_SEARCH_API,
} from "./aiJobsUtils";
import "./AIJobs.css";

type JobsViewMode = "all" | "latest" | "freshers";

const VIEW_TABS: { key: JobsViewMode; label: string; icon: string }[] = [
  { key: "all", label: "All Jobs", icon: "💼" },
  { key: "latest", label: "Latest (20)", icon: "🆕" },
  { key: "freshers", label: "Freshers", icon: "🎓" },
];

const KEYWORD_CHIPS = [
  { label: "All Topics", value: "" },
  { label: "Java", value: "Java" },
  { label: "Engineer", value: "engineer" },
  { label: "SRE", value: "Site Reliability" },
  { label: "Security", value: "security" },
  { label: "AI / ML", value: "AI" },
  { label: "Leadership", value: "manager" },
];

const LOCATION_CHIPS = [
  { label: "Global", value: "" },
  { label: "📍 Hyderabad", value: "Hyderabad" },
  { label: "🇮🇳 India", value: "India" },
  { label: "🌍 Remote", value: "Remote" },
  { label: "🇺🇸 United States", value: "United States" },
  { label: "🇨🇦 Canada", value: "Canada" },
  { label: "🇬🇧 United Kingdom", value: "United Kingdom" },
];

const PAGE_SIZE = 12;

function AskoxyPortalMiniStrip() {
  return (
    <a
      href={ASKOXY_JOBS_PORTAL_URL}
      target="_blank"
      rel="noreferrer"
      className="aij-card-askoxy"
      onClick={e => e.stopPropagation()}
    >
      <span className="aij-card-askoxy-left">
        <span
          style={{
            width: 20,
            height: 20,
            borderRadius: 6,
            background: "#4a154b",
            color: "#fef3c7",
            display: "grid",
            placeItems: "center",
            fontSize: 11,
            fontWeight: 800,
            flexShrink: 0,
          }}
        >
          A
        </span>
        <span>Jobs in ASKOXY.AI</span>
      </span>
      <span className="aij-card-askoxy-cta">Apply Portal ↗</span>
    </a>
  );
}

function FeaturedBlogPost({ job, onClick }: { job: AIJob; onClick: () => void }) {
  const companyMeta = getCompanyMeta(job.company);
  const blogMeta = getJobBlogMeta(job);
  const loc = cleanJobText(job.location) || "Global / Remote";
  const desc = cleanJobText(job.description);
  const salary = extractSalarySnippet(desc);
  const readMins = estimateJobReadMins(desc);
  const dateStr = formatJobDate(job.date);
  const isRemote = /remote/i.test(loc);
  const isIndia = /india/i.test(loc);

  return (
    <article className="aij-featured-card" onClick={onClick}>
      <div className="aij-featured-cover" style={{ background: blogMeta.coverGradient }}>
        <span className="aij-cover-watermark">{companyMeta.label.charAt(0)}</span>
        <div className="aij-cover-top">
          <span className="aij-cat-pill">Featured • {blogMeta.category}</span>
          <span className="aij-read-glass">⏱ {readMins} min read</span>
        </div>

        <div className="aij-cover-center">
          <span className="aij-monogram-lg">{companyMeta.label.charAt(0)}</span>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#fffbeb" }}>{companyMeta.label}</div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.82)" }}>
              {isIndia ? "🇮🇳" : isRemote ? "🌍" : "📍"} {loc}
            </div>
          </div>
        </div>
      </div>

      <div className="aij-featured-body">
        <div>
          <div className="aij-meta-row" style={{ marginBottom: 10 }}>
            <span className={`aij-loc-pill${isIndia ? " india" : isRemote ? " remote" : ""}`}>
              {blogMeta.category}
            </span>
            {salary && <span className="aij-salary-pill">💰 {salary}</span>}
          </div>

          <h2 className="aij-featured-title">{blogMeta.headline}</h2>
          <div style={{ marginTop: 10 }}>
            <AskoxyPortalMiniStrip />
          </div>
          {blogMeta.excerpt && (
            <p className="aij-featured-excerpt" style={{ marginTop: 6 }}>
              {blogMeta.excerpt}…
            </p>
          )}
        </div>

        <div className="aij-blog-footer">
          <div className="aij-author">
            <span className="aij-avatar" style={{ background: companyMeta.bg }}>
              {companyMeta.label.charAt(0)}
            </span>
            <span className="aij-author-text">
              <strong>OXYNews Career Desk</strong> · {companyMeta.label}
              {dateStr ? ` · ${dateStr}` : ""}
            </span>
          </div>
          <span className="aij-read-more">Read Blog Post →</span>
        </div>
      </div>
    </article>
  );
}

function JobBlogPostCard({ job, onClick }: { job: AIJob; onClick: () => void }) {
  const companyMeta = getCompanyMeta(job.company);
  const blogMeta = getJobBlogMeta(job);
  const loc = cleanJobText(job.location) || "Flexible Location";
  const desc = cleanJobText(job.description);
  const salary = extractSalarySnippet(desc);
  const readMins = estimateJobReadMins(desc);
  const dateStr = formatJobDate(job.date);
  const isRemote = /remote/i.test(loc);
  const isIndia = /india/i.test(loc);

  return (
    <article className="aij-blog-card" onClick={onClick}>
      <div className="aij-card-cover" style={{ background: blogMeta.coverGradient }}>
        <span className="aij-cover-watermark" style={{ fontSize: 92, right: -6, bottom: -16 }}>
          {companyMeta.label.charAt(0)}
        </span>
        <div className="aij-cover-top">
          <span className="aij-cat-pill">{blogMeta.category}</span>
          <span className="aij-read-glass">⏱ {readMins} min</span>
        </div>
        <div className="aij-cover-center" style={{ gap: 10 }}>
          <span className="aij-monogram-lg" style={{ width: 36, height: 36, fontSize: 16, borderRadius: 10 }}>
            {companyMeta.label.charAt(0)}
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: "#fffbeb" }}>{companyMeta.label}</div>
            <div style={{ fontSize: 11.5, color: "rgba(255,255,255,0.85)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {isIndia ? "🇮🇳" : isRemote ? "🌍" : "📍"} {loc}
            </div>
          </div>
        </div>
      </div>

      <div className="aij-card-body">
        <h2 className="aij-blog-title">{blogMeta.headline}</h2>

        <AskoxyPortalMiniStrip />

        {salary && (
          <div className="aij-meta-row">
            <span className="aij-salary-pill">💰 {salary}</span>
          </div>
        )}

        {blogMeta.excerpt && <p className="aij-blog-excerpt">{blogMeta.excerpt}…</p>}

        <div className="aij-blog-footer">
          <div className="aij-author">
            <span className="aij-avatar" style={{ background: companyMeta.bg }}>
              {companyMeta.label.charAt(0)}
            </span>
            <span className="aij-author-text">
              <strong>{companyMeta.label}</strong>
              {dateStr ? ` · ${dateStr}` : ""}
            </span>
          </div>
          <span className="aij-read-more">Read Post →</span>
        </div>
      </div>
    </article>
  );
}

export default function AIJobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const rawView = (searchParams.get("view") ?? "").toLowerCase();
  const urlKeyword = searchParams.get("keyword") ?? "";
  const urlLocation = searchParams.get("location") ?? "";
  const urlView: JobsViewMode =
    !urlKeyword && !urlLocation && (rawView === "latest" || rawView === "freshers")
      ? rawView
      : "all";

  const [keywordInput, setKeywordInput] = useState(urlKeyword);
  const [locationInput, setLocationInput] = useState(urlLocation);
  const [selectedCompany, setSelectedCompany] = useState("");
  const [jobs, setJobs] = useState<AIJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setKeywordInput(urlKeyword);
    setLocationInput(urlLocation);
  }, [urlKeyword, urlLocation]);

  const fetchJobs = useCallback(async (view: JobsViewMode, kw: string, loc: string) => {
    setLoading(true);
    setError("");
    setPage(1);
    try {
      const hasSearch = Boolean(kw.trim() || loc.trim());
      const url = hasSearch
        ? JOBS_SEARCH_API(kw, loc)
        : view === "latest"
          ? JOBS_LATEST_API(20)
          : view === "freshers"
            ? JOBS_FRESHERS_API
            : JOBS_SEARCH_API();

      const res = await fetch(url, { headers: getGoldJobsHeaders(true) });
      if (!res.ok) throw new Error("Could not load jobs right now. Please try again.");
      const body = await res.json();
      const list: AIJob[] = Array.isArray(body) ? body : body.data ?? body.value ?? body.content ?? [];
      setJobs(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load jobs right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs(urlView, urlKeyword, urlLocation);
  }, [urlView, urlKeyword, urlLocation, fetchJobs]);

  const applyView = (view: JobsViewMode) => {
    const next = new URLSearchParams();
    if (view !== "all") next.set("view", view);
    setSelectedCompany("");
    setKeywordInput("");
    setLocationInput("");
    setSearchParams(next);
  };

  const applyFilters = (kw: string, loc: string) => {
    const next = new URLSearchParams();
    if (kw.trim()) next.set("keyword", kw.trim());
    if (loc.trim()) next.set("location", loc.trim());
    setSelectedCompany("");
    setSearchParams(next);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    applyFilters(keywordInput, locationInput);
  };

  const companies = useMemo(() => {
    const counts = new Map<string, number>();
    for (const j of jobs) {
      const k = (j.company ?? "").trim().toLowerCase();
      if (!k) continue;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [jobs]);

  const visibleJobs = useMemo(() => {
    if (!selectedCompany) return jobs;
    return jobs.filter(j => (j.company ?? "").trim().toLowerCase() === selectedCompany);
  }, [jobs, selectedCompany]);

  const totalPages = Math.max(1, Math.ceil(visibleJobs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedJobs = visibleJobs.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const featuredJob = safePage === 1 ? pagedJobs[0] : undefined;
  const gridJobs = safePage === 1 ? pagedJobs.slice(1) : pagedJobs;

  const openPost = (job: AIJob) =>
    navigate(`/ai-jobs/${job.id}`, {
      state: { job, backSearch: searchParams.toString(), jobList: visibleJobs },
    });

  return (
    <div className="aij-page max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4">
      <nav className="flex items-center gap-1 text-sm text-slate-500 mb-4 flex-wrap">
        <Link to="/oxynews" className="hover:text-royal">← Home</Link>
        <span>/</span>
        <span>Career Blog</span>
        {urlView === "latest" && (
          <>
            <span>/</span>
            <span className="text-slate-800 font-semibold">Latest Jobs</span>
          </>
        )}
        {urlView === "freshers" && (
          <>
            <span>/</span>
            <span className="text-slate-800 font-semibold">Fresher Jobs</span>
          </>
        )}
        {urlLocation && (
          <>
            <span>/</span>
            <span className="text-slate-700 font-medium">{urlLocation}</span>
          </>
        )}
        {urlKeyword && (
          <>
            <span>/</span>
            <span className="text-slate-800 font-semibold">{urlKeyword}</span>
          </>
        )}
      </nav>

      {/* Editorial Masthead */}
      <section className="aij-hero">
        <div className="aij-hero-top">
          <div className="aij-hero-brand">
            <div className="aij-hero-icon">✍️</div>
            <div>
              <h1 className="aij-hero-title">
                {urlLocation && urlKeyword
                  ? `${urlKeyword} Jobs in ${urlLocation}`
                  : urlLocation
                    ? `${urlLocation} Tech Career Stories`
                    : urlKeyword
                      ? `${urlKeyword} Career Spotlights`
                      : urlView === "latest"
                        ? "Latest Tech & AI Jobs"
                        : urlView === "freshers"
                          ? "Fresher & Entry-Level Jobs"
                          : "OXYNews Career & Tech Jobs Blog"}
              </h1>
              <p className="aij-hero-sub">
                {urlView === "latest"
                  ? "The 20 most recently added job openings across top teams"
                  : urlView === "freshers"
                    ? "Entry-level and fresher-friendly openings to kickstart your career"
                    : "In-depth role spotlights, team overviews & hiring stories across global teams"}
              </p>
            </div>
          </div>

          <div className="aij-hero-actions">
            {!loading && (
              <span className="aij-count-pill">{visibleJobs.length.toLocaleString()} {visibleJobs.length === 1 ? "job" : "jobs"}</span>
            )}
            <button
              type="button"
              className="aij-refresh-btn"
              onClick={() => fetchJobs(urlView, urlKeyword, urlLocation)}
              disabled={loading}
            >
              ↻ {loading ? "Loading…" : "Refresh"}
            </button>
          </div>
        </div>

        <div className="aij-chips-row" style={{ marginBottom: 14 }}>
          {VIEW_TABS.map(tab => {
            const active = !urlKeyword && !urlLocation && urlView === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                className={`aij-chip${active ? " active" : ""}`}
                onClick={() => applyView(tab.key)}
                style={{ padding: "7px 14px", fontSize: 13 }}
              >
                {tab.icon} {tab.label}
              </button>
            );
          })}
        </div>

        <form className="aij-filter-form" onSubmit={onSubmit}>
          <div className="aij-input-wrap">
            <span className="aij-input-icon">🔍</span>
            <input
              type="search"
              className="aij-input"
              placeholder="Keyword or role (e.g. Java, engineer, SRE)…"
              value={keywordInput}
              onChange={e => setKeywordInput(e.target.value)}
            />
          </div>
          <div className="aij-input-wrap">
            <span className="aij-input-icon">📍</span>
            <input
              type="search"
              className="aij-input"
              placeholder="Location (e.g. Hyderabad, India, Remote)…"
              value={locationInput}
              onChange={e => setLocationInput(e.target.value)}
            />
          </div>
          <button type="submit" className="aij-search-btn">
            Search Jobs
          </button>
        </form>

        <div className="aij-chips-row" style={{ marginBottom: 8 }}>
          <span className="aij-chips-label">Topic:</span>
          {KEYWORD_CHIPS.map(c => {
            const active = urlKeyword.toLowerCase() === c.value.toLowerCase();
            return (
              <button
                key={c.label}
                type="button"
                className={`aij-chip${active ? " active" : ""}`}
                onClick={() => applyFilters(c.value, urlLocation)}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        <div className="aij-chips-row">
          <span className="aij-chips-label">Region:</span>
          {LOCATION_CHIPS.map(c => {
            const active = urlLocation.toLowerCase() === c.value.toLowerCase();
            return (
              <button
                key={c.label}
                type="button"
                className={`aij-chip${active ? " active" : ""}`}
                onClick={() => applyFilters(urlKeyword, c.value)}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </section>

      {!loading && companies.length > 1 && (
        <div className="aij-company-bar">
          <div className="aij-chips-row">
            <span className="aij-chips-label">Publisher:</span>
            <button
              type="button"
              className={`aij-chip${selectedCompany === "" ? " active" : ""}`}
              onClick={() => { setSelectedCompany(""); setPage(1); }}
            >
              All ({jobs.length})
            </button>
            {companies.map(([compKey, count]) => (
              <button
                key={compKey}
                type="button"
                className={`aij-chip${selectedCompany === compKey ? " active" : ""}`}
                onClick={() => { setSelectedCompany(compKey); setPage(1); }}
              >
                {getCompanyMeta(compKey).label} ({count})
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div style={{ background: "#fff1f2", border: "1px solid #fecdd3", borderRadius: 12, padding: "14px 18px", color: "#be123c", fontSize: 14, marginBottom: 20 }}>
          ⚠️ {error}
        </div>
      )}

      {loading && (
        <div className="aij-grid">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="aij-blog-card" style={{ minHeight: 280 }}>
              <div style={{ height: 120, background: "#fef3c7" }} />
              <div style={{ padding: 20 }}>
                <div style={{ height: 20, width: "86%", background: "#f1f5f9", borderRadius: 8, marginBottom: 12 }} />
                <div style={{ height: 60, background: "#f8fafc", borderRadius: 10 }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !error && pagedJobs.length === 0 && (
        <div style={{ textAlign: "center", padding: "60px 20px", background: "#fff", borderRadius: 18, border: "1px solid #ede4cd" }}>
          <div style={{ fontSize: 44, marginBottom: 10 }}>✍️</div>
          <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#334155" }}>No career posts found</p>
          <p style={{ margin: "6px 0 16px", fontSize: 13.5, color: "#64748b" }}>
            Try another keyword or switch regions.
          </p>
          <button type="button" className="aij-search-btn" onClick={() => applyFilters("", "")}>
            Reset Filters
          </button>
        </div>
      )}

      {!loading && pagedJobs.length > 0 && (
        <>
          {featuredJob && <FeaturedBlogPost job={featuredJob} onClick={() => openPost(featuredJob)} />}

          <div className="aij-grid">
            {gridJobs.map(job => (
              <JobBlogPostCard key={job.id} job={job} onClick={() => openPost(job)} />
            ))}
          </div>

          <div className="aij-pagination">
            <button
              type="button"
              className="aij-page-btn"
              disabled={safePage <= 1}
              onClick={() => { setPage(p => p - 1); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            >
              ← Previous
            </button>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#475569", padding: "0 8px" }}>
              Page {safePage} of {totalPages} ({visibleJobs.length} {visibleJobs.length === 1 ? "job" : "jobs"})
            </span>
            <button
              type="button"
              className="aij-page-btn"
              disabled={safePage >= totalPages}
              onClick={() => { setPage(p => p + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            >
              Next →
            </button>
          </div>
        </>
      )}
    </div>
  );
}
