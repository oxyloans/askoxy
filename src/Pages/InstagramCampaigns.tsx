import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Button,
  Empty,
  Input,
  Modal,
  Segmented,
  Select,
  Table,
  Switch,
  Tooltip,
  Typography,
  message,
} from "antd";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CommentOutlined,
  EditOutlined,
  ExclamationCircleOutlined,
  HeartOutlined,
  LinkOutlined,
  PlayCircleOutlined,
  PlusOutlined,
  ThunderboltOutlined,
  VideoCameraOutlined,
  AppstoreOutlined,
  SettingOutlined,
  BellOutlined,
} from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import axios from "axios";
import BASE_URL from "../Config";
import { adminApi } from "../utils/axiosInstances";

// const BASE_URL = "http://localhost:9876/api";

type TriggerType = "ALL" | "KEYWORD" | "PINCODE";
type FilterTab = "ALL" | "CONFIGURED" | "UNCONFIGURED";

interface InstagramCampaign {
  id: number;
  campaignId: string;
  reelId: string;
  reelUrl: string | null;
  triggerType: TriggerType;
  triggerKeyword: string | null;
  dmMessage: string;
  reminderMessage: string | null;
  landingPage: string | null;
  active: boolean;
}

interface InstagramReelItem {
  id: string;
  caption: string | null;
  media_type: string;
  media_product_type: string;
  media_url?: string | null;
  permalink: string;
  thumbnail_url?: string | null;
  timestamp: string;
  like_count: number;
  comments_count: number;
  campaignExists: boolean;
  campaign: InstagramCampaign | null;
}

interface ReelsApiResponse {
  totalReels: number;
  totalLikes: number;
  totalComments: number;
  campaignConfigured: number;
  campaignNotConfigured: number;
  data: InstagramReelItem[];
}

interface CampaignDraft {
  id?: number;
  campaignId: string;
  reelId: string;
  reelUrl: string;
  triggerType: TriggerType;
  triggerKeyword: string;
  dmMessage: string;
  reminderMessage: string;
  landingPage: string;
  active: boolean;
}

const REELS_API_URL = `${BASE_URL}/vibecode-service/instagram/reels`;
const CAMPAIGNS_API_URL = `${BASE_URL}/vibecode-service/instagram/campaigns`;

const DEFAULT_DM =
  'Hi {username}, thanks for your comment "{comment}"! Tap the button below to continue.';
const DEFAULT_REMINDER =
  "Hi {username}, quick reminder — you can still view the details below. Reply STOP to opt out.";

function errorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const serverMessage = (error.response?.data as { message?: string } | undefined)?.message;
    if (serverMessage) return serverMessage;
    if (error.response?.status) return `Request failed (${error.response.status}).`;
  }
  return error instanceof Error ? error.message : fallback;
}

