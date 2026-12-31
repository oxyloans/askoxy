import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Check,
  CheckCircle2,
  GraduationCap,
  Loader2,
  MapPin,
  Search,
  Award,
  X,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import BASE_URL from "../Config";
import {
  aprilImage,
  findUniversityInfo,
  UniversityInfo,
} from "./data/aprilIntakeUniversities";
import {
  getIntakeApplications,
  saveIntakeApplication,
} from "./data/aprilIntakeApplications";

/* ---------- API types ---------- */
interface ApiUniversity {
  id: string;
  name: string;
  logo: string | null;
  campusCity: string | null;
  website: string | null;
}
interface ApiCountry {
  id: string;
  name: string;
  countryCode: string;
  universities: ApiUniversity[];
}
interface StudyAbroadData {
  countries: ApiCountry[];
  studyLevels: string[];
  intake: { month: string; year: number; label: string };
}

interface UniversityCard extends ApiUniversity {
  countryName: string;
  info?: UniversityInfo;
}

const API = `${BASE_URL}/user-service/study-abroad`;

/* ---------- auth helpers ---------- */
const PENDING_KEY = "aprilIntakePendingApply";
const PENDING_TTL_MS = 60 * 60 * 1000; // resume within 1 hour of leaving for login

const getUserId = () =>
  localStorage.getItem("userId") ||
  sessionStorage.getItem("userId") ||
  localStorage.getItem("user_id") ||
  sessionStorage.getItem("user_id");

/** Best-effort prefill from what the login flow stores. */
const getStoredProfile = () => {
  let profile: any = {};
  try {
    profile = JSON.parse(localStorage.getItem("profileData") || "{}") || {};
  } catch {
    profile = {};
  }
  const rawMobile =
    localStorage.getItem("mobileNumber") ||
    localStorage.getItem("whatsappNumber") ||
    localStorage.getItem("userMobile") ||
    profile.mobileNumber ||
    profile.whatsappNumber ||
    "";
  const mobile = String(rawMobile).replace(/\D/g, "").slice(-10);
  const fullName =
    profile.fullName ||
    profile.name ||
    [profile.firstName, profile.lastName].filter(Boolean).join(" ") ||
    localStorage.getItem("userName") ||
    localStorage.getItem("userFirstName") ||
    "";
  const email =
    profile.email ||
    localStorage.getItem("email") ||
    localStorage.getItem("userEmail") ||
    localStorage.getItem("customerEmail") ||
    "";
  return { fullName: String(fullName), email: String(email), mobileNumber: mobile };
};

/* ---------- lead form ---------- */
// Sent with every lead but not shown in the form
const DEFAULT_COUNTRY_CODE = "+91";
const DEFAULT_CURRENT_COUNTRY = "India";

const EMPTY_FORM = {
  fullName: "",
  email: "",
  mobileNumber: "",
  whatsappNumber: "",
  preferredStudyCountry: "", // hidden: defaults to the API's country (UK)
  studyLevel: "",
  courseCategory: "",
  preferredCourse: "",
  highestQualification: "",
  graduationYear: "",
  percentageOrCgpa: "",
  additionalComments: "",
};
type LeadForm = typeof EMPTY_FORM;
type LeadField = keyof LeadForm;

const COURSE_CATEGORIES = [
  "Business Management",
  "Computer Science & IT",
  "Data Science & AI",
  "Cyber Security",
  "Engineering",
  "Finance & Accounting",
  "Marketing",
  "Health & Nursing",
  "Medicine & Life Sciences",
  "Law",
  "Psychology",
  "Arts & Design",
  "Media & Communication",
  "Hospitality & Tourism",
  "Education",
  "Other",
];

const QUALIFICATION_SUGGESTIONS = [
  "12th / Intermediate",
  "Diploma",
  "B.Tech",
  "B.E",
  "B.Sc",
  "B.Com",
  "BBA",
  "BCA",
  "B.A",
  "B.Pharm",
  "MBBS",
  "M.Tech",
  "MBA",
  "M.Sc",
];

const THIS_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 32 }, (_, i) => String(THIS_YEAR + 1 - i));

const MOBILE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,24}$/;

// Common misspellings of popular email domains
const EMAIL_DOMAIN_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmaill.com": "gmail.com",
  "yahooo.com": "yahoo.com",
  "yaho.com": "yahoo.com",
  "yahoo.co": "yahoo.com",
  "hotmial.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "outlok.com": "outlook.com",
  "outlook.co": "outlook.com",
  "rediffmial.com": "rediffmail.com",
};

const checkEmail = (v: string): string => {
  if (!v) return "Email is required";
  if (v.length > 100) return "Email is too long";
  if (!EMAIL_RE.test(v)) return "Enter a valid email address";
  const [local, domain] = v.toLowerCase().split("@");
  if (local.startsWith(".") || local.endsWith(".") || local.includes(".."))
    return "Enter a valid email address";
  if (EMAIL_DOMAIN_TYPOS[domain])
    return `Did you mean ${local}@${EMAIL_DOMAIN_TYPOS[domain]}?`;
  return "";
};

