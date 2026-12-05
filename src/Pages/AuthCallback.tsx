import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import BASE_URL from "../Config";

type Status = "loading" | "success" | "error";

const CALLBACK_URL = "https://askoxy.ai/auth/callback";
const STATE_MAX_AGE_MS = 10 * 60 * 1000;

interface StoredOAuthState {
  leadToken: string;
  createdAt: number;
}

function readOAuthState(state: string): StoredOAuthState | null {
  try {
    const value = sessionStorage.getItem(`instagram_oauth_${state}`);
    if (!value) return null;

    const parsed = JSON.parse(value) as StoredOAuthState;
    if (
      !parsed.leadToken ||
      typeof parsed.createdAt !== "number" ||
      Date.now() - parsed.createdAt > STATE_MAX_AGE_MS
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export default function AuthCallback() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<Status>("loading");
  const [message, setMessage] = useState("Completing your secure Instagram connection...");

  useEffect(() => {
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const oauthError = searchParams.get("error");
    const oauthErrorDescription = searchParams.get("error_description");

    if (oauthError) {
      setStatus("error");
      setMessage(oauthErrorDescription || "Instagram login was cancelled or denied.");
      return;
    }

    if (!code || !state) {
      setStatus("error");
      setMessage("Instagram did not return the information required to finish login.");
      return;
    }

    const storedState = readOAuthState(state);
    if (!storedState) {
      setStatus("error");
      setMessage("This login link has expired or could not be verified. Please open the tracked link again.");
      return;
    }

    const controller = new AbortController();

    const completeLogin = async () => {
      try {
        const response = await fetch(
          `${BASE_URL}/vibecode-service/instagram/oauth/callback`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              code,
              leadToken: storedState.leadToken,
              redirectUri: CALLBACK_URL,
            }),
            signal: controller.signal,
          },
        );

        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(body.message || "We could not complete Instagram login.");
        }

        sessionStorage.removeItem(`instagram_oauth_${state}`);
        setStatus("success");
        setMessage("Instagram is connected. Opening your registration...");
        window.setTimeout(() => {
          window.location.assign(`/userregister?lead=${encodeURIComponent(storedState.leadToken)}`);
        }, 1200);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setStatus("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "We could not complete Instagram login. Please try again.",
        );
      }
    };

    completeLogin();
    return () => controller.abort();
  }, [searchParams]);

  const statusStyles = {
    loading: "border-indigo-200 bg-indigo-50 text-indigo-800",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    error: "border-rose-200 bg-rose-50 text-rose-800",
  }[status];

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-rose-50 via-white to-indigo-50 px-4 text-slate-900">
      <section className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-8 text-center shadow-xl shadow-indigo-100/60">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-500 via-rose-500 to-amber-400 text-2xl font-bold text-white shadow-md shadow-rose-200">
          O
        </div>
        <h1 className="text-2xl font-bold text-slate-900">
          {status === "success"
            ? "Connection complete"
            : status === "error"
              ? "Connection unsuccessful"
              : "Connecting Instagram"}
        </h1>
        <div className={`mt-5 rounded-2xl border p-4 text-sm ${statusStyles}`}>
          {status === "loading" && (
            <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          )}
          {message}
        </div>
        {status === "error" && (
          <button
            type="button"
            onClick={() => window.location.assign("/")}
            className="mt-6 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Return to AskOxy
          </button>
        )}
      </section>
    </main>
  );
}