function suggestCampaignId(reel: InstagramReelItem): string {
  const words = (reel.caption || "")
    .replace(/[^A-Za-z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .join("_")
    .toUpperCase();
  const suffix = reel.id.slice(-4);
  return words ? `${words}_${suffix}` : `REEL_${suffix}`;
}

function buildDraftFromReel(reel: InstagramReelItem): CampaignDraft {
  if (reel.campaign) {
    return {
      id: reel.campaign.id,
      campaignId: reel.campaign.campaignId,
      reelId: reel.campaign.reelId,
      reelUrl: reel.campaign.reelUrl || reel.permalink || "",
      triggerType: (reel.campaign.triggerType || "ALL") as TriggerType,
      triggerKeyword: reel.campaign.triggerKeyword || "",
      dmMessage: reel.campaign.dmMessage || DEFAULT_DM,
      reminderMessage: reel.campaign.reminderMessage || "",
      landingPage: reel.campaign.landingPage || "",
      active: reel.campaign.active,
    };
  }
  return {
    campaignId: suggestCampaignId(reel),
    reelId: reel.id,
    reelUrl: reel.permalink || "",
    triggerType: "ALL",
    triggerKeyword: "",
    dmMessage: DEFAULT_DM,
    reminderMessage: DEFAULT_REMINDER,
    landingPage: "",
    active: true,
  };
}

function triggerLabel(type: string, keyword?: string | null): string {
  if (type === "KEYWORD") return `Keyword: ${keyword || "—"}`;
  if (type === "PINCODE") return "6-digit Pincode";
  return "Any Comment";
}

const TOKEN_REGEX = /(\{username\}|\{comment\}|\{pincode\}|\{link\})/g;

function renderTemplate(template: string) {
  return (template || "").split(TOKEN_REGEX).map((part, i) =>
    /^\{(username|comment|pincode|link)\}$/.test(part) ? (
      <span
        key={i}
        className="mx-0.5 inline-block rounded-md bg-violet-100 px-1.5 py-px font-mono text-[12px] font-semibold text-violet-700 ring-1 ring-violet-200"
      >
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

function instagramEmbedUrl(permalink?: string | null): string | null {
  if (!permalink) return null;
  const clean = permalink.split("?")[0].replace(/\/+$/, "");
  return `${clean}/embed`;
}

function formatDay(value?: string | null): string {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/* Animations + antd overrides for this page */
const pageStyles = `
  @keyframes fadeUp3d {
    0%   { opacity: 0; transform: perspective(800px) translateY(24px) rotateX(16deg); }
    100% { opacity: 1; transform: perspective(800px) translateY(0) rotateX(0deg); }
  }
  @keyframes floatIcon {
    0%, 100% { transform: translateY(0) rotate(0deg); }
    50%      { transform: translateY(-5px) rotate(-6deg); }
  }
  @keyframes popIn {
    0%   { opacity: 0; transform: perspective(900px) scale(.92) rotateX(12deg); }
    100% { opacity: 1; transform: perspective(900px) scale(1) rotateX(0deg); }
  }
  .anim-up { animation: fadeUp3d .7s cubic-bezier(.2,.8,.2,1) both; }
  .tilt-card { transition: transform .35s ease, box-shadow .35s ease; }
  .tilt-card:hover { transform: perspective(800px) translateY(-6px) rotateX(5deg) rotateY(-3deg); }

  .camp-modal .ant-modal-content { padding: 0 !important; overflow: hidden; border-radius: 22px !important; }
  .camp-modal .ant-modal-body { padding: 0 !important; }
  .camp-modal .ant-modal-close { top: 14px; right: 14px; }
  .camp-modal .modal-inner { animation: popIn .45s cubic-bezier(.2,.8,.2,1) both; }

  .camp-segmented.ant-segmented { background: #f1f5f9; padding: 3px; border-radius: 12px; }
  .camp-segmented .ant-segmented-item { border-radius: 9px; font-weight: 600; color: #475569; }
  .camp-segmented .ant-segmented-item-selected { color: #be185d; box-shadow: 0 2px 8px -2px rgba(190,24,93,.25); }

  .camp-table .ant-table-thead > tr > th {
    background: #f8fafc !important; color: #475569 !important; font-weight: 700 !important;
    font-size: 12px; text-transform: uppercase; letter-spacing: .05em;
    border-bottom: 1px solid #e2e8f0 !important; padding: 12px 14px !important; white-space: nowrap;
  }
  .camp-table .ant-table-thead > tr > th::before { display: none; }
  .camp-table .ant-table-tbody > tr > td { vertical-align: middle; padding: 12px 14px !important; border-bottom: 1px solid #f1f5f9 !important; }
  .camp-table .ant-table-tbody > tr:hover > td { background: #f8fafc !important; }
  .camp-table .ant-table-tbody > tr.ant-table-measure-row > td {
    padding: 0 !important; border: 0 !important; height: 0 !important; line-height: 0 !important;
  }
  .camp-table .ant-pagination { margin: 16px 4px 4px !important; }
  .camp-table .ant-table-content::-webkit-scrollbar { height: 8px; }
  .camp-table .ant-table-content::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 999px; }
  .camp-table .ant-table-content::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 999px; }

  .camp-form label { display: block; margin-bottom: 6px; font-size: 12px; font-weight: 600; color: #334155; }
  .camp-form .ant-input, .camp-form .ant-select-selector, .camp-form textarea.ant-input { border-radius: 10px !important; }
`;

export default function InstagramCampaigns() {
  const [reelsData, setReelsData] = useState<ReelsApiResponse | null>(null);
  const [allCampaigns, setAllCampaigns] = useState<InstagramCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [reelsError, setReelsError] = useState("");
  const [filterTab, setFilterTab] = useState<FilterTab>("ALL");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const [configReel, setConfigReel] = useState<InstagramReelItem | null>(null);
  const [configDraft, setConfigDraft] = useState<CampaignDraft | null>(null);
  const [previewReel, setPreviewReel] = useState<InstagramReelItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setReelsError("");

    const [reelsResult, campaignsResult] = await Promise.allSettled([
      adminApi.get<ReelsApiResponse>(REELS_API_URL),
      adminApi.get<InstagramCampaign[]>(CAMPAIGNS_API_URL),
    ]);

    if (campaignsResult.status === "fulfilled") {
      setAllCampaigns(campaignsResult.value.data);
    }

    if (reelsResult.status === "fulfilled") {
      setReelsData(reelsResult.value.data);
    } else {
      setReelsError(errorMessage(reelsResult.reason, "Could not fetch Reels from Instagram."));
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openReelConfig = (reel: InstagramReelItem) => {
    setConfigReel(reel);
    setConfigDraft(buildDraftFromReel(reel));
  };

  const openManualConfig = () => {
    setConfigReel(null);
    setConfigDraft({
      campaignId: "",
      reelId: "",
      reelUrl: "",
      triggerType: "ALL",
      triggerKeyword: "",
      dmMessage: DEFAULT_DM,
      reminderMessage: DEFAULT_REMINDER,
      landingPage: "",
      active: true,
    });
  };

  const closeConfig = () => {
    setConfigDraft(null);
    setConfigReel(null);
  };

  const saveConfig = async () => {
    if (!configDraft) return;
    if (!configDraft.campaignId.trim() || !configDraft.reelId.trim() || !configDraft.dmMessage.trim()) {
      message.warning("Campaign ID, Reel ID, and Automated DM text are required.");
      return;
    }
    if (configDraft.triggerType === "KEYWORD" && !configDraft.triggerKeyword.trim()) {
      message.warning("Please enter the trigger keyword.");
      return;
    }

    setSaving(true);
    try {
      if (configDraft.id) {
        await adminApi.put(`${CAMPAIGNS_API_URL}/${configDraft.id}`, configDraft);
        message.success("Reel automation updated!");
      } else {
        await adminApi.post(CAMPAIGNS_API_URL, configDraft);
        message.success("Reel automation configured & activated!");
      }
      closeConfig();
      await loadData();
    } catch (error) {
      message.error(errorMessage(error, "Could not save campaign."));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (reel: InstagramReelItem, nextActive: boolean) => {
    if (!reel.campaign) return;
    setSaving(true);
    try {
      await adminApi.put(`${CAMPAIGNS_API_URL}/${reel.campaign.id}`, {
        ...buildDraftFromReel(reel),
        active: nextActive,
      });
      message.success(nextActive ? "Automation activated." : "Automation paused.");
      await loadData();
    } catch (error) {
      message.error(errorMessage(error, "Could not update status."));
    } finally {
      setSaving(false);
    }
  };

  const reels = reelsData?.data || [];

  const filteredReels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reels.filter((reel) => {
      if (filterTab === "CONFIGURED" && !reel.campaignExists) return false;
      if (filterTab === "UNCONFIGURED" && reel.campaignExists) return false;
      if (!q) return true;
      return (
        (reel.caption || "").toLowerCase().includes(q) ||
        (reel.campaign?.campaignId || "").toLowerCase().includes(q) ||
        reel.id.toLowerCase().includes(q)
      );
    });
  }, [reels, filterTab, search]);

  const unlinkedCampaigns = useMemo(() => {
    const reelIdSet = new Set(reels.map((r) => r.id));
    return allCampaigns.filter((c) => !reelIdSet.has(c.reelId));
  }, [allCampaigns, reels]);

  const configuredCount = reels.filter((r) => r.campaignExists).length;
  const needsSetupCount = reels.length - configuredCount;

  const pct = (n: number) =>
    reelsData && reelsData.totalReels > 0 ? Math.round((n / reelsData.totalReels) * 100) : 0;

  const statCards = reelsData
    ? [
        {
          label: "Total Reels",
          value: reelsData.totalReels,
          icon: <VideoCameraOutlined />,
          card: "from-indigo-50 via-white to-indigo-100/60 border-indigo-100",
          chip: "from-indigo-500 to-violet-500 shadow-indigo-200",
          bar: "from-indigo-400 to-violet-500",
          track: "bg-indigo-100",
          percent: 100,
        },
        {
          label: "Configured",
          value: reelsData.campaignConfigured,
          icon: <CheckCircleOutlined />,
          card: "from-emerald-50 via-white to-emerald-100/60 border-emerald-100",
          chip: "from-emerald-500 to-teal-500 shadow-emerald-200",
          bar: "from-emerald-400 to-teal-500",
          track: "bg-emerald-100",
          percent: pct(reelsData.campaignConfigured),
        },
        {
          label: "Not Configured",
          value: reelsData.campaignNotConfigured,
          icon: <SettingOutlined />,
          card: "from-violet-50 via-white to-violet-100/60 border-violet-100",
          chip: "from-violet-500 to-fuchsia-500 shadow-violet-200",
          bar: "from-violet-400 to-fuchsia-500",
          track: "bg-violet-100",
          percent: pct(reelsData.campaignNotConfigured),
        },
        {
          label: "Total Likes",
          value: reelsData.totalLikes.toLocaleString(),
          icon: <HeartOutlined />,
          card: "from-rose-50 via-white to-rose-100/60 border-rose-100",
          chip: "from-rose-500 to-pink-500 shadow-rose-200",
        },
        {
          label: "Total Comments",
          value: reelsData.totalComments.toLocaleString(),
          icon: <CommentOutlined />,
          card: "from-sky-50 via-white to-sky-100/60 border-sky-100",
          chip: "from-sky-500 to-cyan-500 shadow-sky-200",
        },
      ]
    : [];

  const statusPill = (reel: InstagramReelItem) => {
    const isConfigured = reel.campaignExists && reel.campaign !== null;
    if (!isConfigured)
      return (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-bold text-violet-700 ring-1 ring-violet-200">
          <ThunderboltOutlined />
          Not Configured
        </span>
      );
    return reel.campaign?.active ? (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Active
      </span>
    ) : (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-600 ring-1 ring-slate-200">
        <ClockCircleOutlined />
        Paused
      </span>
    );
  };

  const lightBtn =
    "!inline-flex !h-9 !items-center !justify-center !gap-1.5 !rounded-xl !border !px-3 !text-xs !font-semibold !shadow-none transition-all hover:!-translate-y-0.5 hover:!shadow-sm";

  const columns: ColumnsType<InstagramReelItem> = [
    {
      title: "Reel",
      key: "reel",
      width: 320,
      render: (_, reel) => (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPreviewReel(reel)}
            className="group relative h-16 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 shadow-sm focus:outline-none"
            title="Preview Reel"
          >
            {reel.thumbnail_url ? (
              <img
                src={reel.thumbnail_url}
                alt="Reel thumbnail"
                className="h-full w-full object-cover transition duration-300 group-hover:scale-110"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-500 via-fuchsia-500 to-rose-400 text-white">
                <VideoCameraOutlined />
              </div>
            )}
            <span className="absolute inset-0 flex items-center justify-center bg-black/20 text-white transition group-hover:bg-black/40">
              <PlayCircleOutlined className="text-lg drop-shadow" />
            </span>
          </button>
          <Tooltip title={reel.caption || undefined}>
            <p className="line-clamp-2 min-w-0 flex-1 break-words text-[13px] font-medium leading-snug text-slate-800">
              {reel.caption || <span className="italic text-slate-400">No caption on this Reel</span>}
            </p>
          </Tooltip>
        </div>
      ),
    },
    {
      title: "Posted & Engagement",
      key: "engagement",
      width: 200,
      align: "center",
      sorter: (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
      render: (_, reel) => (
        <div className="mx-auto inline-flex w-[160px] flex-col items-stretch gap-1.5">
          <div className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
            <ClockCircleOutlined className="text-slate-400" />
            {formatDay(reel.timestamp)}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <Tooltip title="Likes">
              <span className="inline-flex items-center justify-center gap-1 rounded-lg bg-rose-50 py-1 text-xs font-bold text-rose-600 ring-1 ring-rose-100">
                <HeartOutlined /> {reel.like_count.toLocaleString()}
              </span>
            </Tooltip>
            <Tooltip title="Comments">
              <span className="inline-flex items-center justify-center gap-1 rounded-lg bg-sky-50 py-1 text-xs font-bold text-sky-600 ring-1 ring-sky-100">
                <CommentOutlined /> {reel.comments_count.toLocaleString()}
              </span>
            </Tooltip>
          </div>
        </div>
      ),
    },
    {
      title: "Auto-DM Status",
      key: "status",
      width: 180,
      render: (_, reel) => (
        <div className="flex flex-col items-start gap-2">
          {statusPill(reel)}
          {reel.campaign && (
            <div className="flex items-center gap-2">
              <Switch
                size="small"
                checked={reel.campaign.active}
                loading={saving}
                onChange={(checked) => void toggleActive(reel, checked)}
              />
              <span className="text-[11px] font-semibold text-slate-500">
                {reel.campaign.active ? "Turn off" : "Turn on"}
              </span>
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Campaign & Trigger",
      key: "campaign",
      width: 220,
      render: (_, reel) =>
        reel.campaign ? (
          <div className="flex flex-col items-start gap-1">
            <Tooltip title={reel.campaign.campaignId}>
              <span className="max-w-[200px] truncate rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
                {reel.campaign.campaignId}
              </span>
            </Tooltip>
            <div className="flex flex-wrap gap-1">
              <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700">
                {triggerLabel(reel.campaign.triggerType, reel.campaign.triggerKeyword)}
              </span>
              {reel.campaign.reminderMessage && (
                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                  <BellOutlined /> 24h
                </span>
              )}
            </div>
          </div>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 170,
      align: "center",
      render: (_, reel) => {
        const isConfigured = reel.campaignExists && reel.campaign !== null;
        return (
          <div className="mx-auto flex w-[136px] flex-col items-stretch gap-1.5">
            <Button
              size="small"
              icon={<PlayCircleOutlined />}
              onClick={() => setPreviewReel(reel)}
              className={`${lightBtn} !h-7 !w-full !rounded-lg !px-2 !text-[11px] !border-sky-300 !bg-gradient-to-r !from-sky-100 !to-cyan-100 !text-sky-800 shadow-sm shadow-sky-100 hover:!border-sky-400 hover:!from-sky-200 hover:!to-cyan-200 hover:!text-sky-900`}
            >
              Preview
            </Button>
            <Button
              size="small"
              icon={isConfigured ? <EditOutlined /> : <ThunderboltOutlined />}
              onClick={() => openReelConfig(reel)}
              className={
                isConfigured
                  ? `${lightBtn} !h-7 !w-full !rounded-lg !px-2 !text-[11px] !border-emerald-300 !bg-gradient-to-r !from-emerald-100 !to-teal-100 !text-emerald-800 shadow-sm shadow-emerald-100 hover:!border-emerald-400 hover:!from-emerald-200 hover:!to-teal-200 hover:!text-emerald-900`
                  : `${lightBtn} !h-7 !w-full !rounded-lg !px-2 !text-[11px] !border-violet-300 !bg-gradient-to-r !from-violet-100 !to-fuchsia-100 !text-violet-800 shadow-sm shadow-violet-100 hover:!border-violet-400 hover:!from-violet-200 hover:!to-fuchsia-200 hover:!text-violet-900`
              }
            >
              {isConfigured ? "Edit Auto-DM" : "Configure Auto-DM"}
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="flex w-full min-w-0 flex-col gap-4 overflow-x-hidden">
      <style>{pageStyles}</style>

      {/* Header */}
      <div className="anim-up relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl border border-pink-100 bg-gradient-to-r from-pink-50 via-white to-pink-100 px-6 py-5 shadow-[0_10px_30px_-15px_rgba(219,39,119,0.35)]">
        <div className="pointer-events-none absolute -right-8 -top-14 h-36 w-36 rounded-full bg-white/70" />
        <div className="pointer-events-none absolute -bottom-16 right-1/3 h-28 w-28 rounded-full bg-pink-200/40" />

        <div className="relative flex items-center gap-3">
          <span
            className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-rose-400 text-2xl text-white shadow-lg shadow-fuchsia-200"
            style={{ animation: "floatIcon 4s ease-in-out infinite" }}
          >
            <VideoCameraOutlined />
          </span>
          <div>
            <Typography.Title
              level={2}
              className="!mb-0 !text-[26px] !font-extrabold !leading-tight !text-slate-800"
            >
              Instagram Reels & Auto-DM Campaigns
            </Typography.Title>
            <div className="mt-1 text-sm text-slate-500">
              Preview your Reels, configure instant button DMs, and automate 24-hour unclicked follow-ups.
            </div>
          </div>
        </div>

        <Button
          icon={<PlusOutlined />}
          onClick={openManualConfig}
          className="relative !h-10 !rounded-xl !border-0 !bg-gradient-to-r !from-pink-600 !to-fuchsia-600 !px-5 !font-semibold !text-white shadow-lg shadow-pink-200 transition-all hover:-translate-y-0.5 hover:!from-pink-500 hover:!to-fuchsia-500 hover:!text-white"
        >
          Manual Campaign
        </Button>
      </div>

      {/* Summary KPIs */}
      {reelsData && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {statCards.map((card, i) => (
            <div
              key={card.label}
              className={`anim-up tilt-card group relative overflow-hidden rounded-2xl border bg-gradient-to-br ${card.card} p-4 shadow-sm hover:shadow-xl ${
                i === 4 ? "col-span-2 sm:col-span-1" : ""
              }`}
              style={{ animationDelay: `${0.08 * (i + 1)}s` }}
            >
              <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/60" />
              <div className="relative flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase leading-tight tracking-wider text-slate-500">
                    {card.label}
                  </div>
                  <div className="mt-1.5 text-3xl font-extrabold text-slate-900">{card.value}</div>
                </div>
                <span
                  className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${card.chip} text-lg text-white shadow-lg transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110`}
                >
                  {card.icon}
                </span>
              </div>
              {card.bar && (
                <div className={`relative mt-3 h-1.5 w-full overflow-hidden rounded-full ${card.track}`}>
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${card.bar} transition-all duration-700`}
                    style={{ width: `${Math.min(card.percent || 0, 100)}%` }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {reelsError && (
        <div className="anim-up flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3">
          <ExclamationCircleOutlined className="mt-0.5 text-lg text-rose-500" />
          <div className="min-w-0">
            <div className="text-sm font-semibold text-rose-800">Could not load live Reels from Meta</div>
            <div className="break-words text-xs text-rose-700">
              {reelsError} — You can still create or review campaigns below.
            </div>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div
        className="anim-up flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
        style={{ animationDelay: "0.45s" }}
      >
        <Segmented<FilterTab>
          className="camp-segmented"
          value={filterTab}
          onChange={(val) => setFilterTab(val)}
          options={[
            { label: `All Reels (${reels.length})`, value: "ALL" },
            { label: `Configured (${configuredCount})`, value: "CONFIGURED" },
            { label: `Needs Setup (${needsSetupCount})`, value: "UNCONFIGURED" },
          ]}
        />
        <Input.Search
          allowClear
          placeholder="Search Reel caption, campaign ID, or Reel ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:max-w-sm"
        />
      </div>

      {/* Reels Table */}
      <div
        className="anim-up min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
        style={{ animationDelay: "0.5s" }}
      >
        <Table<InstagramReelItem>
          className="camp-table"
          rowKey="id"
          columns={columns}
          dataSource={filteredReels}
          loading={loading}
          tableLayout="fixed"
          scroll={{ x: 1130 }}
          locale={{ emptyText: <Empty description="No matching Instagram Reels found." /> }}
          pagination={{
            defaultPageSize: 10,
            pageSizeOptions: ["10", "20"],
            showSizeChanger: true,
          }}
        />
      </div>

      {/* Other DB Campaigns */}
      {unlinkedCampaigns.length > 0 && (
        <div className="anim-up rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <AppstoreOutlined />
            </span>
            <span className="text-base font-bold text-slate-800">Other Saved Campaigns</span>
          </div>
          <div className="grid gap-3 p-4 md:grid-cols-2">
            {unlinkedCampaigns.map((c) => (
              <div key={c.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <span className="max-w-[180px] truncate rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
                      {c.campaignId}
                    </span>
                    <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700">
                      {triggerLabel(c.triggerType, c.triggerKeyword)}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${
                      c.active
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                        : "bg-slate-50 text-slate-600 ring-slate-200"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${c.active ? "bg-emerald-500" : "bg-slate-400"}`} />
                    {c.active ? "Active" : "Paused"}
                  </span>
                </div>
                <p className="mt-2 font-mono text-[11px] text-slate-400">Reel ID: {c.reelId}</p>
                <div className="mt-2 rounded-lg rounded-tl-sm border border-teal-200 bg-teal-50 px-3 py-2">
                  <p className="whitespace-pre-wrap break-words text-sm font-medium text-teal-900">
                    {c.dmMessage}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Popup: Reel Preview (light fuchsia) */}
      <Modal
        open={Boolean(previewReel)}
        onCancel={() => setPreviewReel(null)}
        footer={null}
        centered
        width={520}
        zIndex={1100}
        className="camp-modal"
        destroyOnClose
      >
        {previewReel && (
          <div className="modal-inner">
            <div className="relative overflow-hidden bg-gradient-to-br from-fuchsia-100 via-fuchsia-50 to-pink-100 px-6 py-4">
              <div className="pointer-events-none absolute -left-8 -top-8 h-24 w-24 rounded-full bg-white/60" />
              <div className="relative flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-pink-500 text-lg text-white shadow-md shadow-fuchsia-200">
                  <PlayCircleOutlined />
                </span>
                <span className="text-lg font-bold text-fuchsia-950">Instagram Reel Preview</span>
              </div>
            </div>

            <div className="max-h-[70vh] space-y-4 overflow-y-auto p-5">
              {previewReel.media_url ? (
                <video
                  src={previewReel.media_url}
                  poster={previewReel.thumbnail_url || undefined}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[440px] w-full rounded-xl bg-black object-contain"
                />
              ) : instagramEmbedUrl(previewReel.permalink) ? (
                <iframe
                  src={instagramEmbedUrl(previewReel.permalink) || undefined}
                  title="Instagram Reel Preview"
                  className="h-[440px] w-full rounded-xl border border-slate-200"
                  allowFullScreen
                />
              ) : previewReel.thumbnail_url ? (
                <img
                  src={previewReel.thumbnail_url}
                  alt="Reel thumbnail"
                  className="max-h-[420px] w-full rounded-xl object-contain"
                />
              ) : null}

              <div className="whitespace-pre-wrap break-words rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-800">
                {previewReel.caption || "No caption"}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-1 font-semibold text-rose-600">
                  <HeartOutlined /> {previewReel.like_count} likes
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-1 font-semibold text-sky-600">
                  <CommentOutlined /> {previewReel.comments_count} comments
                </span>
                <span className="font-mono text-slate-400">Reel ID: {previewReel.id}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4">
              {previewReel.permalink ? (
                <Button
                  icon={<LinkOutlined />}
                  href={previewReel.permalink}
                  target="_blank"
                  rel="noreferrer"
                  className={`${lightBtn} !border-slate-300 !bg-gradient-to-r !from-slate-100 !to-slate-200 !text-slate-800 hover:!border-slate-400 hover:!from-slate-200 hover:!to-slate-300`}
                >
                  Open on Instagram
                </Button>
              ) : (
                <span />
              )}
              <Button
                icon={<ThunderboltOutlined />}
                onClick={() => {
                  const selected = previewReel;
                  setPreviewReel(null);
                  openReelConfig(selected);
                }}
                className={`${lightBtn} !border-violet-300 !bg-gradient-to-r !from-violet-100 !to-fuchsia-100 !text-violet-800 shadow-sm shadow-violet-100 hover:!border-violet-400 hover:!from-violet-200 hover:!to-fuchsia-200 hover:!text-violet-900`}
              >
                {previewReel.campaignExists ? "Edit Auto-DM" : "Configure Auto-DM"}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Popup: Configure / Edit (light teal) */}
      <Modal
        open={Boolean(configDraft)}
        onCancel={closeConfig}
        footer={null}
        centered
        width="min(960px, 94vw)"
        className="camp-modal"
        destroyOnClose
      >
        {configDraft && (
          <div className="modal-inner">
            <div className="relative overflow-hidden bg-gradient-to-br from-teal-100 via-cyan-50 to-teal-50 px-6 py-4">
              <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-white/60" />
              <div className="relative flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 text-lg text-white shadow-md shadow-teal-200">
                  {configDraft.id ? <EditOutlined /> : <ThunderboltOutlined />}
                </span>
                <span className="text-lg font-bold text-teal-950">
                  {configDraft.id ? "Edit Reel Auto-DM" : "Configure Reel Auto-DM"}
                </span>
              </div>
            </div>

            <div className="camp-form grid max-h-[calc(100vh-200px)] overflow-y-auto md:h-[calc(100vh-200px)] md:grid-cols-[1fr_320px] md:overflow-hidden">
              {/* LEFT: Form (own scroll) */}
              <div className="min-w-0 space-y-4 p-5 md:h-full md:overflow-y-auto">
                {configReel && (
                  <button
                    type="button"
                    onClick={() => setPreviewReel(configReel)}
                    className="flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-left transition hover:border-sky-300 hover:bg-sky-50/50"
                  >
                    <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-200">
                      {configReel.thumbnail_url ? (
                        <img src={configReel.thumbnail_url} alt="Selected reel" className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white">
                          <VideoCameraOutlined />
                        </span>
                      )}
                      <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white">
                        <PlayCircleOutlined />
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 break-words text-xs font-medium leading-snug text-slate-800">
                        {configReel.caption || "Selected Instagram Reel"}
                      </span>
                      <span className="mt-0.5 block font-mono text-[11px] text-slate-400">ID: {configReel.id}</span>
                    </span>
                  </button>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label>Campaign ID</label>
                    <Input
                      value={configDraft.campaignId}
                      onChange={(e) =>
                        setConfigDraft((d) => (d ? { ...d, campaignId: e.target.value } : d))
                      }
                      placeholder="WALKIN_DRIVE"
                    />
                  </div>
                  <div>
                    <label>Reply Trigger</label>
                    <Select<TriggerType>
                      className="w-full"
                      value={configDraft.triggerType}
                      onChange={(val) => setConfigDraft((d) => (d ? { ...d, triggerType: val } : d))}
                      options={[
                        { value: "ALL", label: "Any Comment (Recommended)" },
                        { value: "KEYWORD", label: "Exact Keyword" },
                        { value: "PINCODE", label: "6-digit Pincode" },
                      ]}
                    />
                  </div>
                </div>

                {(!configReel || configDraft.triggerType === "KEYWORD") && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {!configReel && (
                      <div>
                        <label>Instagram Reel ID</label>
                        <Input
                          value={configDraft.reelId}
                          onChange={(e) =>
                            setConfigDraft((d) => (d ? { ...d, reelId: e.target.value } : d))
                          }
                        />
                      </div>
                    )}
                    {configDraft.triggerType === "KEYWORD" && (
                      <div>
                        <label>Trigger Keyword</label>
                        <Input
                          value={configDraft.triggerKeyword}
                          onChange={(e) =>
                            setConfigDraft((d) => (d ? { ...d, triggerKeyword: e.target.value } : d))
                          }
                          placeholder="Interested"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label>
                    Main DM Message{" "}
                    <span className="font-normal text-slate-400">
                      ({"{username}"}, {"{comment}"}, {"{pincode}"})
                    </span>
                  </label>
                  <Input.TextArea
                    autoSize={{ minRows: 5, maxRows: 9 }}
                    maxLength={640}
                    showCount
                    value={configDraft.dmMessage}
                    onChange={(e) => setConfigDraft((d) => (d ? { ...d, dmMessage: e.target.value } : d))}
                  />
                </div>

                <div>
                  <label>Landing Page URL (where the Continue button goes)</label>
                  <Input
                    value={configDraft.landingPage}
                    onChange={(e) => setConfigDraft((d) => (d ? { ...d, landingPage: e.target.value } : d))}
                    placeholder="https://www.askoxy.ai/main/viewjobdetails/default/ALL"
                  />
                </div>

                <div>
                  <label>24h Reminder Message (sent only if user has NOT clicked after 24 hours)</label>
                  <Input.TextArea
                    autoSize={{ minRows: 3, maxRows: 6 }}
                    maxLength={640}
                    value={configDraft.reminderMessage}
                    onChange={(e) =>
                      setConfigDraft((d) => (d ? { ...d, reminderMessage: e.target.value } : d))
                    }
                    placeholder="Hi {username}, quick reminder — check details below. Reply STOP to opt out."
                  />
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                  <Switch
                    checked={configDraft.active}
                    onChange={(checked) => setConfigDraft((d) => (d ? { ...d, active: checked } : d))}
                  />
                  <span className="text-xs font-semibold text-slate-700">Campaign Active</span>
                </div>
              </div>

              {/* RIGHT: Live DM Preview (own scroll) */}
              <div className="min-w-0 border-t border-slate-100 bg-slate-50/60 p-5 md:h-full md:overflow-y-auto md:border-l md:border-t-0">
                <div>
                  <div className="mb-3 text-xs font-bold uppercase tracking-wider text-teal-700">
                    Live Instagram DM Preview
                  </div>
                  <div
                    className={`grid items-start gap-4 ${
                      configDraft.reminderMessage?.trim() ? "sm:grid-cols-2 md:grid-cols-1" : ""
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Main DM
                      </div>
                      <div className="overflow-hidden rounded-2xl rounded-tl-md border border-slate-200 bg-white shadow-sm">
                        <div className="whitespace-pre-wrap break-words px-3.5 py-3 text-left text-sm leading-relaxed text-slate-800">
                          {configDraft.dmMessage.trim() ? renderTemplate(configDraft.dmMessage) : "Tap below to continue."}
                        </div>
                        <div className="border-t border-slate-100 bg-slate-50 p-2.5">
                          <span className="block w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-2 text-center text-xs font-semibold text-white">
                            Continue
                          </span>
                        </div>
                      </div>
                    </div>

                    {configDraft.reminderMessage?.trim() && (
                      <div className="min-w-0">
                        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          If not clicked in 24h:
                        </div>
                        <div className="overflow-hidden rounded-2xl rounded-tl-md border border-slate-200 bg-white shadow-sm">
                          <div className="whitespace-pre-wrap break-words px-3.5 py-3 text-left text-sm leading-relaxed text-slate-700">
                            {renderTemplate(configDraft.reminderMessage)}
                          </div>
                          <div className="border-t border-slate-100 bg-slate-50 p-2.5">
                            <span className="block w-full rounded-xl bg-slate-800 py-2 text-center text-xs font-semibold text-white">
                              Continue
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
              <Button
                onClick={closeConfig}
                className={`${lightBtn} !w-32 !border-slate-200 !bg-white !text-slate-700 hover:!border-slate-300`}
              >
                Cancel
              </Button>
              <Button
                loading={saving}
                icon={<CheckCircleOutlined />}
                onClick={() => void saveConfig()}
                className={`${lightBtn} !w-40 !border-0 !bg-gradient-to-r !from-teal-600 !to-cyan-600 !text-white hover:!from-teal-500 hover:!to-cyan-500 hover:!text-white`}
              >
                {configDraft.id ? "Save Changes" : "Save & Activate"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}