import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import BASE_URL from "../Config";

interface InstagramLeadPreview {
  instagramUsername: string | null;
  commentText: string | null;
  pincode: string | null;
  campaignId: string | null;
  landingPage?: string | null;
}

export default function RedirectToLogin() {
  const { leadToken } = useParams<{ leadToken: string }>();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [lead, setLead] = useState<InstagramLeadPreview | null>(null);
  const [loading, setLoading] = useState(true);

  const goToDestination = useCallback(
    (token: string, leadData: InstagramLeadPreview | null) => {
      const fallbackPath = `/userregister?lead=${encodeURIComponent(token)}`;
      const target = leadData?.landingPage?.trim();
      if (!target) {
        navigate(fallbackPath, { replace: true });
        return;
      }
      if (/^https?:\/\//i.test(target)) {
        window.location.replace(target);
        return;
      }
      if (target === "/userregister" || target === "/register") {
        navigate(fallbackPath, { replace: true });
        return;
      }
      if (target.startsWith("/")) {
        navigate(target, { replace: true });
        return;
      }
      window.location.replace(`https://${target}`);
    },
    [navigate],
  );

  const loadAndRedirect = useCallback(
    async (signal?: AbortSignal) => {
      const token = leadToken?.trim();

      if (!token || !/^[A-Za-z0-9_-]{4,128}$/.test(token)) {
        setError("This tracking link is invalid or incomplete.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      const clickRequest = fetch(
        `${BASE_URL}/vibecode-service/instagram/leads/${encodeURIComponent(token)}/click`,
        { method: "POST", keepalive: true, signal },
      ).catch((trackingError: unknown) => {
        if (!(trackingError instanceof DOMException && trackingError.name === "AbortError")) {
          console.error("Could not record Instagram lead-link click.", trackingError);
        }
      });

      const leadRequest = fetch(
        `${BASE_URL}/vibecode-service/instagram/leads/${encodeURIComponent(token)}`,
        { signal },
      ).then(async (response) => {
        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw new Error(
            body.message ||
              (response.status === 404
                ? "This Instagram link was not found or has expired."
                : "Could not load your Instagram details right now."),
          );
        }
        return (await response.json()) as InstagramLeadPreview;
      });

      try {
        const [, leadData] = await Promise.all([clickRequest, leadRequest]);
        setLead(leadData);
        setLoading(false);
        goToDestination(token, leadData);
      } catch (loadError: unknown) {
        if (loadError instanceof DOMException && loadError.name === "AbortError") return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Could not load your Instagram details right now.",
        );
        setLoading(false);
      }
    },
    [goToDestination, leadToken],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadAndRedirect(controller.signal);
    return () => controller.abort();
  }, [loadAndRedirect]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-rose-50 via-white to-indigo-50 px-4 py-10 text-slate-900">
      <section className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-8 text-center shadow-xl shadow-indigo-100/60">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-500 via-rose-500 to-amber-400 text-2xl font-bold text-white shadow-md shadow-rose-200">
          O
        </div>
        <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          ASKOXY.AI
        </span>

        {error ? (
          <div className="mt-6 space-y-4">
            <h1 className="text-xl font-bold text-slate-900">Could not open link</h1>
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {error}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => void loadAndRedirect()}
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
        ) : (
          <div className="py-6">
            <h1 className="text-xl font-bold text-slate-900">Opening your link...</h1>
            <div className="mx-auto mt-5 h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
            <p className="mt-4 text-sm text-slate-500">
              {loading
                ? "Please wait a moment..."
                : "Redirecting you now..."}
            </p>
            {lead && leadToken && (
              <button
                type="button"
                onClick={() => goToDestination(leadToken.trim(), lead)}
                className="mt-6 w-full rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-rose-500 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:opacity-95"
              >
                Continue now
              </button>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
