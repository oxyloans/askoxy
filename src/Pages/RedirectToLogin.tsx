import { useEffect, useState } from "react";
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

  useEffect(() => {
    const token = leadToken?.trim();

    if (!token || !/^[A-Za-z0-9_-]{4,128}$/.test(token)) {
      setError("This tracking link is invalid or incomplete.");
      setLoading(false);
      return;
    }

    if (!META_APP_ID) {
      setError("Instagram login is not configured yet. Please contact AskOxy support.");
      setLoading(false);
      return;
    }

    void fetch(
      `${BASE_URL}/vibecode-service/instagram/leads/${encodeURIComponent(token)}/click`,
      { method: "POST", keepalive: true },
    ).catch((trackingError: unknown) => {
      console.error("Could not record Instagram lead-link click.", trackingError);
    });

    const controller = new AbortController();
    fetch(`${BASE_URL}/vibecode-service/instagram/leads/${encodeURIComponent(token)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(response.status === 404
            ? "This Instagram lead link could not be found."
            : "Could not load your Instagram comment.");
        }
        setLead((await response.json()) as InstagramLeadPreview);
      })
      .catch((loadError: unknown) => {
        if (loadError instanceof DOMException && loadError.name === "AbortError") return;
        setError(loadError instanceof Error ? loadError.message : "Could not load your Instagram comment.");
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [leadToken]);

  const continueWithInstagram = () => {
    const token = leadToken?.trim();
    if (!token) return;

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

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white">
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 text-center shadow-2xl backdrop-blur">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-500 via-rose-500 to-amber-400 text-2xl font-bold">
          O
        </div>
        <h1 className="text-2xl font-semibold">Your Instagram lead</h1>
        {error ? (
          <p className="mt-4 rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-100">
            {error}
          </p>
        ) : loading ? (
          <>
            <div className="mx-auto mt-6 h-8 w-8 animate-spin rounded-full border-2 border-white/25 border-t-white" />
            <p className="mt-4 text-sm text-slate-300">
              Loading the comment linked to your referral...
            </p>
          </>
        ) : lead ? (
          <>
            <div className="mt-5 rounded-xl border border-sky-300/20 bg-sky-300/10 p-4 text-left">
              <p className="text-xs text-slate-300">You commented on Instagram:</p>
              <p className="mt-1 break-words text-lg font-semibold text-sky-100">
                “{lead.commentText || "Instagram comment"}”
              </p>
              {lead.instagramUsername && (
                <p className="mt-2 text-xs text-slate-300">@{lead.instagramUsername}</p>
              )}
              {lead.pincode && (
                <p className="mt-2 text-sm text-slate-200">Pincode: {lead.pincode}</p>
              )}
              {lead.campaignId && (
                <p className="mt-1 text-xs text-slate-300">Campaign: {lead.campaignId}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigate(`/userregister?lead=${encodeURIComponent(leadToken || "")}`)}
              className="mt-5 w-full rounded-xl bg-white py-3 font-semibold text-slate-950 transition hover:bg-slate-100"
            >
              Continue to registration
            </button>
            <button
              type="button"
              onClick={continueWithInstagram}
              className="mt-3 w-full rounded-xl border border-white/20 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Connect your Instagram account
            </button>
          </>
        ) : null}
      </section>
    </main>
  );
}
