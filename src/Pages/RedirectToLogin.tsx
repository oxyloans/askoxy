import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import BASE_URL from "../Config";

const CALLBACK_URL = "https://askoxy.ai/auth/callback";
const META_APP_ID = "2050345082318970";
const META_CONFIG_ID = "1465525398436673";
const OAUTH_URL = "https://www.facebook.com/dialog/oauth";
const OAUTH_SCOPES =
  "instagram_basic,instagram_manage_messages,instagram_manage_comments,instagram_content_publish";

interface InstagramLeadPreview {
  instagramUsername: string | null;
  commentText: string | null;
  pincode: string | null;
  campaignId: string | null;
  landingPage?: string | null;
}

function createState(): string {
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
}

export default function RedirectToLogin() {
  const { leadToken } = useParams<{ leadToken: string }>();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [lead, setLead] = useState<InstagramLeadPreview | null>(null);
  const [loading, setLoading] = useState(true);

  const loadLead = useCallback((signal?: AbortSignal) => {
    const token = leadToken?.trim();

    if (!token || !/^[A-Za-z0-9_-]{4,128}$/.test(token)) {
      setError("This tracking link is invalid or incomplete.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    void fetch(
      `${BASE_URL}/vibecode-service/instagram/leads/${encodeURIComponent(token)}/click`,
      { method: "POST", keepalive: true },
    ).catch((trackingError: unknown) => {
      console.error("Could not record Instagram lead-link click.", trackingError);
    });

    fetch(`${BASE_URL}/vibecode-service/instagram/leads/${encodeURIComponent(token)}`, {
      signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw new Error(
            body.message ||
              (response.status === 404
                ? "This Instagram link was not found or has expired."
                : "Could not load your Instagram details right now. Please try again."),
          );
        }
        setLead((await response.json()) as InstagramLeadPreview);
      })
      .catch((loadError: unknown) => {
        if (loadError instanceof DOMException && loadError.name === "AbortError") return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Could not load your Instagram details right now.",
        );
      })
      .finally(() => setLoading(false));
  }, [leadToken]);

  useEffect(() => {
    const controller = new AbortController();
    loadLead(controller.signal);
    return () => controller.abort();
  }, [loadLead]);

  const continueWithInstagram = () => {
    const token = leadToken?.trim();
    if (!token || !META_APP_ID) return;

    const state = createState();
    sessionStorage.setItem(
      `instagram_oauth_${state}`,
      JSON.stringify({ leadToken: token, createdAt: Date.now() }),
    );
    const params = new URLSearchParams({
      client_id: META_APP_ID,
      config_id: META_CONFIG_ID,
      display: "popup",
      override_default_response_type: "true",
      redirect_uri: CALLBACK_URL,
      response_type: "code",
      scope: OAUTH_SCOPES,
      state,
    });

    window.location.replace(`${OAUTH_URL}?${params.toString()}`);
  };

  const continueToLandingPage = () => {
    const fallbackPath = `/userregister?lead=${encodeURIComponent(leadToken || "")}`;
    const target = lead?.landingPage?.trim();
    if (!target) {
      navigate(fallbackPath);
      return;
    }
    if (/^https?:\/\//i.test(target)) {
      window.location.assign(target);
      return;
    }
    if (target === "/userregister" || target === "/register") {
      navigate(fallbackPath);
      return;
    }
    navigate(target);
  };

  const hasCustomLandingPage =
    Boolean(lead?.landingPage?.trim()) &&
    lead?.landingPage?.trim() !== "/userregister" &&
    lead?.landingPage?.trim() !== "/register";

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-rose-50 via-white to-indigo-50 px-4 py-10 text-slate-900">
      <section className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-8 text-center shadow-xl shadow-indigo-100/60">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-500 via-rose-500 to-amber-400 text-2xl font-bold text-white shadow-md shadow-rose-200">
          O
        </div>
        <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          ASKOXY.AI
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          Welcome from Instagram
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          We saved your request so you can pick up right where you left off.
        </p>

        {error ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {error}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => loadLead()}
                className="flex-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Try again
              </button>
              <button
                type="button"
                onClick={() => navigate("/")}
                className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Go to AskOxy
              </button>
            </div>
          </div>
        ) : loading ? (
          <div className="py-8">
            <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
            <p className="mt-4 text-sm font-medium text-slate-500">
              Loading your Instagram request...
            </p>
          </div>
        ) : lead ? (
          <>
            <div className="mt-6 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 via-white to-rose-50/70 p-4 text-left">
              <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">
                Your Instagram comment
              </p>
              <p className="mt-1.5 break-words text-lg font-semibold text-slate-900">
                “{lead.commentText || "Instagram inquiry"}”
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {lead.instagramUsername && (
                  <span className="inline-flex items-center rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
                    @{lead.instagramUsername}
                  </span>
                )}
                {lead.pincode && (
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
                    Pincode: {lead.pincode}
                  </span>
                )}
                {lead.campaignId && (
                  <span className="inline-flex items-center rounded-full bg-fuchsia-50 px-2.5 py-1 text-xs font-medium text-fuchsia-700 ring-1 ring-fuchsia-200">
                    {lead.campaignId.replace(/_/g, " ")}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={continueToLandingPage}
              className="mt-6 w-full rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-rose-500 py-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:opacity-95"
            >
              {hasCustomLandingPage ? "Continue to details" : "Continue to registration"}
            </button>

            <button
              type="button"
              onClick={continueWithInstagram}
              className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Connect your Instagram account
            </button>
          </>
        ) : null}
      </section>
    </main>
  );
}
