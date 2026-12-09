import React, { useState } from "react";
import { Input, Button, Select, message } from "antd";
import type { IconType } from "react-icons";
import dayjs from "dayjs";
import {
  RiPhoneFindLine,
  RiPhoneLine,
  RiUser3Line,
  RiApps2Line,
  RiCheckboxCircleLine,
  RiAddLine,
  RiCloseLine,
  RiUserAddLine,
  RiShieldCheckLine,
  RiUserFollowLine,
  RiTruckLine,
  RiCake2Line,
  RiRefund2Line,
  RiQuestionAnswerLine,
  RiUserStarLine,
  RiCalendarCheckLine,
  RiFileTextLine,
  RiPriceTag3Line,
  RiSparklingLine,
  RiRefreshLine,
} from "react-icons/ri";
import { placeOutboundCall } from "../api";
import {
  PLATFORMS,
  PLATFORM_LABELS,
  Platform,
  OUTBOUND_SCENARIOS,
  OUTBOUND_SCENARIO_LABELS,
  OutboundScenario,
} from "../types";
import VoiceAdminLayout from "./VoiceAdminLayout";

const PLATFORM_DOT: Record<Platform, string> = {
  TVRADHAKRISHNA: "bg-purple-500",
  OXYLOANS: "bg-blue-500",
  ASKOXY: "bg-violet-500",
  OXYGOLD: "bg-amber-500",
  OXYBRICK: "bg-orange-500",
  OXYFINSERV: "bg-teal-500",
  OXYJOURNEYS: "bg-rose-500",
  STUDYABROAD: "bg-cyan-500",
  OXYBFSAI: "bg-pink-500",
  OXYGLOBAL: "bg-emerald-500",
  DEFAULT: "bg-slate-400",
};

const SCENARIO_META: Record<
  OutboundScenario,
  { icon: IconType; color: string; pill: string }
