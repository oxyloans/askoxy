import React, { useEffect, useRef, useState } from "react";
import { Input, Button, message, Skeleton, Select } from "antd";
import {
  RiSettings4Line,
  RiSaveLine,
  RiRefreshLine,
  RiPhoneLine,
  RiPhoneFindLine,
  RiChat3Line,
  RiFileTextLine,
  RiApps2Line,
} from "react-icons/ri";
import dayjs from "dayjs";
import {
  getAgentInstructions,
  updateAgentInstructions,
  getInboundGreeting,
  updateInboundGreeting,
  getOutboundGreeting,
  updateOutboundGreeting,
} from "./api";
import {
  PLATFORMS,
  PLATFORM_LABELS,
  Platform,
  InstructionDirection,
  OUTBOUND_SCENARIOS,
  OUTBOUND_SCENARIO_LABELS,
  OutboundScenario,
} from "./types";
import VoiceAdminLayout from "./components/VoiceAdminLayout";

const { TextArea } = Input;

/** Second dropdown's value: "system", "greeting" (inbound only), or an
 * outbound scenario key (acts as "greeting for that scenario"). */
type ContentSelection = "system" | "greeting" | OutboundScenario;

const PLATFORM_DOTS: Record<Platform, string> = {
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

const SCENARIO_COLORS: Record<OutboundScenario, string> = {
  CALL_FOLLOWUP: "text-blue-500",
  EMI_REMINDER: "text-rose-500",
  KYC_PENDING: "text-amber-500",
  LEAD_FOLLOWUP: "text-emerald-500",
  ORDER_STATUS_UPDATE: "text-cyan-500",
  BIRTHDAY_WISH: "text-pink-500",
  RECOVERY: "text-red-500",
  USER_QUERY: "text-violet-500",
  REGISTRATION_ONBOARDING: "text-indigo-500",
  CUSTOMER_ACQUISITION: "text-teal-500",
};

const AgentInstructions: React.FC = () => {
  const [platform, setPlatform] = useState<Platform>(PLATFORMS[0]);
  const [direction, setDirection] = useState<InstructionDirection>("inbound");
  const [selection, setSelection] = useState<ContentSelection>("system");

  const [content, setContent] = useState("");
  const [updatedAt, setUpdatedAt] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const loadRequest = useRef(0);

  const isScenario = (v: ContentSelection): v is OutboundScenario =>
    (OUTBOUND_SCENARIOS as readonly string[]).includes(v);

  const load = async (
    p: Platform,
    d: InstructionDirection,
    sel: ContentSelection,
  ) => {
    const requestId = ++loadRequest.current;
    setLoading(true);
    setDirty(false);
    try {
      let res;
      if (sel === "system") {
        res = await getAgentInstructions(p, d);
      } else if (d === "inbound") {
        res = await getInboundGreeting(p);
      } else {
        res = await getOutboundGreeting(p, sel as OutboundScenario);
      }
      if (requestId !== loadRequest.current) return;
      setContent(res.content || "");
      setUpdatedAt(res.updatedAt);
      setDirty(false);
    } catch (err) {
      if (requestId !== loadRequest.current) return;
      setUpdatedAt(undefined);
      message.error("Failed to load instructions for this selection.");
      setContent("");
    } finally {
      if (requestId === loadRequest.current) setLoading(false);
    }
  };

  useEffect(() => {
    load(platform, direction, selection);
    return () => { loadRequest.current += 1; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [platform, direction, selection]);

  const handleSave = async () => {
    setSaving(true);
    try {
      let res;
      if (selection === "system") {
        res = await updateAgentInstructions(platform, direction, content);
      } else if (direction === "inbound") {
        res = await updateInboundGreeting(platform, content);
      } else {
        res = await updateOutboundGreeting(
          platform,
          selection as OutboundScenario,
          content,
        );
      }
      setUpdatedAt(res.updatedAt);
      setDirty(false);
      message.success(
        `${selection === "system" ? "System instructions" : "Greeting"} updated for ${
          PLATFORM_LABELS[platform]
        } (${direction}${isScenario(selection) ? ` — ${OUTBOUND_SCENARIO_LABELS[selection]}` : ""}).`,
      );
    } catch (err) {
      message.error("Failed to save instructions.");
    } finally {
      setSaving(false);
    }
  };

  const scriptLabel =
    selection === "system"
      ? "System Prompt"
      : isScenario(selection)
        ? OUTBOUND_SCENARIO_LABELS[selection]
        : "Greeting";

  const editorTitle = `${scriptLabel} · ${PLATFORM_LABELS[platform]}`;

  const contentTypeOptions =
    direction === "inbound"
      ? [
          {
            value: "system",
            label: (
              <span className="flex items-center gap-2">
                <RiFileTextLine className="text-amber-500" /> System Prompt
              </span>
            ),
          },
          {
            value: "greeting",
            label: (
              <span className="flex items-center gap-2">
                <RiChat3Line className="text-emerald-500" /> Greeting
              </span>
            ),
          },
        ]
      : [
          {
            value: "system",
            label: (
              <span className="flex items-center gap-2">
                <RiFileTextLine className="text-amber-500" /> System Prompt
              </span>
            ),
          },
          ...OUTBOUND_SCENARIOS.map((s) => ({
            value: s,
            label: (
              <span className="flex items-center gap-2">
                <RiChat3Line className={SCENARIO_COLORS[s]} />
                {OUTBOUND_SCENARIO_LABELS[s]}
              </span>
            ),
          })),
        ];

  return (
    <VoiceAdminLayout activeKey="instructions">
      {/* Executive Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#0f172a] via-[#172554] to-[#1e3a8a] rounded-xl p-4 sm:p-5 mb-4 sm:mb-6 border border-blue-900/50 shadow-md text-white">
        <div className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-blue-400/15 blur-3xl" />
        <div className="relative flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="p-2.5 sm:p-3 bg-white/10 border border-white/15 text-sky-300 rounded-xl shrink-0">
              <RiSettings4Line className="text-xl" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-xl font-semibold text-white tracking-tight">
                  Agent Instructions
                </h2>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Priya AI
                </span>
              </div>
              <p className="text-blue-100/80 text-xs mt-0.5">
                Edit prompts &amp; greetings
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Unified Config & Editor Card */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-500" />

        {/* Compact 3-Column Target Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-200/80 bg-slate-50/60">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="min-w-0">
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1.5">
                <RiApps2Line className="text-blue-600" />
                Platform
              </label>
              <Select
                value={platform}
                disabled={saving}
                onChange={setPlatform}
                className="w-full"
                size="large"
                options={PLATFORMS.map((p) => ({
                  value: p,
                  label: (
                    <span className="flex items-center gap-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${PLATFORM_DOTS[p]}`}
                      />
                      <span className="truncate font-medium">
                        {PLATFORM_LABELS[p]}
                      </span>
                    </span>
                  ),
                }))}
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Direction
              </label>
              <Select
                value={direction}
                disabled={saving}
                onChange={(v) => {
                  setDirection(v);
                  setSelection("system");
                }}
                className="w-full"
                size="large"
                options={[
                  {
                    value: "inbound",
                    label: (
                      <span className="flex items-center gap-2 font-medium">
                        <RiPhoneLine className="text-blue-500 shrink-0" /> Inbound
                      </span>
                    ),
                  },
                  {
                    value: "outbound",
                    label: (
                      <span className="flex items-center gap-2 font-medium">
                        <RiPhoneFindLine className="text-violet-500 shrink-0" /> Outbound
                      </span>
                    ),
                  },
                ]}
              />
            </div>

            <div className="min-w-0">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                Script
              </label>
              <Select
                value={selection}
                disabled={saving}
                onChange={(v) => setSelection(v)}
                className="w-full"
                size="large"
                options={contentTypeOptions}
              />
            </div>
          </div>
        </div>

        {/* Editor Toolbar */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 bg-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                {editorTitle}
              </h3>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                  dirty
                    ? "bg-amber-50 text-amber-700 border-amber-200"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                }`}
              >
                {dirty ? "Unsaved" : "Synced"}
              </span>
              {updatedAt && (
                <span className="text-xs text-slate-400">
                  · {dayjs(updatedAt).format("DD MMM, hh:mm A")}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            <Button
              icon={<RiRefreshLine />}
              disabled={loading || saving}
              onClick={() => load(platform, direction, selection)}
              className="!rounded-lg flex-1 sm:flex-none"
            >
              Reload
            </Button>
            <Button
              type="primary"
              icon={<RiSaveLine />}
              onClick={handleSave}
              loading={saving}
              disabled={!dirty || loading || !content.trim()}
              className={`!rounded-lg !border-none !font-semibold flex-1 sm:flex-none ${
                dirty ? "!bg-blue-600 hover:!bg-blue-700" : ""
              }`}
            >
              Save
            </Button>
          </div>
        </div>

        {/* Prompt Textarea */}
        <div className="p-4 sm:p-5">
          {loading ? (
            <Skeleton active paragraph={{ rows: 9 }} />
          ) : (
            <>
              <TextArea
                value={content}
                disabled={saving}
                onChange={(e) => {
                  setContent(e.target.value);
                  setDirty(true);
                }}
                autoSize={{ minRows: 10, maxRows: 22 }}
                placeholder="Enter instructions..."
                className="voice-scroll-light rounded-xl font-mono text-sm !p-3.5 !bg-slate-50/50 focus:!bg-white !border-slate-200 focus:!border-blue-500"
              />
              <div className="mt-2.5 flex items-center justify-end gap-2 text-xs text-slate-400 tabular-nums">
                <span>{content.length.toLocaleString()} chars</span>
                <span>·</span>
                <span>
                  {content.trim()
                    ? content.trim().split(/\s+/).length.toLocaleString()
                    : 0}{" "}
                  words
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </VoiceAdminLayout>
  );
};

export default AgentInstructions;