const checkMobile = (v: string, label: string): string => {
  if (!v) return `${label} is required`;
  if (!/^\d{10}$/.test(v)) return `${label} must be exactly 10 digits`;
  if (!MOBILE_RE.test(v)) return `${label} must start with 6, 7, 8 or 9`;
  if (/^(\d)\1{9}$/.test(v)) return `Enter a real ${label.toLowerCase()}`;
  return "";
};
const NAME_RE = /^[A-Za-z][A-Za-z .'-]{1,59}$/;
const SCORE_RE = /^(\d{1,3}(?:\.\d{1,2})?)\s*(%|cgpa|gpa)?$/i;

/** "78" / "78%" -> "78%", "7.8" / "7.8 cgpa" -> "7.8 CGPA"; null if invalid. */
const normalizeScore = (raw: string): string | null => {
  const m = raw.trim().match(SCORE_RE);
  if (!m) return null;
  const n = parseFloat(m[1]);
  const unit = (m[2] || "").toLowerCase();
  const isCgpa = unit === "cgpa" || unit === "gpa" || (!unit && n <= 10);
  if (isCgpa) return n > 0 && n <= 10 ? `${n} CGPA` : null;
  return n > 0 && n <= 100 ? `${n}%` : null;
};

const validateField = (
  name: LeadField | "universities",
  f: LeadForm,
  sameWhatsapp: boolean,
  selectedCount: number,
): string => {
  const v = name === "universities" ? "" : String(f[name] ?? "").trim();
  switch (name) {
    case "fullName":
      if (!v) return "Full name is required";
      if (!NAME_RE.test(v)) return "Use letters only (2–60 characters)";
      return "";
    case "email":
      return checkEmail(v);
    case "mobileNumber":
      return checkMobile(v, "Mobile number");
    case "whatsappNumber":
      return sameWhatsapp ? "" : checkMobile(v, "WhatsApp number");
    case "studyLevel":
      return v ? "" : "Select a study level";
    case "courseCategory":
      return v ? "" : "Select a course category";
    case "preferredCourse":
      if (!v) return "Preferred course is required";
      if (v.length < 2 || v.length > 100 || !/[A-Za-z]/.test(v))
        return "Enter a valid course name (2–100 characters)";
      return "";
    case "highestQualification":
      if (!v) return "Highest qualification is required";
      if (v.length < 2 || v.length > 60 || !/^[A-Za-z0-9 .,&()/'-]+$/.test(v))
        return "Enter a valid qualification (e.g. B.Tech)";
      return "";
    case "graduationYear": {
      if (!v) return "Select your year of passing";
      const y = Number(v);
      return y >= THIS_YEAR - 31 && y <= THIS_YEAR + 1 ? "" : "Select a valid year";
    }
    case "percentageOrCgpa":
      if (!v) return "Percentage or CGPA is required";
      return normalizeScore(v) ? "" : "Enter a percentage (e.g. 78%) or CGPA out of 10 (e.g. 7.8)";
    case "additionalComments":
      return v.length > 500 ? "Keep comments under 500 characters" : "";
    case "preferredStudyCountry":
      return v ? "" : "Study country is missing – please reload the page";
    case "universities":
      return selectedCount > 0 ? "" : "Select at least one university";
    default:
      return "";
  }
};

const VALIDATED_FIELDS: (LeadField | "universities")[] = [
  "fullName",
  "email",
  "mobileNumber",
  "whatsappNumber",
  "studyLevel",
  "courseCategory",
  "preferredCourse",
  "highestQualification",
  "graduationYear",
  "percentageOrCgpa",
  "additionalComments",
  "preferredStudyCountry",
  "universities",
];

/** Universities this user has already applied to for the given intake. */
const getAppliedIdSet = (intakeLabel?: string): Set<string> =>
  new Set(
    getIntakeApplications(getUserId())
      .filter((a) => !intakeLabel || a.intakeLabel === intakeLabel)
      .flatMap((a) => a.universities.map((u) => u.id)),
  );

interface AprilIntakeSectionProps {
  /** Rendered inside the student dashboard: tighter spacing. */
  embedded?: boolean;
  /** Overrides "View my applications" (e.g. switch dashboard tab in place). */
  onViewApplications?: () => void;
}

const AprilIntakeSection: React.FC<AprilIntakeSectionProps> = ({
  embedded = false,
  onViewApplications,
}) => {
  const navigate = useNavigate();
  const [data, setData] = useState<StudyAbroadData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [city, setCity] = useState("All");
  const [selected, setSelected] = useState<string[]>([]);
  const [appliedVersion, setAppliedVersion] = useState(0);
  const [notice, setNotice] = useState("");
  const [detail, setDetail] = useState<UniversityCard | null>(null);
  const [detailVariant, setDetailVariant] = useState(0);
  const [formOpen, setFormOpen] = useState(false);

  const [form, setForm] = useState<LeadForm>(EMPTY_FORM);
  const [sameWhatsapp, setSameWhatsapp] = useState(true);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [leadId, setLeadId] = useState("");
  // Snapshot shown on the success screen (the form and selection reset on submit)
  const [submitted, setSubmitted] = useState<{
    firstName: string;
    universities: UniversityCard[];
    studyLevel: string;
    course: string;
  } | null>(null);

  /* ---------- load ---------- */
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(API);
      const json = await res.json();
      if (!res.ok || !json?.success || !json?.data) {
        throw new Error(json?.message || "Unable to load universities");
      }
      const d: StudyAbroadData = json.data;
      setData(d);
      setForm((f) => ({
        ...f,
        preferredStudyCountry:
          f.preferredStudyCountry || d.countries?.[0]?.name || "",
      }));
    } catch (e: any) {
      setError(e?.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /* ---------- derived ---------- */
  const universities: UniversityCard[] = useMemo(
    () =>
      (data?.countries || []).flatMap((c) =>
        c.universities.map((u) => ({
          ...u,
          countryName: c.name,
          info: findUniversityInfo(u.name),
        })),
      ),
    [data],
  );

  const queryMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return universities.filter(
      (u) =>
        !q ||
        u.name.toLowerCase().includes(q) ||
        (u.campusCity || "").toLowerCase().includes(q),
    );
  }, [universities, query]);

  // Only cities that still have at least one matching university
  const cities = useMemo(
    () => [
      "All",
      ...(Array.from(
        new Set(queryMatches.map((u) => u.campusCity).filter(Boolean)),
      ).sort() as string[]),
    ],
    [queryMatches],
  );

  const activeCity = cities.includes(city) ? city : "All";

  const visible = useMemo(
    () =>
      queryMatches.filter(
        (u) => activeCity === "All" || u.campusCity === activeCity,
      ),
    [queryMatches, activeCity],
  );

  const selectedUnis = universities.filter((u) => selected.includes(u.id));
  const intakeLabel = data?.intake?.label || "April Intake";

  const toggle = (id: string) => {
    if (appliedIds.has(id)) return; // already applied for this intake
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };

  const openDetail = (u: UniversityCard) => {
    setDetailVariant(0);
    setDetail(u);
  };

  const appliedIds = useMemo(
    () => getAppliedIdSet(data?.intake?.label),
    // appliedVersion bumps after each successful submit
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, appliedVersion],
  );

  /* lock body scroll while a modal is open */
  useEffect(() => {
    const open = !!detail || formOpen;
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [detail, formOpen]);

  /* ---------- apply: sign in / sign up first ---------- */
  const openFormPrefilled = useCallback(() => {
    const stored = getStoredProfile();
    setForm((f) => ({
      ...f,
      fullName: f.fullName || stored.fullName,
      email: f.email || stored.email,
      mobileNumber: f.mobileNumber || stored.mobileNumber,
      whatsappNumber:
        f.whatsappNumber ||
        String(localStorage.getItem("whatsappNumber") || "")
          .replace(/\D/g, "")
          .slice(-10),
    }));
    setFormOpen(true);
  }, []);

  const startApply = (requested: string[] = selected) => {
    const ids = requested.filter((id) => !appliedIds.has(id));
    if (ids.length !== requested.length) setSelected(ids);
    if (ids.length === 0) {
      setNotice("You have already applied to the selected university for this intake.");
      return;
    }
    setNotice("");
    if (getUserId()) {
      openFormPrefilled();
      return;
    }
    // Not signed in: remember the selection, sign in / sign up, then come back here
    localStorage.setItem(PENDING_KEY, JSON.stringify({ ids, ts: Date.now() }));
    sessionStorage.setItem("redirectPath", "/studyabroad");
    sessionStorage.setItem("primaryType", "STUDENT");
    sessionStorage.setItem("fromStudyAbroad", "true");
    navigate("/whatsappregister?primaryType=STUDENT");
  };

  // Back from login: restore the selection and continue with the form
  useEffect(() => {
    if (!data) return;
    const raw = localStorage.getItem(PENDING_KEY);
    if (!raw) return;
    let pending: { ids?: string[]; ts?: number } = {};
    try {
      pending = JSON.parse(raw) || {};
    } catch {
      pending = {};
    }
    if (!pending.ts || Date.now() - pending.ts > PENDING_TTL_MS) {
      localStorage.removeItem(PENDING_KEY);
      return;
    }
    if (!getUserId()) return; // still not signed in – keep it for when they are
    localStorage.removeItem(PENDING_KEY);
    const valid = new Set(
      data.countries.flatMap((c) => c.universities.map((u) => u.id)),
    );
    const already = getAppliedIdSet(data.intake?.label);
    const wanted = (pending.ids || []).filter((id) => valid.has(id));
    const ids = wanted.filter((id) => !already.has(id));
    if (ids.length === 0) {
      if (wanted.length)
        setNotice("You have already applied to the selected university for this intake.");
      return;
    }
    setSelected(ids);
    document
      .getElementById("april-intake")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
    openFormPrefilled();
  }, [data, openFormPrefilled]);

  /* ---------- submit ---------- */
  const validate = () => {
    const e: Record<string, string> = {};
    for (const name of VALIDATED_FIELDS) {
      const msg = validateField(name, form, sameWhatsapp, selected.length);
      if (msg) e[name] = msg;
    }
    setFormErrors(e);
    if (Object.keys(e).length) {
      // bring the first invalid field into view
      const first = VALIDATED_FIELDS.find((n) => e[n]);
      document
        .getElementById(`lead-${first}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    return Object.keys(e).length === 0;
  };

  /** Re-check one field (on blur, or on change once it has shown an error). */
  const checkField = (name: LeadField, next: LeadForm = form, same = sameWhatsapp) =>
    setFormErrors((prev) => {
      const msg = validateField(name, next, same, selected.length);
      const copy = { ...prev };
      if (msg) copy[name] = msg;
      else delete copy[name];
      return copy;
    });

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (submitting || !validate()) return;
    const duplicates = selectedUnis.filter((u) => appliedIds.has(u.id));
    if (duplicates.length) {
      setSubmitError(
        `You have already applied to ${duplicates.map((u) => u.name).join(", ")} for this intake. Remove ${duplicates.length > 1 ? "them" : "it"} to continue.`,
      );
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    const mobile = form.mobileNumber.trim();
    const payload = {
      fullName: form.fullName.trim().replace(/\s+/g, " "),
      email: form.email.trim().toLowerCase(),
      mobileNumber: mobile,
      whatsappNumber: sameWhatsapp ? mobile : form.whatsappNumber.trim(),
      countryCode: DEFAULT_COUNTRY_CODE,
      currentCountry: DEFAULT_CURRENT_COUNTRY,
      preferredStudyCountry: form.preferredStudyCountry,
      universityIds: selected,
      courseCategory: form.courseCategory,
      preferredCourse: form.preferredCourse.trim(),
      studyLevel: form.studyLevel,
      highestQualification: form.highestQualification.trim(),
      graduationYear: Number(form.graduationYear),
      percentageOrCgpa: normalizeScore(form.percentageOrCgpa) || form.percentageOrCgpa.trim(),
      additionalComments: form.additionalComments.trim(),
      userId: getUserId() || undefined,
    };
    try {
      const res = await fetch(`${API}/leads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || "Could not submit your details");
      }
      const d = json.data;
      const newLeadId: string =
        typeof d === "string"
          ? d
          : d?.leadId || d?.leadID || d?.id || d?.referenceId || `local-${Date.now()}`;
      // Keep a copy for Dashboard → My Applications (no list-my-leads API yet)
      saveIntakeApplication(getUserId(), {
        leadId: newLeadId,
        submittedAt: new Date().toISOString(),
        intakeLabel,
        studyLevel: form.studyLevel,
        country: form.preferredStudyCountry,
        universities: selectedUnis.map((u) => ({
          id: u.id,
          name: u.name,
          logo: u.logo,
          campusCity: u.campusCity,
        })),
      });
      setAppliedVersion((v) => v + 1);
      setSubmitted({
        firstName: payload.fullName.split(" ")[0],
        universities: selectedUnis,
        studyLevel: form.studyLevel,
        course: payload.preferredCourse,
      });
      setLeadId(newLeadId);
      setSelected([]);
      setForm((f) => ({
        ...EMPTY_FORM,
        preferredStudyCountry: f.preferredStudyCountry,
        studyLevel: f.studyLevel,
      }));
      setSameWhatsapp(true);
    } catch (e: any) {
      setSubmitError(e?.message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const closeForm = () => {
    setFormOpen(false);
    setLeadId("");
    setSubmitted(null);
    setSubmitError("");
    setFormErrors({});
  };

  const field = (name: LeadField, clean?: (v: string) => string) => ({
    id: `lead-${name}`,
    name,
    value: form[name],
    "aria-invalid": !!formErrors[name],
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
    ) => {
      const value = clean ? clean(e.target.value) : e.target.value;
      const next = { ...form, [name]: value };
      setForm(next);
      if (formErrors[name]) checkField(name, next);
    },
    onBlur: () => checkField(name),
  });

  const digitsOnly = (v: string) => v.replace(/\D/g, "").slice(0, 10);

  const FieldError: React.FC<{ name: string }> = ({ name }) =>
    formErrors[name] ? (
      <p className="mt-1 text-xs text-red-600">{formErrors[name]}</p>
    ) : null;

  const Label: React.FC<{ htmlFor: string; children: React.ReactNode; optional?: boolean }> = ({
    htmlFor,
    children,
    optional,
  }) => (
    <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-gray-700">
      {children}
      {optional ? (
        <span className="ml-1 text-xs font-normal text-gray-400">(optional)</span>
      ) : (
        <span className="ml-0.5 text-red-500">*</span>
      )}
    </label>
  );

  const inputCls = (name: string) =>
    `w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 ${
      formErrors[name] ? "border-red-400" : "border-gray-300"
    }`;

  /* ---------- render ---------- */
  return (
    <section
      id="april-intake"
      className={`relative ${
        embedded
          ? "rounded-2xl bg-white py-8 shadow-sm ring-1 ring-gray-100"
          : "bg-gradient-to-b from-purple-50 via-white to-white py-14 sm:py-20"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            Study in the UK this{" "}
            <span className="bg-gradient-to-r from-purple-700 to-fuchsia-500 bg-clip-text text-transparent">
              {data?.intake ? `${data.intake.month} ${data.intake.year}` : "April"}
            </span>
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-balance text-base text-gray-600">
            <span className="font-semibold text-purple-700">Explore top UK universities</span>,
            discover courses and scholarships that fit your goals, and get{" "}
            <span className="font-semibold text-purple-700">dedicated counsellor support</span>{" "}
            at every step of your application.
          </p>
        </div>

        {/* Loading / error */}
        {loading && (
          <div className="mt-14 flex flex-col items-center gap-3 text-purple-700">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p className="text-sm">Loading universities…</p>
          </div>
        )}
        {!loading && error && (
          <div className="mx-auto mt-12 max-w-md rounded-xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-sm text-red-700">{error}</p>
            <button
              onClick={load}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700"
            >
              <RefreshCw className="h-4 w-4" /> Retry
            </button>
          </div>
        )}

        {!loading && !error && data && (
          <>
            {/* Filters */}
            <div className="mx-auto mt-10 flex max-w-6xl flex-col items-center gap-4">
              <div className="relative w-full max-w-xl">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search university or city"
                  className="w-full rounded-full border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
              </div>
              <div className="flex w-full flex-wrap justify-center gap-1.5 sm:gap-2">
                {cities.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCity(c)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition sm:text-sm ${
                      activeCity === c
                        ? "bg-purple-600 text-white shadow"
                        : "bg-white text-gray-700 ring-1 ring-gray-200 hover:ring-purple-300"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {notice && (
              <div className="mx-auto mt-6 flex max-w-3xl items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <span>{notice}</span>
                <button
                  onClick={() => setNotice("")}
                  aria-label="Dismiss"
                  className="shrink-0 rounded p-0.5 hover:bg-amber-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Cards */}
            {visible.length === 0 ? (
              <p className="mt-12 text-center text-gray-500">
                No universities match your search.
              </p>
            ) : (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((u) => {
                  const isSel = selected.includes(u.id);
                  const isApplied = appliedIds.has(u.id);
                  const slug = u.info?.slug;
                  const photo = slug ? aprilImage(slug, "photo") : undefined;
                  const logo = slug ? aprilImage(slug, "logo") : undefined;
                  return (
                    <article
                      key={u.id}
                      className={`group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 transition hover:-translate-y-1 hover:shadow-xl ${
                        isApplied
                          ? "ring-2 ring-green-500"
                          : isSel
                            ? "ring-2 ring-purple-500"
                            : "ring-gray-200"
                      }`}
                    >
                      {/* Photo */}
                      <div className="relative h-44 bg-gradient-to-br from-purple-100 to-fuchsia-50">
                        {photo ? (
                          <img
                            src={photo}
                            alt={`${u.name} campus`}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="relative flex h-full items-center justify-center overflow-hidden bg-gradient-to-br from-purple-600 via-purple-500 to-fuchsia-500">
                            <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
                            <div className="absolute -bottom-12 -right-8 h-44 w-44 rounded-full bg-white/10" />
                            {u.logo ? (
                              <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-white p-3 shadow-lg">
                                <img
                                  src={logo || u.logo}
                                  alt=""
                                  className="max-h-full max-w-full object-contain"
                                />
                              </div>
                            ) : (
                              <GraduationCap className="relative h-14 w-14 text-white/80" />
                            )}
                          </div>
                        )}
                        {photo && (
                          <div className="absolute bottom-3 left-3 flex h-12 w-32 items-center justify-center rounded-lg bg-white/95 p-1.5 shadow-md ring-1 ring-black/5">
                            <img
                              src={logo || u.logo || ""}
                              alt={`${u.name} logo`}
                              loading="lazy"
                              className="max-h-full max-w-full object-contain"
                              onError={(e) =>
                                ((e.target as HTMLImageElement).style.visibility = "hidden")
                              }
                            />
                          </div>
                        )}
                        {!isApplied && (
                          <button
                            onClick={() => toggle(u.id)}
                            aria-pressed={isSel}
                            aria-label={`${isSel ? "Deselect" : "Select"} ${u.name}`}
                            className={`absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 shadow-md ring-2 ring-white/70 transition ${
                              isSel
                                ? "border-purple-600 bg-purple-600 text-white"
                                : "border-purple-300 bg-white text-purple-300 hover:border-purple-500 hover:text-purple-500"
                            }`}
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      {/* Body */}
                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="text-lg font-bold leading-snug text-gray-900">
                          {u.name}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-500">
                          <MapPin className="h-4 w-4 shrink-0 text-purple-500" />
                          {u.campusCity ? `${u.campusCity}, ` : ""}
                          {u.countryName}
                        </p>

                        <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-gray-600">
                          {u.info
                            ? u.info.description
                            : "Talk to our counsellors to learn more about this university."}
                        </p>

                        <div className="mt-auto flex gap-3 pt-5">
                          {isApplied ? (
                            <button
                              disabled
                              className="flex-1 cursor-not-allowed rounded-lg bg-green-50 px-3 py-2 text-sm font-semibold text-green-700 ring-1 ring-green-200"
                            >
                              Applied ✓
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                const ids = selected.includes(u.id)
                                  ? selected
                                  : [...selected, u.id];
                                setSelected(ids);
                                startApply(ids);
                              }}
                              className="flex-1 rounded-lg bg-purple-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-purple-700"
                            >
                              Apply now
                            </button>
                          )}
                          {u.info && (
                            <button
                              onClick={() => openDetail(u)}
                              className="flex-1 rounded-lg border border-purple-200 px-3 py-2 text-sm font-semibold text-purple-700 hover:bg-purple-50"
                            >
                              View details
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Sticky selection bar */}
      {selected.length > 0 && !formOpen && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-purple-200 bg-white/95 px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <p className="text-sm text-gray-700">
              <span className="font-bold text-purple-700">{selected.length}</span>{" "}
              {selected.length === 1 ? "university" : "universities"} selected
              for {intakeLabel}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setSelected([])}
                className="rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-100"
              >
                Clear
              </button>
              <button
                onClick={() => startApply()}
                className="rounded-lg bg-purple-600 px-5 py-2 text-sm font-semibold text-white hover:bg-purple-700"
              >
                Apply now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Details modal */}
      {detail && detail.info && (
        <DetailModal
          uni={detail}
          info={detail.info}
          intakeLabel={intakeLabel}
          variant={detailVariant}
          setVariant={setDetailVariant}
          selected={selected.includes(detail.id)}
          applied={appliedIds.has(detail.id)}
          onToggle={() => toggle(detail.id)}
          onClose={() => setDetail(null)}
          onApply={() => {
            const ids = selected.includes(detail.id)
              ? selected
              : [...selected, detail.id];
            setSelected(ids);
            setDetail(null);
            startApply(ids);
          }}
        />
      )}

      {/* Lead form modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
          onClick={closeForm}
        >
          <div
            className={`max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl ${
              leadId ? "max-w-md" : "max-w-2xl p-6"
            }`}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            {!leadId && (
              <div className="flex items-start justify-between">
                <h3 className="text-xl font-bold text-gray-900">
                  Apply for {intakeLabel}
                </h3>
                <button
                  onClick={closeForm}
                  aria-label="Close"
                  className="rounded-full p-1 text-gray-500 hover:bg-gray-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}

            {leadId ? (
              <div>
                {/* Celebration header */}
                <div className="relative overflow-hidden bg-gradient-to-br from-purple-700 via-purple-600 to-fuchsia-500 px-5 pb-4 pt-5 text-center text-white">
                  <div className="absolute -left-8 -top-8 h-24 w-24 rounded-full bg-white/10" />
                  <div className="absolute -bottom-10 -right-6 h-28 w-28 rounded-full bg-white/10" />
                  <button
                    onClick={closeForm}
                    aria-label="Close"
                    className="absolute right-3 top-3 rounded-full p-1.5 text-white/90 hover:bg-white/20"
                  >
                    <X className="h-5 w-5" />
                  </button>
                  <div className="relative mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-lg ring-4 ring-white/30">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500">
                      <Check className="h-5 w-5 text-white" strokeWidth={3} />
                    </span>
                  </div>
                  <h3 className="relative mt-2 text-lg font-extrabold">
                    Application submitted!
                  </h3>
                  <p className="relative mt-0.5 text-xs text-white/90">
                    {submitted?.firstName ? `Thank you, ${submitted.firstName}. ` : "Thank you! "}
                    Your {intakeLabel.replace(/\s*intake$/i, "")} application has been received.
                  </p>
                </div>

                <div className="space-y-3 p-4">
                  {/* What was submitted */}
                  {submitted && (
                    <div className="rounded-xl border border-purple-100 bg-purple-50/60 p-3">
                      <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-purple-700">
                        Applied to {submitted.universities.length}{" "}
                        {submitted.universities.length === 1 ? "university" : "universities"}
                      </p>
                      <ul className="space-y-2">
                        {submitted.universities.map((u) => {
                          const logo = (u.info && aprilImage(u.info.slug, "logo")) || u.logo;
                          return (
                            <li key={u.id} className="flex items-center gap-3">
                              <span className="flex h-8 w-12 shrink-0 items-center justify-center rounded-md bg-white p-1 ring-1 ring-purple-100">
                                {logo ? (
                                  <img src={logo} alt="" className="max-h-full max-w-full object-contain" />
                                ) : (
                                  <GraduationCap className="h-4 w-4 text-purple-500" />
                                )}
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-semibold text-gray-900">{u.name}</span>
                                {u.campusCity && (
                                  <span className="block text-xs text-gray-500">{u.campusCity}, {u.countryName}</span>
                                )}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  {/* Next steps */}
                  <p className="text-xs text-gray-500">
                    <span className="font-semibold text-purple-700">Next:</span> Counsellor call → Profile review → Application support
                  </p>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                      onClick={() => {
                        closeForm();
                        if (onViewApplications) onViewApplications();
                        else
                          navigate("/student-dashboard", {
                            state: { activeTab: "applications" },
                          });
                      }}
                      className="flex-1 rounded-lg bg-gradient-to-r from-purple-600 to-fuchsia-500 whitespace-nowrap px-3 py-2 text-sm font-semibold text-white shadow-sm hover:from-purple-700 hover:to-fuchsia-600"
                    >
                      Track in My Applications
                    </button>
                    <button
                      onClick={closeForm}
                      className="flex-1 rounded-lg border border-purple-200 whitespace-nowrap px-3 py-2 text-sm font-semibold text-purple-700 hover:bg-purple-50"
                    >
                      Explore more
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-4 space-y-6" noValidate>
                {/* Personal details */}
                <fieldset className="space-y-4">
                  <legend className="mb-3 text-xs font-bold uppercase tracking-wide text-purple-700">
                    Personal details
                  </legend>
                  <div>
                    <Label htmlFor="lead-fullName">Full name</Label>
                    <input {...field("fullName")} maxLength={60} className={inputCls("fullName")} autoComplete="name" placeholder="As per passport" />
                    <FieldError name="fullName" />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="lead-email">Email</Label>
                      <input {...field("email")} type="email" maxLength={100} className={inputCls("email")} autoComplete="email" placeholder="you@example.com" />
                      <FieldError name="email" />
                    </div>
                    <div>
                      <Label htmlFor="lead-mobileNumber">Mobile number</Label>
                      <div className="flex">
                        <span className="inline-flex items-center rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 px-3 text-sm text-gray-600">
                          {DEFAULT_COUNTRY_CODE}
                        </span>
                        <input
                          {...field("mobileNumber", digitsOnly)}
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          placeholder="9876543210"
                          className={`${inputCls("mobileNumber")} rounded-l-none`}
                          autoComplete="tel-national"
                        />
                      </div>
                      <FieldError name="mobileNumber" />
                    </div>
                  </div>
                  <div>
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                      <input
                        type="checkbox"
                        checked={sameWhatsapp}
                        onChange={(e) => {
                          setSameWhatsapp(e.target.checked);
                          checkField("whatsappNumber", form, e.target.checked);
                        }}
                        className="h-4 w-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                      />
                      WhatsApp number is the same as mobile number
                    </label>
                    {!sameWhatsapp && (
                      <div className="mt-3">
                        <Label htmlFor="lead-whatsappNumber">WhatsApp number</Label>
                        <div className="flex">
                          <span className="inline-flex items-center rounded-l-lg border border-r-0 border-gray-300 bg-gray-50 px-3 text-sm text-gray-600">
                            {DEFAULT_COUNTRY_CODE}
                          </span>
                          <input
                            {...field("whatsappNumber", digitsOnly)}
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            placeholder="9876543210"
                            className={`${inputCls("whatsappNumber")} rounded-l-none`}
                          />
                        </div>
                        <FieldError name="whatsappNumber" />
                      </div>
                    )}
                  </div>
                </fieldset>

                {/* Study preference */}
                <fieldset className="space-y-4">
                  <legend className="mb-3 text-xs font-bold uppercase tracking-wide text-purple-700">
                    Study preference
                  </legend>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="lead-studyLevel">Study level</Label>
                      <select {...field("studyLevel")} className={inputCls("studyLevel")}>
                        <option value="">Select level</option>
                        {(data?.studyLevels || [])
                          .filter((l) => !/^other/i.test(l))
                          .map((l) => (
                            <option key={l} value={l}>{l}</option>
                          ))}
                      </select>
                      <FieldError name="studyLevel" />
                    </div>
                    <div>
                      <Label htmlFor="lead-courseCategory">Course category</Label>
                      <select {...field("courseCategory")} className={inputCls("courseCategory")}>
                        <option value="">Select category</option>
                        {COURSE_CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <FieldError name="courseCategory" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="lead-preferredCourse">Preferred course</Label>
                    <input {...field("preferredCourse")} maxLength={100} className={inputCls("preferredCourse")} placeholder="e.g. MSc International Business" />
                    <FieldError name="preferredCourse" />
                  </div>
                </fieldset>

                {/* Academic background */}
                <fieldset className="space-y-4">
                  <legend className="mb-3 text-xs font-bold uppercase tracking-wide text-purple-700">
                    Academic background
                  </legend>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <Label htmlFor="lead-highestQualification">Highest qualification</Label>
                      <input
                        {...field("highestQualification")}
                        list="lead-qualification-options"
                        maxLength={60}
                        className={inputCls("highestQualification")}
                        placeholder="e.g. B.Tech"
                      />
                      <datalist id="lead-qualification-options">
                        {QUALIFICATION_SUGGESTIONS.map((q) => (
                          <option key={q} value={q} />
                        ))}
                      </datalist>
                      <FieldError name="highestQualification" />
                    </div>
                    <div>
                      <Label htmlFor="lead-graduationYear">Year of passing</Label>
                      <select {...field("graduationYear")} className={inputCls("graduationYear")}>
                        <option value="">Select year</option>
                        {YEAR_OPTIONS.map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                      <FieldError name="graduationYear" />
                    </div>
                    <div>
                      <Label htmlFor="lead-percentageOrCgpa">Percentage / CGPA</Label>
                      <input {...field("percentageOrCgpa")} maxLength={12} className={inputCls("percentageOrCgpa")} placeholder="78% or 7.8" />
                      <FieldError name="percentageOrCgpa" />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="lead-additionalComments" optional>
                      Additional comments
                    </Label>
                    <textarea
                      {...field("additionalComments")}
                      rows={3}
                      maxLength={500}
                      className={inputCls("additionalComments")}
                      placeholder="e.g. Need scholarship details"
                    />
                    <div className="flex justify-between">
                      <FieldError name="additionalComments" />
                      <span className="ml-auto mt-1 text-xs text-gray-400">
                        {form.additionalComments.length}/500
                      </span>
                    </div>
                  </div>
                </fieldset>

                {/* Universities */}
                <div id="lead-universities">
                  <p className="mb-1 text-sm font-medium text-gray-700">
                    Selected universities ({selectedUnis.length})
                    <span className="ml-0.5 text-red-500">*</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedUnis.map((u) => (
                      <span
                        key={u.id}
                        className="inline-flex items-center gap-1 rounded-full bg-purple-50 py-1 pl-3 pr-1.5 text-xs font-medium text-purple-800"
                      >
                        {u.name}
                        <button
                          type="button"
                          onClick={() => toggle(u.id)}
                          aria-label={`Remove ${u.name}`}
                          className="rounded-full p-0.5 hover:bg-purple-200"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <FieldError name="universities" />
                  <FieldError name="preferredStudyCountry" />
                </div>

                {submitError && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{submitError}</p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-purple-600 py-3 text-sm font-semibold text-white hover:bg-purple-700 disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? "Submitting…" : "Submit application"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

/* ---------- Details modal ---------- */
interface DetailProps {
  uni: UniversityCard;
  info: UniversityInfo;
  intakeLabel: string;
  variant: number;
  setVariant: (i: number) => void;
  selected: boolean;
  applied: boolean;
  onToggle: () => void;
  onClose: () => void;
  onApply: () => void;
}

const Panel: React.FC<{
  icon: React.ReactNode;
  title: string;
  className?: string;
  children: React.ReactNode;
}> = ({ icon, title, className = "", children }) => (
  <div className={`rounded-xl border border-gray-100 bg-white p-4 shadow-sm ${className}`}>
    <div className="mb-3 flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100 text-purple-700">
        {icon}
      </span>
      <h4 className="text-sm font-bold uppercase tracking-wide text-gray-800">{title}</h4>
    </div>
    <div className="text-sm text-gray-700">{children}</div>
  </div>
);

const Stat: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({
  icon,
  label,
  value,
}) => (
  <div className="rounded-xl bg-purple-50 p-3">
    <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-purple-600">
      {icon}
      {label}
    </div>
    <div className="mt-1 text-sm font-bold leading-snug text-gray-900">{value}</div>
  </div>
);

const BulletList: React.FC<{ items: string[]; icon?: React.ReactNode }> = ({ items, icon }) => (
  <ul className="space-y-2">
    {items.map((i) => (
      <li key={i} className="flex items-start gap-2">
        <span className="mt-0.5 shrink-0 text-purple-600">
          {icon || <Check className="h-4 w-4" />}
        </span>
        <span>{i}</span>
      </li>
    ))}
  </ul>
);

const Chips: React.FC<{ items: string[] }> = ({ items }) => (
  <div className="flex flex-wrap gap-1.5">
    {items.map((p) => (
      <span
        key={p}
        className="rounded-full bg-purple-50 px-3 py-1 text-xs font-medium text-purple-800 ring-1 ring-purple-100"
      >
        {p}
      </span>
    ))}
  </div>
);

const DetailModal: React.FC<DetailProps> = ({
  uni,
  info,
  intakeLabel,
  variant,
  setVariant,
  selected,
  applied,
  onToggle,
  onClose,
  onApply,
}) => {
  const v = info.variants?.[variant];
  const logo = aprilImage(info.slug, "logo") || uni.logo || undefined;
  const photo = aprilImage(v?.slug || info.slug, "photo");
  const ug = v?.tuitionUG || info.tuitionUG;
  const pg = v?.tuitionPG || info.tuitionPG;
  const location = v?.location || info.locations;

  // "UG: a, b" / "PG: c, d" entries become labelled chip groups
  const grouped = info.programmes.every((p) => /^(UG|PG):/.test(p));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl bg-gray-50 shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Banner */}
        <div className="relative h-40 shrink-0 bg-gradient-to-br from-purple-700 to-fuchsia-600 sm:h-48">
          {photo && (
            <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 rounded-full bg-white/90 p-1.5 text-gray-700 shadow hover:bg-white"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="absolute inset-x-0 bottom-0 flex items-end gap-4 p-4 sm:p-5">
            {logo && (
              <div className="flex h-14 w-28 shrink-0 items-center justify-center rounded-lg bg-white p-2 shadow-lg sm:h-16 sm:w-36">
                <img src={logo} alt="" className="max-h-full max-w-full object-contain" />
              </div>
            )}
            <div className="min-w-0 text-white">
              <h3 className="text-xl font-extrabold leading-tight sm:text-2xl">{uni.name}</h3>
              <p className="mt-0.5 text-sm text-white/90">{info.tagline}</p>
            </div>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          <p className="text-sm leading-relaxed text-gray-700 sm:text-base">
            {info.description}
          </p>

          {info.variants && (
            <div className="flex flex-wrap gap-2">
              {info.variants.map((x, i) => (
                <button
                  key={x.slug}
                  onClick={() => setVariant(i)}
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                    variant === i
                      ? "bg-purple-600 text-white shadow"
                      : "bg-white text-gray-700 ring-1 ring-gray-200 hover:ring-purple-300"
                  }`}
                >
                  {x.label}
                </button>
              ))}
            </div>
          )}

          {/* Quick facts */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat icon={<Calendar className="h-3.5 w-3.5" />} label="Intake" value={intakeLabel.replace(/\s*intake$/i, "")} />
            <Stat icon={<MapPin className="h-3.5 w-3.5" />} label="City" value={uni.campusCity || uni.countryName} />
            <Stat icon={<Wallet className="h-3.5 w-3.5" />} label="UG tuition" value={ug || "Course-specific"} />
            <Stat icon={<Wallet className="h-3.5 w-3.5" />} label="PG tuition" value={pg || "Course-specific"} />
          </div>

          {/* Fee notes only add value next to actual fee figures */}
          {(info.netFees || (info.tuitionNote && (ug || pg))) && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              {info.netFees && (
                <p>
                  <span className="font-bold">Net fees: </span>
                  {info.netFees}
                </p>
              )}
              {info.tuitionNote && (ug || pg) && (
                <p className={info.netFees ? "mt-1 text-xs" : ""}>{info.tuitionNote}</p>
              )}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <Panel icon={<MapPin className="h-4 w-4" />} title="Campus / location" className="md:col-span-2">
              {location}
            </Panel>

            <Panel icon={<GraduationCap className="h-4 w-4" />} title="Programmes offered" className="md:col-span-2">
              {grouped ? (
                <div className="space-y-3">
                  {info.programmes.map((p) => {
                    const [lvl, rest] = [p.slice(0, 2), p.slice(3).trim()];
                    return (
                      <div key={p}>
                        <p className="mb-1.5 text-xs font-bold text-gray-500">
                          {lvl === "UG" ? "Undergraduate" : "Postgraduate"}
                        </p>
                        <Chips items={rest.split(/,\s*(?![^()]*\))/)} />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <Chips items={info.programmes} />
              )}
            </Panel>

            <Panel icon={<Check className="h-4 w-4" />} title="Why this university">
              <BulletList items={info.highlights} />
            </Panel>

            <Panel icon={<Award className="h-4 w-4" />} title="Scholarships">
              <BulletList items={info.scholarships} icon={<Award className="h-4 w-4" />} />
            </Panel>

            {info.entry && (
              <Panel icon={<CheckCircle2 className="h-4 w-4" />} title="Entry requirements" className="md:col-span-2">
                <BulletList items={info.entry} />
              </Panel>
            )}
          </div>

          {info.photoCredit && (
            <p className="text-xs text-gray-400">{info.photoCredit}</p>
          )}

          {uni.website && (
            <a
              href={uni.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-sm font-semibold text-purple-700 hover:underline"
            >
              Visit official website ↗
            </a>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col gap-2 border-t bg-white px-5 py-3 sm:flex-row sm:justify-end">
          {applied ? (
            <button
              disabled
              className="cursor-not-allowed rounded-lg bg-green-50 px-5 py-2.5 text-sm font-semibold text-green-700 ring-1 ring-green-200"
            >
              Already applied for {intakeLabel.replace(/\s*intake$/i, "")} ✓
            </button>
          ) : (
            <>
              <button
                onClick={onToggle}
                className="rounded-lg border border-purple-200 px-4 py-2.5 text-sm font-semibold text-purple-700 hover:bg-purple-50"
              >
                {selected ? "Remove from selection" : "Add to selection"}
              </button>
              <button
                onClick={onApply}
                className="rounded-lg bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-700"
              >
                Apply for {intakeLabel.replace(/\s*intake$/i, "")}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AprilIntakeSection;