> = {
  CALL_FOLLOWUP: {
    icon: RiPhoneLine,
    color: "text-blue-600",
    pill: "bg-blue-50 text-blue-700 border-blue-200",
  },
  EMI_REMINDER: {
    icon: RiCalendarCheckLine,
    color: "text-rose-600",
    pill: "bg-rose-50 text-rose-700 border-rose-200",
  },
  KYC_PENDING: {
    icon: RiShieldCheckLine,
    color: "text-amber-600",
    pill: "bg-amber-50 text-amber-800 border-amber-200",
  },
  LEAD_FOLLOWUP: {
    icon: RiUserFollowLine,
    color: "text-emerald-600",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  ORDER_STATUS_UPDATE: {
    icon: RiTruckLine,
    color: "text-cyan-600",
    pill: "bg-cyan-50 text-cyan-700 border-cyan-200",
  },
  BIRTHDAY_WISH: {
    icon: RiCake2Line,
    color: "text-pink-600",
    pill: "bg-pink-50 text-pink-700 border-pink-200",
  },
  RECOVERY: {
    icon: RiRefund2Line,
    color: "text-red-600",
    pill: "bg-red-50 text-red-700 border-red-200",
  },
  USER_QUERY: {
    icon: RiQuestionAnswerLine,
    color: "text-violet-600",
    pill: "bg-violet-50 text-violet-700 border-violet-200",
  },
  REGISTRATION_ONBOARDING: {
    icon: RiUserAddLine,
    color: "text-indigo-600",
    pill: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  CUSTOMER_ACQUISITION: {
    icon: RiUserStarLine,
    color: "text-teal-600",
    pill: "bg-teal-50 text-teal-700 border-teal-200",
  },
};

const SCENARIO_FIELD_SUGGESTIONS: Record<OutboundScenario, string[]> = {
  CALL_FOLLOWUP: ["Previous Call Date", "Follow-up Reason", "Agent Notes"],
  EMI_REMINDER: ["Loan Account No", "EMI Amount", "Due Date"],
  KYC_PENDING: ["Document Type", "Pending Since"],
  LEAD_FOLLOWUP: ["Lead Source", "Area of Interest"],
  ORDER_STATUS_UPDATE: ["Order ID", "Expected Delivery Date"],
  BIRTHDAY_WISH: ["Customer Name", "Date of Birth"],
  RECOVERY: ["Loan Account No", "Outstanding Amount", "Due Date"],
  USER_QUERY: ["User Name", "Query", "Context"],
  REGISTRATION_ONBOARDING: [],
  CUSTOMER_ACQUISITION: [],
};

interface RegistrationDetails {
  customerId: string;
  customerType: string;
  registrationStatus: string;
  kycStatus: string;
  panStatus: string;
  bankStatus: string;
  referred: string;
  referredBy: string;
  pendingRequirements: string;
}

const REGISTRATION_FIELDS: {
  key: keyof RegistrationDetails;
  label: string;
  placeholder: string;
  required?: boolean;
}[] = [
  {
    key: "customerId",
    label: "Customer ID",
    placeholder: "e.g. TEST12345",
    required: true,
  },
  {
    key: "customerType",
    label: "Customer Type",
    placeholder: "e.g. BORROWER or LENDER",
  },
  {
    key: "registrationStatus",
    label: "Registration Status",
    placeholder: "e.g. COMPLETED",
  },
  { key: "kycStatus", label: "KYC Status", placeholder: "e.g. COMPLETED" },
  { key: "panStatus", label: "PAN Status", placeholder: "e.g. PENDING" },
  { key: "bankStatus", label: "Bank Status", placeholder: "e.g. COMPLETED" },
  { key: "referred", label: "Referred", placeholder: "e.g. true or false" },
  { key: "referredBy", label: "Referred By", placeholder: "e.g. Gopal Krishna" },
  {
    key: "pendingRequirements",
    label: "Pending Requirements",
    placeholder: "e.g. PAN card",
  },
];

const emptyRegistration = (): RegistrationDetails => ({
  customerId: "",
  customerType: "",
  registrationStatus: "",
  kycStatus: "",
  panStatus: "",
  bankStatus: "",
  referred: "",
  referredBy: "",
  pendingRequirements: "",
});

interface CustomField {
  id: string;
  label: string;
  value: string;
}

const slugify = (label: string) =>
  label
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "");

const emptyField = (): CustomField => ({
  id: crypto.randomUUID(),
  label: "",
  value: "",
});

const normalizeCallerNumber = (raw: string): string => {
  let digits = raw.trim().replace(/\D/g, "");
  if (digits.length === 12) {
    digits = digits.slice(-10);
  }
  if (!digits.startsWith("0")) {
    digits = `0${digits}`;
  }
  return digits;
};

const MakeCall: React.FC = () => {
  const [platform, setPlatform] = useState<Platform>(PLATFORMS[0]);
  const [scenario, setScenario] = useState<OutboundScenario>(
    OUTBOUND_SCENARIOS[0],
  );
  const [phoneNumber, setPhoneNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [userQuery, setUserQuery] = useState("");
  const [registration, setRegistration] = useState<RegistrationDetails>(
    emptyRegistration(),
  );
  const [customFields, setCustomFields] = useState<CustomField[]>([
    emptyField(),
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<{
    phoneNumber: string;
    customerName: string;
    platform: Platform;
    scenario: OutboundScenario;
    placedAt: string;
  } | null>(null);

  const isRegistration = scenario === "REGISTRATION_ONBOARDING";
  const activeMeta = SCENARIO_META[scenario];
  const ActiveScenarioIcon = activeMeta.icon;

  const updateRegistration = (key: keyof RegistrationDetails, value: string) => {
    setRegistration((prev) => ({ ...prev, [key]: value }));
  };

  const addCustomField = () => {
    setCustomFields((prev) => [...prev, emptyField()]);
  };

  const removeCustomField = (id: string) => {
    setCustomFields((prev) =>
      prev.length > 1 ? prev.filter((f) => f.id !== id) : prev,
    );
  };

  const updateCustomField = (
    id: string,
    key: "label" | "value",
    val: string,
  ) => {
    setCustomFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, [key]: val } : f)),
    );
  };

  const applySuggestion = (label: string) => {
    setCustomFields((prev) => {
      const alreadyAdded = prev.some(
        (f) => f.label.trim().toLowerCase() === label.toLowerCase(),
      );
      if (alreadyAdded) return prev;
      const blankIdx = prev.findIndex(
        (f) => !f.label.trim() && !f.value.trim(),
      );
      if (blankIdx !== -1) {
        const next = [...prev];
        next[blankIdx] = { ...next[blankIdx], label };
        return next;
      }
      return [...prev, { id: crypto.randomUUID(), label, value: "" }];
    });
  };

  const handleReset = () => {
    setPhoneNumber("");
    setCustomerName("");
    setUserQuery("");
    setRegistration(emptyRegistration());
    setCustomFields([emptyField()]);
  };

  const filledCustomFields = customFields.filter(
    (f) => f.label.trim() && f.value.trim(),
  );
  const suggestions = SCENARIO_FIELD_SUGGESTIONS[scenario] || [];
  const activeLabelsLower = customFields.map((f) =>
    f.label.trim().toLowerCase(),
  );

  const isRegistrationValid =
    !isRegistration || registration.customerId.trim().length > 0;

  const isFormValid =
    phoneNumber.trim().length > 0 &&
    customerName.trim().length > 0 &&
    isRegistrationValid;

  const buildRegistrationPayload = () => {
    const filled = Object.fromEntries(
      REGISTRATION_FIELDS.map(({ key }) => [key, registration[key].trim()])
        .filter(([, v]) => v.length > 0),
    );
    return {
      customerId: registration.customerId.trim(),
      customerName: customerName.trim(),
      ...filled,
    };
  };

  const handleSubmit = async () => {
    if (!isFormValid) {
      message.warning(
        isRegistration
          ? "Please fill phone number, customer name and customer ID."
          : "Please enter a phone number and customer name before placing the call.",
      );
      return;
    }
    const normalized = normalizeCallerNumber(phoneNumber);
    const trimmedName = customerName.trim();
    setSubmitting(true);
    try {
      const extraPayload = Object.fromEntries(
        filledCustomFields.map((f) => [slugify(f.label), f.value.trim()]),
      );

      const payload = isRegistration
        ? {
            ...extraPayload,
            ...buildRegistrationPayload(),
          }
        : {
            customerName: trimmedName,
            ...(scenario === "USER_QUERY" && userQuery.trim()
              ? { userQuery: userQuery.trim() }
              : {}),
            ...extraPayload,
          };

      await placeOutboundCall({
        phoneNumber: normalized,
        scenario,
        platform,
        payload,
      });
      message.success(`Outbound call placed to ${normalized}.`);
      setLastResult({
        phoneNumber: normalized,
        customerName: trimmedName,
        platform,
        scenario,
        placedAt: dayjs().format("hh:mm:ss A"),
      });
      handleReset();
    } catch (err) {
      message.error("Failed to place the call. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const filledRegCount = isRegistration
    ? REGISTRATION_FIELDS.filter((r) => registration[r.key].trim()).length
    : 0;
  const totalContextCount = filledCustomFields.length + filledRegCount;

  return (
    <VoiceAdminLayout activeKey="makeacall">
      {/* Executive Page Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#0f172a] via-[#172554] to-[#1e3a8a] rounded-xl p-5 sm:p-6 mb-5 sm:mb-6 border border-blue-900/50 shadow-md text-white">
        <div className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-blue-400/15 blur-3xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="p-3 bg-white/10 border border-white/15 text-emerald-300 rounded-xl shrink-0">
              <RiPhoneFindLine className="text-xl" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-xl font-semibold text-white tracking-tight">
                  Make a Call
                </h2>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Priya AI
                </span>
              </div>
              <p className="text-blue-100/80 text-xs mt-0.5">
                Dispatch an outbound AI call
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-white/10 border border-white/20 hover:bg-white/20 transition-colors shrink-0"
          >
            <RiRefreshLine className="text-sm" />
            Clear
          </button>
        </div>
      </div>

      {/* Main 12-col Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Left: Clean Unified Form Card */}
        <div className="lg:col-span-7 xl:col-span-8 bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden min-w-0">
          <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-500" />

          <div className="p-4 sm:p-6 space-y-6">
            {/* Section 1: Platform & Scenario */}
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                <RiApps2Line className="text-blue-600 text-sm" />
                Channel &amp; Call Scenario
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Platform
                  </label>
                  <Select
                    value={platform}
                    onChange={setPlatform}
                    size="large"
                    className="w-full"
                    options={PLATFORMS.map((p) => ({
                      value: p,
                      label: (
                        <span className="flex items-center gap-2">
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${PLATFORM_DOT[p]}`}
                          />
                          <span className="truncate font-medium">
                            {PLATFORM_LABELS[p]}
                          </span>
                        </span>
                      ),
                    }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Call Scenario
                  </label>
                  <Select
                    value={scenario}
                    onChange={setScenario}
                    size="large"
                    className="w-full"
                    options={OUTBOUND_SCENARIOS.map((s) => {
                      const meta = SCENARIO_META[s];
                      const Icon = meta.icon;
                      return {
                        value: s,
                        label: (
                          <span className="flex items-center gap-2">
                            <Icon className={`${meta.color} text-base shrink-0`} />
                            <span className="truncate font-medium">
                              {OUTBOUND_SCENARIO_LABELS[s]}
                            </span>
                          </span>
                        ),
                      };
                    })}
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Recipient Details */}
            <div className="pt-5 border-t border-slate-100">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                <RiUser3Line className="text-emerald-600 text-sm" />
                Recipient Details
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    size="large"
                    prefix={<RiPhoneLine className="text-slate-400 mr-1" />}
                    suffix={
                      phoneNumber.trim() ? (
                        <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 tabular-nums">
                          {normalizeCallerNumber(phoneNumber)}
                        </span>
                      ) : null
                    }
                    placeholder="e.g. 9876123123"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Customer Name <span className="text-rose-500">*</span>
                  </label>
                  <Input
                    size="large"
                    prefix={<RiUser3Line className="text-slate-400 mr-1" />}
                    placeholder="e.g. Ravi Kumar"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="rounded-lg"
                  />
                </div>
              </div>
            </div>

            {/* Conditional User Query */}
            {scenario === "USER_QUERY" && (
              <div className="pt-5 border-t border-slate-100">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  <RiQuestionAnswerLine className="text-violet-600 text-sm" />
                  User Query
                </div>
                <Input.TextArea
                  size="large"
                  rows={3}
                  placeholder="Enter the user's question or context for Priya..."
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  className="rounded-lg"
                  maxLength={1000}
                  showCount
                />
              </div>
            )}

            {/* Conditional Registration & Onboarding */}
            {isRegistration && (
              <div className="pt-5 border-t border-slate-100">
                <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/35 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-900">
                      <RiUserAddLine className="text-indigo-600 text-sm" />
                      Registration &amp; Onboarding
                    </div>
                    <span className="text-[11px] font-medium text-indigo-700">
                      Customer ID required
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {REGISTRATION_FIELDS.map(
                      ({ key, label, placeholder, required }) => (
                        <div
                          key={key}
                          className={
                            key === "pendingRequirements" ? "sm:col-span-2" : ""
                          }
                        >
                          <div className="text-xs font-medium text-slate-600 mb-1">
                            {label}
                            {required && (
                              <span className="text-rose-500"> *</span>
                            )}
                          </div>
                          <Input
                            size="large"
                            placeholder={placeholder}
                            value={registration[key]}
                            onChange={(e) =>
                              updateRegistration(key, e.target.value)
                            }
                            className="rounded-lg !bg-white"
                          />
                        </div>
                      ),
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Section 3: Optional Context Variables */}
            <div className="pt-5 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <RiSparklingLine className="text-amber-600 text-sm" />
                  {isRegistration
                    ? "Additional Details"
                    : `${OUTBOUND_SCENARIO_LABELS[scenario]} Details`}
                </div>
                <Button
                  size="small"
                  icon={<RiAddLine />}
                  onClick={addCustomField}
                  className="!rounded-lg !border-blue-200 !bg-blue-50/80 !text-blue-700 hover:!bg-blue-600 hover:!text-white font-medium"
                >
                  Add Field
                </Button>
              </div>

              {suggestions.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 mb-3">
                  <span className="text-[11px] font-medium text-slate-400 mr-1">
                    Suggestions:
                  </span>
                  {suggestions.map((label) => {
                    const alreadyAdded = activeLabelsLower.includes(
                      label.toLowerCase(),
                    );
                    return (
                      <button
                        key={label}
                        type="button"
                        disabled={alreadyAdded}
                        onClick={() => applySuggestion(label)}
                        className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-md border transition-colors ${
                          alreadyAdded
                            ? "bg-emerald-50 border-emerald-200 text-emerald-700 cursor-default"
                            : "bg-blue-50/70 border-blue-200 text-blue-700 hover:bg-blue-600 hover:text-white hover:border-blue-600"
                        }`}
                      >
                        {alreadyAdded ? (
                          <RiCheckboxCircleLine />
                        ) : (
                          <RiAddLine />
                        )}
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="space-y-2.5">
                {customFields.map((f) => (
                  <div
                    key={f.id}
                    className="grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_1fr_auto] items-center gap-2"
                  >
                    <Input
                      size="large"
                      prefix={
                        <RiPriceTag3Line className="text-slate-400 mr-1" />
                      }
                      placeholder="Field name"
                      value={f.label}
                      onChange={(e) =>
                        updateCustomField(f.id, "label", e.target.value)
                      }
                      className="rounded-lg min-w-0 w-full"
                    />
                    <Input
                      size="large"
                      prefix={
                        <RiFileTextLine className="text-slate-400 mr-1" />
                      }
                      placeholder="Value"
                      value={f.value}
                      onChange={(e) =>
                        updateCustomField(f.id, "value", e.target.value)
                      }
                      className="rounded-lg col-span-2 sm:col-span-1 order-3 sm:order-2 min-w-0 w-full"
                    />
                    <Button
                      size="large"
                      icon={<RiCloseLine />}
                      onClick={() => removeCustomField(f.id)}
                      disabled={customFields.length === 1}
                      aria-label="Remove field"
                      className="!rounded-lg shrink-0 order-2 sm:order-3 hover:!border-rose-300 hover:!text-rose-600"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Submit Bar */}
            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <Button
                type="primary"
                size="large"
                icon={<RiPhoneFindLine />}
                onClick={handleSubmit}
                loading={submitting}
                disabled={!isFormValid}
                className={`w-full sm:w-auto !h-11 !px-6 !rounded-lg !border-none !font-semibold shadow-sm ${
                  isFormValid
                    ? "!bg-blue-600 hover:!bg-blue-700"
                    : ""
                }`}
              >
                Place Outbound Call
              </Button>
            </div>
          </div>
        </div>

        {/* Right: Clean Executive Call Brief & Agent Guidance */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-5 lg:sticky lg:top-6 min-w-0">
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200/80 bg-gradient-to-r from-[#eff4ff] via-slate-50 to-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-blue-600 text-white text-xs">
                  <RiPhoneFindLine />
                </span>
                <h3 className="text-sm font-semibold text-slate-900">
                  Call Brief
                </h3>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${
                  isFormValid
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-slate-100 text-slate-600 border-slate-200"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isFormValid ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                  }`}
                />
                {isFormValid ? "Ready" : "Draft"}
              </span>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              {/* Target Summary Box */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md bg-white border border-slate-200 text-slate-800">
                    <span
                      className={`w-2 h-2 rounded-full ${PLATFORM_DOT[platform]}`}
                    />
                    {PLATFORM_LABELS[platform]}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md border ${activeMeta.pill}`}
                  >
                    <ActiveScenarioIcon />
                    {OUTBOUND_SCENARIO_LABELS[scenario]}
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-200/70 grid grid-cols-2 gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="text-slate-400 text-[11px]">Recipient</div>
                    <div className="font-semibold text-slate-900 truncate mt-0.5">
                      {customerName.trim() || "—"}
                    </div>
                  </div>
                  <div className="min-w-0 text-right">
                    <div className="text-slate-400 text-[11px]">Dial Number</div>
                    <div className="font-semibold text-slate-900 tabular-nums truncate mt-0.5">
                      {phoneNumber.trim()
                        ? normalizeCallerNumber(phoneNumber)
                        : "—"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Attached Variables */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                  <span>Details</span>
                  <span className="text-[11px] font-medium text-slate-500">
                    {totalContextCount}
                  </span>
                </div>

                <div className="rounded-lg border border-slate-200/80 divide-y divide-slate-100 text-xs overflow-hidden">
                  {scenario === "USER_QUERY" && userQuery.trim() && (
                    <div className="p-2.5 bg-white">
                      <span className="text-slate-400 block text-[11px] mb-0.5">
                        User Query
                      </span>
                      <span className="text-slate-700 break-words line-clamp-3">
                        {userQuery.trim()}
                      </span>
                    </div>
                  )}

                  {isRegistration &&
                    REGISTRATION_FIELDS.filter((f) =>
                      registration[f.key].trim(),
                    ).map(({ key, label }) => (
                      <div
                        key={key}
                        className="px-3 py-2 bg-white flex justify-between gap-2"
                      >
                        <span className="text-slate-500 shrink-0">{label}</span>
                        <span className="font-semibold text-slate-800 text-right truncate">
                          {registration[key].trim()}
                        </span>
                      </div>
                    ))}

                  {filledCustomFields.map((f) => (
                    <div
                      key={f.id}
                      className="px-3 py-2 bg-white flex justify-between gap-2"
                    >
                      <span className="text-slate-500 truncate">{f.label}</span>
                      <span className="font-semibold text-slate-800 text-right truncate">
                        {f.value}
                      </span>
                    </div>
                  ))}

                  {totalContextCount === 0 &&
                    !(scenario === "USER_QUERY" && userQuery.trim()) && (
                      <div className="px-3 py-2.5 bg-slate-50/70 text-slate-400 text-center">
                        No extra fields
                      </div>
                    )}
                </div>
              </div>
            </div>
          </div>

          {lastResult && (
            <div className="bg-gradient-to-br from-emerald-50 to-white rounded-xl border border-emerald-200 shadow-xs p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-emerald-100">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <RiCheckboxCircleLine className="text-base" />
                  </span>
                  <div>
                    <span className="text-sm font-semibold text-slate-900 block leading-tight">
                      Call Dispatched
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {lastResult.placedAt}
                    </span>
                  </div>
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                  Queued
                </span>
              </div>
              <div className="text-xs sm:text-sm text-slate-600 space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Recipient</span>
                  <span className="font-semibold text-slate-800 truncate">
                    {lastResult.customerName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Number</span>
                  <span className="font-semibold text-slate-800 tabular-nums">
                    {lastResult.phoneNumber}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Platform</span>
                  <span className="font-semibold text-slate-800">
                    {PLATFORM_LABELS[lastResult.platform]}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Scenario</span>
                  <span className="font-semibold text-slate-800 text-right">
                    {OUTBOUND_SCENARIO_LABELS[lastResult.scenario]}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </VoiceAdminLayout>
  );
};

export default MakeCall;
