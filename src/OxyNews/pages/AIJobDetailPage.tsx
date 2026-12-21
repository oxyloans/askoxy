import { Fragment, ReactNode, useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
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
  JOB_DETAIL_API,
  parseJobArticle,
} from "./aiJobsUtils";
import "./AIJobs.css";

function friendlyJobLinkLabel(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./i, "");
    const base = host.split(".")[0] || host;
    return base.charAt(0).toUpperCase() + base.slice(1);
  } catch {
    return "View Link";
  }
}

function renderTextWithLinks(text: string, prefix: string): ReactNode {
  const urlRe = /(https?:\/\/[^\s)<>]+)/gi;
  const parts: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let idx = 0;

  while ((m = urlRe.exec(text)) !== null) {
    if (m.index > last) {
      parts.push(<Fragment key={`${prefix}-t-${idx++}`}>{text.slice(last, m.index)}</Fragment>);
    }
    const rawUrl = m[1].replace(/[.,;]+$/, "");
    parts.push(
      <a
        key={`${prefix}-a-${idx++}`}
        href={rawUrl}
        target="_blank"
        rel="noreferrer"
        style={{ color: "#1d4ed8", fontWeight: 700, textDecoration: "underline", wordBreak: "break-word" }}
      >
        {friendlyJobLinkLabel(rawUrl)} ↗
      </a>
    );
    last = m.index + m[0].length;
  }

  if (last < text.length) {
    parts.push(<Fragment key={`${prefix}-end`}>{text.slice(last)}</Fragment>);
  }
  return parts.length ? <>{parts}</> : text;
}

function getJdCardMeta(heading: string, index: number): { icon: string; tone: string } {
  const h = heading.toLowerCase();
  if (/overview|about this role|summary|description/.test(h)) return { icon: "✨", tone: "blue" };
  if (/what you'll do|responsibilit|impact|day to day/.test(h)) return { icon: "🚀", tone: "emerald" };
  if (/what you'll bring|qualif|require|skill|look for/.test(h)) return { icon: "🎯", tone: "amber" };
  if (/team|who we are|culture|company/.test(h)) return { icon: "👥", tone: "indigo" };
  if (/compensat|benefit|salary|perk|pay/.test(h)) return { icon: "💰", tone: "teal" };
  if (/hiring|process|interview|apply/.test(h)) return { icon: "🧭", tone: "rose" };
  const tones = ["blue", "emerald", "amber", "indigo", "teal", "rose"];
  return { icon: "📌", tone: tones[index % tones.length] };
}

export default function AIJobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const initialJob = (location.state as any)?.job as AIJob | undefined;
  const backSearch = ((location.state as any)?.backSearch as string | undefined) || "";
  const jobList = ((location.state as any)?.jobList as AIJob[] | undefined) ?? [];

  const [job, setJob] = useState<AIJob | null>(initialJob ?? null);
  const [loading, setLoading] = useState(!initialJob);
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialJob && String(initialJob.id) === String(id)) {
      setJob(initialJob);
      setLoading(false);
    }
  }, [id, initialJob]);

  const currentIdx = jobList.findIndex(j => String(j.id) === String(id));
  const prevJob = currentIdx > 0 ? jobList[currentIdx - 1] : null;
  const nextJob = currentIdx >= 0 && currentIdx < jobList.length - 1 ? jobList[currentIdx + 1] : null;

  const goToJob = (target: AIJob | null) => {
    if (!target) return;
    navigate(`/ai-jobs/${target.id}`, {
      state: { job: target, backSearch, jobList },
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const load = useCallback(async () => {
    if (!id) return;
    if (!initialJob) setLoading(true);
    setError("");
    try {
      const res = await fetch(JOB_DETAIL_API(id), { headers: getGoldJobsHeaders(true) });
      if (!res.ok) throw new Error("Could not load this job right now. Please try again.");
      const body = await res.json();
      const loaded: AIJob = body.data ?? body;
      if (loaded && loaded.id) {
        setJob(loaded);
      }
    } catch (e) {
      if (!initialJob) {
        setError(e instanceof Error ? e.message : "Could not load this job right now. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, [id, initialJob]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="aij-detail-shell pt-6 px-4">
        <div className="aij-split-reader" style={{ placeItems: "center", gridTemplateColumns: "1fr", padding: 36, color: "#64748b" }}>
          Loading career post…
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="aij-detail-shell pt-6 px-4">
        <div className="aij-split-reader" style={{ gridTemplateColumns: "1fr", padding: 36, textAlign: "center" }}>
          <p style={{ color: "#be123c", fontWeight: 600, marginBottom: 14 }}>⚠️ {error || "Post not found"}</p>
          <button
            type="button"
            className="aij-back-btn"
            onClick={() => navigate(backSearch ? `/ai-jobs?${backSearch}` : "/ai-jobs")}
          >
            ← Back to Career Blog
          </button>
        </div>
      </div>
    );
  }

  const companyMeta = getCompanyMeta(job.company);
  const blogMeta = getJobBlogMeta(job);
  const loc = cleanJobText(job.location) || "Flexible Location";
  const descClean = cleanJobText(job.description);
  const salary = extractSalarySnippet(descClean);
  const readMins = estimateJobReadMins(descClean);
  const dateStr = formatJobDate(job.date);
  const isRemote = /remote/i.test(loc);
  const isIndia = /india/i.test(loc);

  const { intro, sections, legalNote } = parseJobArticle(job.description);

  return (
    <div className="aij-detail-shell px-3 sm:px-6 pt-4">
      <div className="aij-detail-topbar">
        <button
          type="button"
          className="aij-back-btn"
          onClick={() => navigate(backSearch ? `/ai-jobs?${backSearch}` : "/ai-jobs")}
        >
          ← Back to Career Blog
        </button>

        {jobList.length > 1 && currentIdx >= 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              className="aij-page-btn"
              disabled={!prevJob}
              onClick={() => goToJob(prevJob)}
            >
              ← Previous
            </button>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: "#64748b" }}>
              {currentIdx + 1} / {jobList.length}
            </span>
            <button
              type="button"
              className="aij-page-btn"
              disabled={!nextJob}
              onClick={() => goToJob(nextJob)}
            >
              Next →
            </button>
          </div>
        )}
      </div>

      <article className="aij-split-reader">
        {/* Left Fixed Blog Cover Panel */}
        <aside className="aij-reader-left" style={{ background: blogMeta.coverGradient }}>
          <span className="aij-cover-watermark" style={{ fontSize: 180, right: -16, bottom: -34 }}>
            {companyMeta.label.charAt(0)}
          </span>

          <div className="aij-cover-top">
            <span className="aij-cat-pill">{blogMeta.category}</span>
            <span className="aij-read-glass">⏱ {readMins} min read</span>
          </div>

          <div style={{ position: "relative" }}>
            <span className="aij-monogram-lg">{companyMeta.label.charAt(0)}</span>
            <h2 className="aij-reader-left-title">{blogMeta.headline}</h2>
            <p style={{ margin: 0, fontSize: 13, color: "#fde68a", fontWeight: 600 }}>
              {companyMeta.label} · Career Spotlight
            </p>
          </div>

          <div className="aij-reader-highlights" style={{ position: "relative" }}>
            <div>
              {isIndia ? "🇮🇳" : isRemote ? "🌍" : "📍"} <strong>Location:</strong> {loc}
            </div>
            {salary && (
              <div>
                💰 <strong>Compensation:</strong> {salary}
              </div>
            )}
            {dateStr && (
              <div>
                📅 <strong>Published:</strong> {dateStr}
              </div>
            )}
            <div>
              🌐 <strong>Source:</strong> {job.source || "Careers"}
            </div>
            {job.applyUrl && (
              <a
                href={job.applyUrl}
                target="_blank"
                rel="noreferrer"
                className="aij-apply-cta"
                style={{ justifyContent: "center", marginTop: 6 }}
              >
                Apply Now ↗
              </a>
            )}
          </div>
        </aside>

        {/* Right Scrollable Blog Article Content */}
        <div className="aij-reader-right">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <span className="aij-date-pill">OXYNews Career Blog</span>
            {dateStr && <span className="aij-date-pill">📅 {dateStr}</span>}
            <span className="aij-date-pill">⏱ {readMins} min read</span>
          </div>

          <h1 className="aij-article-h1">{blogMeta.headline}</h1>

          {/* Company Job Portal Promotional Card directly below title */}
          <div className="aij-askoxy-banner" style={{ marginTop: 8, marginBottom: 16 }}>
            <div className="aij-askoxy-info">
              <span className="aij-askoxy-badge">A</span>
              <div>
                <h3 className="aij-askoxy-title">Jobs in ASKOXY.AI — Explore More Openings</h3>
                <p className="aij-askoxy-desc">
                  Discover curated engineering, AI, and corporate roles on our official company portal and apply directly.
                </p>
              </div>
            </div>
            <a
              href={ASKOXY_JOBS_PORTAL_URL}
              target="_blank"
              rel="noreferrer"
              className="aij-askoxy-btn"
            >
              Apply on ASKOXY.AI ↗
            </a>
          </div>

          <div className="aij-author" style={{ marginBottom: 16 }}>
            <span className="aij-avatar" style={{ background: companyMeta.bg }}>
              {companyMeta.label.charAt(0)}
            </span>
            <span className="aij-author-text">
              <strong>OXYNews Careers</strong> · Featured Role at {companyMeta.label}
            </span>
          </div>

          {blogMeta.excerpt && (
            <p className="aij-standfirst">{blogMeta.excerpt}…</p>
          )}

          <div className="aij-article-body">
            {intro && !intro.startsWith(blogMeta.excerpt.slice(0, 80)) && (
              <section className="aij-jd-card tone-indigo">
                <h2 className="aij-article-h2">✨ About This Role</h2>
                <p className="aij-article-p">{renderTextWithLinks(intro, "intro")}</p>
              </section>
            )}

            {sections.map((sec, sIdx) => {
              const { icon, tone } = getJdCardMeta(sec.heading, sIdx);
              return (
                <section key={sIdx} className={`aij-jd-card tone-${tone}`}>
                  <h2 className="aij-article-h2">
                    <span aria-hidden="true">{icon}</span> {sec.heading}
                  </h2>
                  {sec.paragraphs.map((p, pIdx) => (
                    <p className="aij-article-p" key={pIdx}>
                      {renderTextWithLinks(p, `s${sIdx}-p${pIdx}`)}
                    </p>
                  ))}
                  {sec.bullets.length > 0 && (
                    <ul className="aij-article-ul">
                      {sec.bullets.map((b, bIdx) => (
                        <li key={bIdx}>{renderTextWithLinks(b, `s${sIdx}-b${bIdx}`)}</li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}

            {!intro && sections.length === 0 && descClean && (
              <section className="aij-jd-card tone-blue">
                <h2 className="aij-article-h2">✨ Job Description</h2>
                <p className="aij-article-p">{renderTextWithLinks(descClean, "raw")}</p>
              </section>
            )}
          </div>

          {legalNote && (
            <div className="aij-legal-note">{renderTextWithLinks(legalNote, "legal")}</div>
          )}

          {jobList.length > 1 && currentIdx >= 0 && (
            <div className="aij-pagination" style={{ justifyContent: "space-between", marginTop: 24 }}>
              <button
                type="button"
                className="aij-page-btn"
                disabled={!prevJob}
                onClick={() => goToJob(prevJob)}
              >
                ← Previous Job
              </button>
              <button
                type="button"
                className="aij-page-btn"
                disabled={!nextJob}
                onClick={() => goToJob(nextJob)}
              >
                Next Job →
              </button>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
