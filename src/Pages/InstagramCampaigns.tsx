import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Button,
  Empty,
  Input,
  Modal,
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
  MessageOutlined,
  UserAddOutlined,
  PictureOutlined,
  ReloadOutlined,
  DownOutlined,
} from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import axios from "axios";
import BASE_URL from "../Config";
import { adminApi } from "../utils/axiosInstances";

// const BASE_URL = "http://localhost:9876/api";

type TriggerType = "ALL" | "KEYWORD" | "PINCODE";
type FilterTab = "ALL" | "CONFIGURED" | "UNCONFIGURED";
type MediaFilter = "ALL" | "REELS" | "POSTS";
type FlowMode = "DIRECT_TEXT" | "DIRECT_LINK" | "FOLLOW_THEN_TEXT" | "FOLLOW_THEN_LINK";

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
  requireFollow?: boolean;
  includeLink?: boolean;
  ctaButtonTitle?: string | null;
  followGateMessage?: string | null;
  notFollowingMessage?: string | null;
  followButtonTitle?: string | null;
  verifyButtonTitle?: string | null;
  flowMode?: FlowMode;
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
  mediaType?: MediaFilter;
  limit?: number;
  count?: number;
  nextCursor?: string | null;
  hasMore?: boolean;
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
  requireFollow: boolean;
  includeLink: boolean;
  ctaButtonTitle: string;
  followGateMessage: string;
  notFollowingMessage: string;
  followButtonTitle: string;
  verifyButtonTitle: string;
  active: boolean;
}

const REELS_API_URL = `${BASE_URL}/vibecode-service/instagram/media`;
const CAMPAIGNS_API_URL = `${BASE_URL}/vibecode-service/instagram/campaigns`;
const PAGE_LIMIT = 100;

function mediaKindMeta(item: InstagramReelItem): { label: string; className: string; isVideo: boolean } {
  const isReel = item.media_product_type?.toUpperCase() === "REELS";
  if (isReel) {
    return { label: "Reel", className: "bg-fuchsia-50 text-fuchsia-700 ring-1 ring-fuchsia-200/70", isVideo: true };
  }
  const type = (item.media_type || "").toUpperCase();
  if (type === "CAROUSEL_ALBUM") {
    return { label: "Carousel Post", className: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/70", isVideo: false };
  }
  if (type === "VIDEO") {
    return { label: "Video Post", className: "bg-sky-50 text-sky-700 ring-1 ring-sky-200/70", isVideo: true };
  }
  return { label: "Image Post", className: "bg-teal-50 text-teal-700 ring-1 ring-teal-200/70", isVideo: false };
}

function getPreviewThumbnail(item: InstagramReelItem): string | null {
  if (item.thumbnail_url) return item.thumbnail_url;
  const type = (item.media_type || "").toUpperCase();
  if (item.media_url && (type === "IMAGE" || type === "CAROUSEL_ALBUM")) {
    return item.media_url;
  }
  return null;
}

const DEFAULT_DM_LINK =
  'Hi {username}, thanks for your comment "{comment}"! Tap the button below to continue.';
const DEFAULT_DM_TEXT =
  'Hi {username}, thanks for your comment "{comment}"! Here are the details you asked for.';
const DEFAULT_DM = DEFAULT_DM_LINK;
const DEFAULT_REMINDER =
  "Hi {username}, quick reminder — you can still view the details below. Reply STOP to opt out.";
const DEFAULT_FOLLOW_GATE =
  'Hi {username}, thanks for commenting! Please follow our page and tap "I Followed" below to receive your message.';
const DEFAULT_NOT_FOLLOWING =
  'Looks like you haven\'t followed our page yet. Please follow us and tap "I Followed" to unlock your message.';
const DEFAULT_CTA_LABEL = "Continue";
const DEFAULT_FOLLOW_LABEL = "Follow Us";
const DEFAULT_VERIFY_LABEL = "I Followed";
const MAX_PLAIN_TEXT_BYTES = 1000;
const MAX_BUTTON_BODY_CHARS = 640;
const MAX_BUTTON_TITLE_CHARS = 20;

const utf8Encoder = new TextEncoder();
function utf8ByteLength(text: string): number {
  return utf8Encoder.encode(text || "").length;
}

function getFlowMode(requireFollow?: boolean, includeLink?: boolean): FlowMode {
  const rf = Boolean(requireFollow);
  const il = includeLink !== false;
  if (rf && il) return "FOLLOW_THEN_LINK";
  if (rf) return "FOLLOW_THEN_TEXT";
  if (il) return "DIRECT_LINK";
  return "DIRECT_TEXT";
}

const FLOW_MODES: Array<{
  mode: FlowMode;
  requireFollow: boolean;
  includeLink: boolean;
  title: string;
  shortLabel: string;
  requirementTag: string;
  requirementClass: string;
  flowSteps: string;
  bestFor: string;
  badgeClass: string;
  iconGradient: string;
  activeClass: string;
  idleClass: string;
  checkClass: string;
  icon: ReactNode;
}> = [
  {
    mode: "DIRECT_LINK",
    requireFollow: false,
    includeLink: true,
    title: "Instant DM + Link",
    shortLabel: "Direct Link",
    requirementTag: "No follow needed",
    requirementClass: "bg-sky-100 text-sky-800",
    flowSteps: "Comment → DM with button link",
    bestFor: "Best for signups, offers & website visits",
    badgeClass: "bg-sky-50 text-sky-700 ring-1 ring-sky-200/70",
    iconGradient: "from-sky-500 to-blue-600 shadow-sky-200",
    activeClass: "border-sky-500 bg-gradient-to-br from-sky-50 via-white to-cyan-50 ring-2 ring-sky-200 shadow-md shadow-sky-100",
    idleClass: "border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/30",
    checkClass: "bg-sky-600 text-white",
    icon: <LinkOutlined />,
  },
  {
    mode: "DIRECT_TEXT",
    requireFollow: false,
    includeLink: false,
    title: "Instant Text Only",
    shortLabel: "Direct Text",
    requirementTag: "No follow needed",
    requirementClass: "bg-emerald-100 text-emerald-800",
    flowSteps: "Comment → Plain text DM (no button)",
    bestFor: "Best for promo codes, prices & quick replies",
    badgeClass: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70",
    iconGradient: "from-emerald-500 to-teal-600 shadow-emerald-200",
    activeClass: "border-emerald-500 bg-gradient-to-br from-emerald-50 via-white to-teal-50 ring-2 ring-emerald-200 shadow-md shadow-emerald-100",
    idleClass: "border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/30",
    checkClass: "bg-emerald-600 text-white",
    icon: <MessageOutlined />,
  },
  {
    mode: "FOLLOW_THEN_LINK",
    requireFollow: true,
    includeLink: true,
    title: "Follow First, Then Link",
    shortLabel: "Follow → Link",
    requirementTag: "Follow required",
    requirementClass: "bg-fuchsia-100 text-fuchsia-800",
    flowSteps: "Comment → Follow check → DM with link",
    bestFor: "Best for growing followers + driving clicks",
    badgeClass: "bg-fuchsia-50 text-fuchsia-700 ring-1 ring-fuchsia-200/70",
    iconGradient: "from-fuchsia-500 to-violet-600 shadow-fuchsia-200",
    activeClass: "border-fuchsia-500 bg-gradient-to-br from-fuchsia-50 via-white to-violet-50 ring-2 ring-fuchsia-200 shadow-md shadow-fuchsia-100",
    idleClass: "border-slate-200 bg-white hover:border-fuchsia-300 hover:bg-fuchsia-50/30",
    checkClass: "bg-fuchsia-600 text-white",
    icon: <UserAddOutlined />,
  },
  {
    mode: "FOLLOW_THEN_TEXT",
    requireFollow: true,
    includeLink: false,
    title: "Follow First, Then Text",
    shortLabel: "Follow → Text",
    requirementTag: "Follow required",
    requirementClass: "bg-amber-100 text-amber-800",
    flowSteps: "Comment → Follow check → Plain text DM",
    bestFor: "Best for growing followers + exclusive info",
    badgeClass: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/70",
    iconGradient: "from-amber-500 to-orange-500 shadow-amber-200",
    activeClass: "border-amber-500 bg-gradient-to-br from-amber-50 via-white to-orange-50 ring-2 ring-amber-200 shadow-md shadow-amber-100",
    idleClass: "border-slate-200 bg-white hover:border-amber-300 hover:bg-amber-50/30",
    checkClass: "bg-amber-500 text-white",
    icon: <UserAddOutlined />,
  },
];

function getFlowMeta(requireFollow?: boolean, includeLink?: boolean) {
  const mode = getFlowMode(requireFollow, includeLink);
  return FLOW_MODES.find((m) => m.mode === mode) || FLOW_MODES[0];
}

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
      requireFollow: Boolean(reel.campaign.requireFollow),
      includeLink: reel.campaign.includeLink !== false,
      ctaButtonTitle: reel.campaign.ctaButtonTitle || DEFAULT_CTA_LABEL,
      followGateMessage: reel.campaign.followGateMessage || DEFAULT_FOLLOW_GATE,
      notFollowingMessage: reel.campaign.notFollowingMessage || DEFAULT_NOT_FOLLOWING,
      followButtonTitle: reel.campaign.followButtonTitle || DEFAULT_FOLLOW_LABEL,
      verifyButtonTitle: reel.campaign.verifyButtonTitle || DEFAULT_VERIFY_LABEL,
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
    requireFollow: false,
    includeLink: true,
    ctaButtonTitle: DEFAULT_CTA_LABEL,
    followGateMessage: DEFAULT_FOLLOW_GATE,
    notFollowingMessage: DEFAULT_NOT_FOLLOWING,
    followButtonTitle: DEFAULT_FOLLOW_LABEL,
    verifyButtonTitle: DEFAULT_VERIFY_LABEL,
    active: true,
  };
}

function parseKeywords(raw?: string | null): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(/[,\r\n]+/)) {
    const trimmed = part.trim();
    const key = trimmed.toLowerCase();
    if (trimmed && !seen.has(key)) {
      seen.add(key);
      out.push(trimmed);
    }
  }
  return out;
}

function triggerLabel(type: string, keyword?: string | null): string {
  if (type === "KEYWORD") {
    const list = parseKeywords(keyword);
    if (list.length > 1) return `Keywords (${list.length}): ${list.join(", ")}`;
    return `Keyword: ${list[0] || "—"}`;
  }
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
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [mediaTab, setMediaTab] = useState<MediaFilter>("ALL");
  const [reelsError, setReelsError] = useState("");
  const [filterTab, setFilterTab] = useState<FilterTab>("ALL");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const [configReel, setConfigReel] = useState<InstagramReelItem | null>(null);
  const [configDraft, setConfigDraft] = useState<CampaignDraft | null>(null);
  const [previewReel, setPreviewReel] = useState<InstagramReelItem | null>(null);

  const recomputeSummary = useCallback((items: InstagramReelItem[], meta?: Partial<ReelsApiResponse>): ReelsApiResponse => {
    const campaignConfigured = items.filter((item) => item.campaignExists).length;
    const totalLikes = items.reduce((sum, item) => sum + (item.like_count || 0), 0);
    const totalComments = items.reduce((sum, item) => sum + (item.comments_count || 0), 0);
    return {
      ...meta,
      totalReels: items.length,
      totalLikes,
      totalComments,
      campaignConfigured,
      campaignNotConfigured: items.length - campaignConfigured,
      data: items,
    };
  }, []);

  const loadData = useCallback(async (targetType: MediaFilter = mediaTab) => {
    setLoading(true);
    setReelsError("");

    const [reelsResult, campaignsResult] = await Promise.allSettled([
      adminApi.get<ReelsApiResponse>(REELS_API_URL, {
        params: { type: targetType, limit: PAGE_LIMIT },
      }),
      adminApi.get<InstagramCampaign[]>(CAMPAIGNS_API_URL),
    ]);

    if (campaignsResult.status === "fulfilled") {
      setAllCampaigns(campaignsResult.value.data);
    }

    if (reelsResult.status === "fulfilled") {
      const payload = reelsResult.value.data;
      setReelsData(recomputeSummary(payload.data || [], payload));
      setNextCursor(payload.nextCursor || null);
      setHasMore(Boolean(payload.hasMore && payload.nextCursor));
    } else {
      setReelsData(null);
      setNextCursor(null);
      setHasMore(false);
      setReelsError(errorMessage(reelsResult.reason, "Could not fetch Reels and Posts from Instagram."));
    }

    setLoading(false);
  }, [mediaTab, recomputeSummary]);

  const loadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const response = await adminApi.get<ReelsApiResponse>(REELS_API_URL, {
        params: { type: mediaTab, limit: PAGE_LIMIT, after: nextCursor },
      });
      const payload = response.data;
      setReelsData((prev) => {
        const existing = prev?.data || [];
        const seen = new Set(existing.map((item) => item.id));
        const merged = [...existing];
        for (const item of payload.data || []) {
          if (!seen.has(item.id)) {
            seen.add(item.id);
            merged.push(item);
          }
        }
        return recomputeSummary(merged, payload);
      });
      setNextCursor(payload.nextCursor || null);
      setHasMore(Boolean(payload.hasMore && payload.nextCursor));
      message.success(`Loaded ${(payload.data || []).length} more items from Instagram.`);
    } catch (error) {
      message.error(errorMessage(error, "Could not load more items from Instagram."));
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    void loadData(mediaTab);
  }, [loadData, mediaTab]);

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
      requireFollow: false,
      includeLink: true,
      ctaButtonTitle: DEFAULT_CTA_LABEL,
      followGateMessage: DEFAULT_FOLLOW_GATE,
      notFollowingMessage: DEFAULT_NOT_FOLLOWING,
      followButtonTitle: DEFAULT_FOLLOW_LABEL,
      verifyButtonTitle: DEFAULT_VERIFY_LABEL,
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
      message.warning("Campaign ID, Reel ID, and Main DM text are required.");
      return;
    }
    if (configDraft.triggerType === "KEYWORD" && parseKeywords(configDraft.triggerKeyword).length === 0) {
      message.warning("Please enter at least one trigger keyword (separate multiple with commas).");
      return;
    }
    const dmTrimmed = configDraft.dmMessage.trim();
    const dmBytes = utf8ByteLength(dmTrimmed);
    if (dmBytes > MAX_PLAIN_TEXT_BYTES) {
      message.warning(`Main DM must be ${MAX_PLAIN_TEXT_BYTES} UTF-8 bytes or fewer (emojis count extra).`);
      return;
    }
    if (configDraft.includeLink && dmTrimmed.length > MAX_BUTTON_BODY_CHARS) {
      const extraLinkBytes = dmTrimmed.includes("{link}") ? 50 : 57;
      if (dmBytes + extraLinkBytes > MAX_PLAIN_TEXT_BYTES) {
        message.warning("Message with inline link exceeds Meta's 1,000 UTF-8 byte limit. Shorten it slightly or keep it within 640 chars for a button.");
        return;
      }
    }
    if (configDraft.requireFollow) {
      if (configDraft.followGateMessage.trim().length > MAX_BUTTON_BODY_CHARS) {
        message.warning(`Follow-gate message must be ${MAX_BUTTON_BODY_CHARS} characters or fewer.`);
        return;
      }
      if (configDraft.notFollowingMessage.trim().length > MAX_BUTTON_BODY_CHARS) {
        message.warning(`Not-following message must be ${MAX_BUTTON_BODY_CHARS} characters or fewer.`);
        return;
      }
      if (configDraft.followButtonTitle.trim().length > MAX_BUTTON_TITLE_CHARS
        || configDraft.verifyButtonTitle.trim().length > MAX_BUTTON_TITLE_CHARS) {
        message.warning(`Follow and verify button labels must be ${MAX_BUTTON_TITLE_CHARS} characters or fewer.`);
        return;
      }
    }
    if (configDraft.includeLink && configDraft.ctaButtonTitle.trim().length > MAX_BUTTON_TITLE_CHARS) {
      message.warning(`CTA button label must be ${MAX_BUTTON_TITLE_CHARS} characters or fewer.`);
      return;
    }

    const payload = {
      campaignId: configDraft.campaignId.trim(),
      reelId: configDraft.reelId.trim(),
      reelUrl: configDraft.reelUrl,
      triggerType: configDraft.triggerType,
      triggerKeyword: configDraft.triggerKeyword,
      dmMessage: configDraft.dmMessage.trim(),
      reminderMessage: configDraft.includeLink ? configDraft.reminderMessage : "",
      landingPage: configDraft.includeLink ? configDraft.landingPage : "",
      active: configDraft.active,
      requireFollow: configDraft.requireFollow,
      includeLink: configDraft.includeLink,
      ctaButtonTitle: configDraft.includeLink ? configDraft.ctaButtonTitle.trim() : "",
      followGateMessage: configDraft.requireFollow ? configDraft.followGateMessage.trim() : "",
      notFollowingMessage: configDraft.requireFollow ? configDraft.notFollowingMessage.trim() : "",
      followButtonTitle: configDraft.requireFollow ? configDraft.followButtonTitle.trim() : "",
      verifyButtonTitle: configDraft.requireFollow ? configDraft.verifyButtonTitle.trim() : "",
    };

    setSaving(true);
    try {
      if (configDraft.id) {
        await adminApi.put(`${CAMPAIGNS_API_URL}/${configDraft.id}`, payload);
        message.success("Reel automation updated!");
      } else {
        await adminApi.post(CAMPAIGNS_API_URL, payload);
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
          label: mediaTab === "POSTS" ? "Loaded Posts" : mediaTab === "REELS" ? "Loaded Reels" : "Loaded Content",
          value: reelsData.totalReels,
          icon: mediaTab === "POSTS" ? <PictureOutlined /> : <VideoCameraOutlined />,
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
      title: "Reel / Post",
      key: "reel",
      width: 340,
      render: (_, reel) => {
        const kind = mediaKindMeta(reel);
        const thumb = getPreviewThumbnail(reel);
        return (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPreviewReel(reel)}
              className="group relative h-16 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 shadow-sm focus:outline-none"
              title={`Preview ${kind.label}`}
            >
              {thumb ? (
                <img
                  src={thumb}
                  alt={`${kind.label} thumbnail`}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-110"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-500 via-fuchsia-500 to-rose-400 text-white">
                  {kind.isVideo ? <VideoCameraOutlined /> : <PictureOutlined />}
                </div>
              )}
              {kind.isVideo && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/20 text-white transition group-hover:bg-black/40">
                  <PlayCircleOutlined className="text-lg drop-shadow" />
                </span>
              )}
            </button>
            <div className="min-w-0 flex-1">
              <span className={`mb-1 inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${kind.className}`}>
                {kind.label}
              </span>
              <Tooltip title={reel.caption || undefined}>
                <p className="line-clamp-2 min-w-0 break-words text-[13px] font-medium leading-snug text-slate-800">
                  {reel.caption || <span className="italic text-slate-400">No caption</span>}
                </p>
              </Tooltip>
            </div>
          </div>
        );
      },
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
              {(() => {
                const flow = getFlowMeta(reel.campaign?.requireFollow, reel.campaign?.includeLink);
                return (
                  <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${flow.badgeClass}`}>
                    {flow.icon} {flow.shortLabel}
                  </span>
                );
              })()}
              {reel.campaign.includeLink !== false && reel.campaign.reminderMessage && (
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

      {/* Filter & Content Type Tabs Bar */}
      <div
        className="anim-up space-y-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm"
        style={{ animationDelay: "0.45s" }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Content:
            </span>
            {(
              [
                {
                  key: "ALL" as MediaFilter,
                  label: "All Content",
                  hint: "Reels + Posts together",
                  icon: <AppstoreOutlined />,
                  active: "border-slate-800 bg-slate-900 text-white shadow-sm",
                  idle: "border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50",
                },
                {
                  key: "REELS" as MediaFilter,
                  label: "Reels Only",
                  hint: "Instagram Reels videos",
                  icon: <VideoCameraOutlined />,
                  active: "border-fuchsia-600 bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white shadow-sm shadow-fuchsia-200",
                  idle: "border-fuchsia-200 bg-fuchsia-50/40 text-fuchsia-700 hover:border-fuchsia-400",
                },
                {
                  key: "POSTS" as MediaFilter,
                  label: "Posts Only",
                  hint: "Image, Video & Carousel feed posts",
                  icon: <PictureOutlined />,
                  active: "border-teal-600 bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-sm shadow-teal-200",
                  idle: "border-teal-200 bg-teal-50/40 text-teal-700 hover:border-teal-400",
                },
              ]
            ).map((tab) => {
              const selected = mediaTab === tab.key;
              return (
                <Tooltip key={tab.key} title={tab.hint}>
                  <button
                    type="button"
                    onClick={() => setMediaTab(tab.key)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                      selected ? tab.active : tab.idle
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                </Tooltip>
              );
            })}
          </div>
          <Button
            size="small"
            icon={<ReloadOutlined />}
            loading={loading}
            onClick={() => void loadData(mediaTab)}
            className="!rounded-lg !border-slate-200 !text-xs !font-semibold !text-slate-700 hover:!border-slate-300"
          >
            Refresh
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                {
                  key: "ALL" as FilterTab,
                  label: "All",
                  hint: "Every loaded item",
                  count: reels.length,
                  icon: <VideoCameraOutlined />,
                  active: "border-indigo-500 bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-200",
                  idle: "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700",
                  countActive: "bg-white/20 text-white",
                  countIdle: "bg-slate-200/80 text-slate-600",
                },
                {
                  key: "CONFIGURED" as FilterTab,
                  label: "Auto-DM On",
                  hint: "Automation set up",
                  count: configuredCount,
                  icon: <CheckCircleOutlined />,
                  active: "border-emerald-500 bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-200",
                  idle: "border-emerald-200 bg-emerald-50/50 text-emerald-800 hover:border-emerald-400 hover:bg-emerald-50",
                  countActive: "bg-white/20 text-white",
                  countIdle: "bg-emerald-100 text-emerald-700",
                },
                {
                  key: "UNCONFIGURED" as FilterTab,
                  label: "Needs Setup",
                  hint: "No Auto-DM yet",
                  count: needsSetupCount,
                  icon: <ThunderboltOutlined />,
                  active: "border-fuchsia-500 bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white shadow-md shadow-fuchsia-200",
                  idle: "border-fuchsia-200 bg-fuchsia-50/50 text-fuchsia-800 hover:border-fuchsia-400 hover:bg-fuchsia-50",
                  countActive: "bg-white/20 text-white",
                  countIdle: "bg-fuchsia-100 text-fuchsia-700",
                },
              ]
            ).map((tab) => {
              const selected = filterTab === tab.key;
              return (
                <Tooltip key={tab.key} title={tab.hint}>
                  <button
                    type="button"
                    onClick={() => setFilterTab(tab.key)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all duration-200 ${
                      selected ? tab.active : tab.idle
                    }`}
                  >
                    <span className="text-sm">{tab.icon}</span>
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                        selected ? tab.countActive : tab.countIdle
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                </Tooltip>
              );
            })}
          </div>
          <Input.Search
            allowClear
            placeholder="Search caption, campaign ID, or media ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:max-w-sm"
          />
        </div>
      </div>

      {/* Media Table */}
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
          scroll={{ x: 1150 }}
          locale={{ emptyText: <Empty description="No matching Instagram Reels or Posts found." /> }}
          pagination={{
            defaultPageSize: 10,
            pageSizeOptions: ["10", "20", "50", "100"],
            showSizeChanger: true,
          }}
        />

        {/* Instagram Cursor Pagination Footer */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="font-bold text-slate-800">
              Loaded {reels.length} {mediaTab === "POSTS" ? "posts" : mediaTab === "REELS" ? "reels" : "items"}
            </span>
            <span className="text-slate-300">•</span>
            {hasMore ? (
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200">
                More available on Instagram
              </span>
            ) : (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                All available items loaded
              </span>
            )}
          </div>
          {hasMore && (
            <Button
              type="primary"
              icon={<DownOutlined />}
              loading={loadingMore}
              onClick={() => void loadMore()}
              className="!h-9 !rounded-xl !border-0 !bg-gradient-to-r !from-indigo-600 !to-violet-600 !px-4 !text-xs !font-bold !text-white shadow-sm shadow-indigo-200 hover:!from-indigo-500 hover:!to-violet-500"
            >
              Load More from Instagram
            </Button>
          )}
        </div>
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
                    {(() => {
                      const flow = getFlowMeta(c.requireFollow, c.includeLink);
                      return (
                        <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${flow.badgeClass}`}>
                          {flow.shortLabel}
                        </span>
                      );
                    })()}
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
              {(() => {
                const kind = mediaKindMeta(previewReel);
                if (previewReel.media_url && kind.isVideo) {
                  return (
                    <video
                      src={previewReel.media_url}
                      poster={previewReel.thumbnail_url || undefined}
                      controls
                      autoPlay
                      playsInline
                      className="max-h-[440px] w-full rounded-xl bg-black object-contain"
                    />
                  );
                }
                if (previewReel.media_url && !kind.isVideo) {
                  return (
                    <img
                      src={previewReel.media_url}
                      alt={previewReel.caption || kind.label}
                      className="max-h-[440px] w-full rounded-xl bg-slate-100 object-contain"
                    />
                  );
                }
                if (instagramEmbedUrl(previewReel.permalink)) {
                  return (
                    <iframe
                      src={instagramEmbedUrl(previewReel.permalink) || undefined}
                      title="Instagram Preview"
                      className="h-[440px] w-full rounded-xl border border-slate-200"
                      allowFullScreen
                    />
                  );
                }
                if (previewReel.thumbnail_url) {
                  return (
                    <img
                      src={previewReel.thumbnail_url}
                      alt="Media thumbnail"
                      className="max-h-[420px] w-full rounded-xl object-contain"
                    />
                  );
                }
                return null;
              })()}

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
        width="min(1180px, 96vw)"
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

            <div className="camp-form grid max-h-[calc(100vh-140px)] overflow-y-auto md:h-[calc(100vh-140px)] md:grid-cols-[1fr_380px] md:overflow-hidden">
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
                {/* 1 · Campaign Setup (compact 2-column layout with dropdown) */}
                <div className="space-y-2 rounded-xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/50 via-white to-cyan-50/40 px-3 py-2.5 shadow-sm">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-[10px] font-bold text-white shadow-sm">
                      1
                    </span>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-900">
                      Campaign Setup
                    </span>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="!mb-1 !text-[11px] !text-indigo-900">Campaign ID</label>
                      <Input
                        prefix={<ThunderboltOutlined className="text-indigo-500" />}
                        value={configDraft.campaignId}
                        onChange={(e) =>
                          setConfigDraft((d) => (d ? { ...d, campaignId: e.target.value } : d))
                        }
                        placeholder="WALKIN_DRIVE"
                        className="!border-indigo-200 !font-mono !text-xs !font-semibold hover:!border-indigo-400 focus:!border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="!mb-1 !text-[11px] !text-indigo-900">Reply Trigger</label>
                      <Select<TriggerType>
                        className="w-full"
                        value={configDraft.triggerType}
                        onChange={(val) => setConfigDraft((d) => (d ? { ...d, triggerType: val } : d))}
                        options={[
                          { value: "ALL", label: "Any Comment (Recommended)" },
                          { value: "KEYWORD", label: "Keyword(s) (comma-separated)" },
                          { value: "PINCODE", label: "6-digit Pincode" },
                        ]}
                      />
                    </div>
                  </div>

                  {(!configReel || configDraft.triggerType === "KEYWORD") && (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {!configReel && (
                        <div>
                          <label className="!mb-1 !text-[11px] !text-indigo-900">Instagram Reel / Post ID</label>
                          <Input
                            value={configDraft.reelId}
                            onChange={(e) =>
                              setConfigDraft((d) => (d ? { ...d, reelId: e.target.value } : d))
                            }
                            placeholder="e.g. 18092742763239679"
                            className="!border-indigo-200 !font-mono !text-xs"
                          />
                        </div>
                      )}
                      {configDraft.triggerType === "KEYWORD" && (
                        <div>
                          <label className="!mb-1 !text-[11px] !text-indigo-900">
                            Trigger Keywords <span className="font-normal text-slate-400">(comma-separated)</span>
                          </label>
                          <Input
                            value={configDraft.triggerKeyword}
                            onChange={(e) =>
                              setConfigDraft((d) => (d ? { ...d, triggerKeyword: e.target.value } : d))
                            }
                            placeholder="price, info, link, details"
                            className="!border-indigo-200 !text-xs"
                          />
                          {(() => {
                            const kws = parseKeywords(configDraft.triggerKeyword);
                            if (kws.length === 0) return null;
                            return (
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {kws.map((kw) => (
                                  <span
                                    key={kw.toLowerCase()}
                                    className="rounded-md bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700"
                                  >
                                    {kw}
                                  </span>
                                ))}
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 2 & 3 · Two simple independent choices instead of 4 duplicate cards */}
                <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-fuchsia-600 text-[11px] font-bold text-white">
                        2
                      </span>
                      <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        Should Users Follow First?
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() =>
                          setConfigDraft((d) => (d ? { ...d, requireFollow: false } : d))
                        }
                        className={`flex items-start gap-2.5 rounded-xl border-2 p-3 text-left transition-all ${
                          !configDraft.requireFollow
                            ? "border-emerald-500 bg-gradient-to-br from-emerald-50 to-teal-50 ring-2 ring-emerald-200 shadow-sm"
                            : "border-slate-200 bg-white hover:border-emerald-300"
                        }`}
                      >
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-sm text-white shadow-sm">
                          <ThunderboltOutlined />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-1">
                            <span className="text-xs font-extrabold text-slate-900">
                              Send Immediately
                            </span>
                            {!configDraft.requireFollow && (
                              <CheckCircleOutlined className="text-emerald-600" />
                            )}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-slate-500">
                            No follow check — DM goes right away.
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setConfigDraft((d) => (d ? { ...d, requireFollow: true } : d))
                        }
                        className={`flex items-start gap-2.5 rounded-xl border-2 p-3 text-left transition-all ${
                          configDraft.requireFollow
                            ? "border-fuchsia-500 bg-gradient-to-br from-fuchsia-50 to-violet-50 ring-2 ring-fuchsia-200 shadow-sm"
                            : "border-slate-200 bg-white hover:border-fuchsia-300"
                        }`}
                      >
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-fuchsia-500 to-violet-600 text-sm text-white shadow-sm">
                          <UserAddOutlined />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-1">
                            <span className="text-xs font-extrabold text-slate-900">
                              Ask to Follow First
                            </span>
                            {configDraft.requireFollow && (
                              <CheckCircleOutlined className="text-fuchsia-600" />
                            )}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-slate-500">
                            Verify follow before sending main DM.
                          </span>
                        </span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-sky-600 text-[11px] font-bold text-white">
                        3
                      </span>
                      <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                        What Should the Final DM Include?
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() =>
                          setConfigDraft((d) => {
                            if (!d) return d;
                            const isDefault =
                              !d.dmMessage.trim() ||
                              d.dmMessage.trim() === DEFAULT_DM_TEXT;
                            return {
                              ...d,
                              includeLink: true,
                              dmMessage: isDefault ? DEFAULT_DM_LINK : d.dmMessage,
                            };
                          })
                        }
                        className={`flex items-start gap-2.5 rounded-xl border-2 p-3 text-left transition-all ${
                          configDraft.includeLink
                            ? "border-sky-500 bg-gradient-to-br from-sky-50 to-cyan-50 ring-2 ring-sky-200 shadow-sm"
                            : "border-slate-200 bg-white hover:border-sky-300"
                        }`}
                      >
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 text-sm text-white shadow-sm">
                          <LinkOutlined />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-1">
                            <span className="text-xs font-extrabold text-slate-900">
                              Message + Link Button
                            </span>
                            {configDraft.includeLink && (
                              <CheckCircleOutlined className="text-sky-600" />
                            )}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-slate-500">
                            Adds a tracked clickable button link.
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setConfigDraft((d) => {
                            if (!d) return d;
                            const isDefault =
                              !d.dmMessage.trim() ||
                              d.dmMessage.trim() === DEFAULT_DM_LINK;
                            return {
                              ...d,
                              includeLink: false,
                              dmMessage: isDefault ? DEFAULT_DM_TEXT : d.dmMessage,
                            };
                          })
                        }
                        className={`flex items-start gap-2.5 rounded-xl border-2 p-3 text-left transition-all ${
                          !configDraft.includeLink
                            ? "border-amber-500 bg-gradient-to-br from-amber-50 to-orange-50 ring-2 ring-amber-200 shadow-sm"
                            : "border-slate-200 bg-white hover:border-amber-300"
                        }`}
                      >
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 text-sm text-white shadow-sm">
                          <MessageOutlined />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-1">
                            <span className="text-xs font-extrabold text-slate-900">
                              Text Message Only
                            </span>
                            {!configDraft.includeLink && (
                              <CheckCircleOutlined className="text-amber-600" />
                            )}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-slate-500">
                            Plain text only — no link, no button.
                          </span>
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Live summary pill */}
                  {(() => {
                    const activeFlow = getFlowMeta(
                      configDraft.requireFollow,
                      configDraft.includeLink,
                    );
                    return (
                      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-900/[0.04] px-3 py-2 text-[11px] font-semibold text-slate-700">
                        <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-bold ${activeFlow.badgeClass}`}>
                          {activeFlow.icon} {activeFlow.shortLabel}
                        </span>
                        <span>{activeFlow.flowSteps}</span>
                      </div>
                    );
                  })()}
                </div>

                {configDraft.requireFollow && (
                  <div className="space-y-3 rounded-xl border border-fuchsia-200 bg-fuchsia-50/40 p-3.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-fuchsia-700">
                      Follow-Gate Settings (Sent before main DM)
                    </div>
                    <div>
                      <label>
                        Follow-Gate Message{" "}
                        <span className="font-normal text-slate-400">
                          ({"{username}"}, {"{comment}"}, {"{pincode}"})
                        </span>
                      </label>
                      <Input.TextArea
                        autoSize={{ minRows: 2, maxRows: 5 }}
                        maxLength={MAX_BUTTON_BODY_CHARS}
                        showCount
                        value={configDraft.followGateMessage}
                        onChange={(e) =>
                          setConfigDraft((d) =>
                            d ? { ...d, followGateMessage: e.target.value } : d,
                          )
                        }
                      />
                    </div>
                    <div>
                      <label>Not-Following Retry Message</label>
                      <Input.TextArea
                        autoSize={{ minRows: 2, maxRows: 4 }}
                        maxLength={MAX_BUTTON_BODY_CHARS}
                        showCount
                        value={configDraft.notFollowingMessage}
                        onChange={(e) =>
                          setConfigDraft((d) =>
                            d ? { ...d, notFollowingMessage: e.target.value } : d,
                          )
                        }
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label>Follow Button Label (max 20)</label>
                        <Input
                          maxLength={MAX_BUTTON_TITLE_CHARS}
                          showCount
                          value={configDraft.followButtonTitle}
                          onChange={(e) =>
                            setConfigDraft((d) =>
                              d ? { ...d, followButtonTitle: e.target.value } : d,
                            )
                          }
                          placeholder={DEFAULT_FOLLOW_LABEL}
                        />
                      </div>
                      <div>
                        <label>Verify Button Label (max 20)</label>
                        <Input
                          maxLength={MAX_BUTTON_TITLE_CHARS}
                          showCount
                          value={configDraft.verifyButtonTitle}
                          onChange={(e) =>
                            setConfigDraft((d) =>
                              d ? { ...d, verifyButtonTitle: e.target.value } : d,
                            )
                          }
                          placeholder={DEFAULT_VERIFY_LABEL}
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label>
                    {configDraft.requireFollow ? "Main DM Message (Sent AFTER follow)" : "Main DM Message"}{" "}
                    <span className="font-normal text-slate-400">
                      {configDraft.includeLink
                        ? "({username}, {comment}, {pincode}, {link})"
                        : "({username}, {comment}, {pincode})"}
                    </span>
                  </label>
                  <Input.TextArea
                    autoSize={{ minRows: 4, maxRows: 10 }}
                    value={configDraft.dmMessage}
                    onChange={(e) => setConfigDraft((d) => (d ? { ...d, dmMessage: e.target.value } : d))}
                  />
                  {(() => {
                    const trimmed = configDraft.dmMessage.trim();
                    const chars = trimmed.length;
                    const bytes = utf8ByteLength(trimmed);
                    const isOverButtonLimit = configDraft.includeLink && chars > MAX_BUTTON_BODY_CHARS;
                    const extraLinkBytes = isOverButtonLimit
                      ? (trimmed.includes("{link}") ? 50 : 57)
                      : 0;
                    const totalBytes = bytes + extraLinkBytes;
                    const over = totalBytes > MAX_PLAIN_TEXT_BYTES;
                    const mentionsButton = !configDraft.includeLink && /\bbutton\b/i.test(configDraft.dmMessage);
                    return (
                      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span
                          className={
                            over
                              ? "font-semibold text-rose-600"
                              : isOverButtonLimit
                                ? "font-medium text-amber-600"
                                : mentionsButton
                                  ? "font-medium text-amber-600"
                                  : "text-slate-400"
                          }
                        >
                          {over
                            ? "Exceeds Meta's 1,000 UTF-8 byte limit."
                            : isOverButtonLimit
                              ? "Over 640 chars — Meta sends as plain text with clickable link (no button)."
                              : configDraft.includeLink
                                ? "Up to 640 chars sends with a button; 641–1,000 bytes sends as plain text + link."
                                : mentionsButton
                                  ? "Tip: Text Only mode has no button — remove the word \"button\" if not needed."
                                  : "Plain text only (no link or button attached)."}
                        </span>
                        <span className={`font-medium ${over ? "text-rose-600" : isOverButtonLimit ? "text-amber-600" : "text-slate-400"}`}>
                          {chars} chars · {totalBytes} / {MAX_PLAIN_TEXT_BYTES} bytes
                        </span>
                      </div>
                    );
                  })()}
                </div>

                {configDraft.includeLink && (
                  <>
                    <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
                      <div>
                        <label>Landing Page URL (optional — defaults to signup)</label>
                        <Input
                          value={configDraft.landingPage}
                          onChange={(e) =>
                            setConfigDraft((d) => (d ? { ...d, landingPage: e.target.value } : d))
                          }
                          placeholder="https://www.askoxy.ai/main/viewjobdetails/default/ALL"
                        />
                      </div>
                      <div>
                        <label>Button Label (max 20)</label>
                        <Input
                          maxLength={MAX_BUTTON_TITLE_CHARS}
                          showCount
                          value={configDraft.ctaButtonTitle}
                          onChange={(e) =>
                            setConfigDraft((d) =>
                              d ? { ...d, ctaButtonTitle: e.target.value } : d,
                            )
                          }
                          placeholder={DEFAULT_CTA_LABEL}
                        />
                      </div>
                    </div>

                    <div>
                      <label>
                        24h Reminder Message{" "}
                        <span className="font-normal text-slate-400">
                          (sent only within Meta&apos;s 24h window from the user&apos;s last reply/tap)
                        </span>
                      </label>
                      <Input.TextArea
                        autoSize={{ minRows: 3, maxRows: 6 }}
                        maxLength={MAX_BUTTON_BODY_CHARS}
                        value={configDraft.reminderMessage}
                        onChange={(e) =>
                          setConfigDraft((d) => (d ? { ...d, reminderMessage: e.target.value } : d))
                        }
                        placeholder="Hi {username}, quick reminder — check details below. Reply STOP to opt out."
                      />
                    </div>
                  </>
                )}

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
                  <div className="grid items-start gap-4">
                    {configDraft.requireFollow && (
                      <>
                        <div className="min-w-0">
                          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-fuchsia-600">
                            Step 1 · Follow-Gate DM
                          </div>
                          <div className="overflow-hidden rounded-2xl rounded-tl-md border border-fuchsia-200 bg-white shadow-sm">
                            <div className="whitespace-pre-wrap break-words px-3.5 py-3 text-left text-sm leading-relaxed text-slate-800">
                              {renderTemplate(configDraft.followGateMessage || DEFAULT_FOLLOW_GATE)}
                            </div>
                            <div className="space-y-1.5 border-t border-slate-100 bg-slate-50 p-2.5">
                              <span className="block w-full rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 py-2 text-center text-xs font-semibold text-white">
                                {configDraft.followButtonTitle.trim() || DEFAULT_FOLLOW_LABEL}
                              </span>
                              <span className="block w-full rounded-xl border border-fuchsia-300 bg-white py-2 text-center text-xs font-semibold text-fuchsia-700">
                                {configDraft.verifyButtonTitle.trim() || DEFAULT_VERIFY_LABEL}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="min-w-0">
                          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-600">
                            Step 2 · If Not Following Yet (Repeats until followed)
                          </div>
                          <div className="overflow-hidden rounded-2xl rounded-tl-md border border-amber-200 bg-white shadow-sm">
                            <div className="whitespace-pre-wrap break-words px-3.5 py-3 text-left text-xs leading-relaxed text-slate-700">
                              {renderTemplate(configDraft.notFollowingMessage || DEFAULT_NOT_FOLLOWING)}
                            </div>
                            <div className="space-y-1.5 border-t border-amber-100 bg-amber-50/40 p-2.5">
                              <span className="block w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-1.5 text-center text-xs font-semibold text-white">
                                {configDraft.followButtonTitle.trim() || DEFAULT_FOLLOW_LABEL}
                              </span>
                              <span className="block w-full rounded-xl border border-amber-300 bg-white py-1.5 text-center text-xs font-semibold text-amber-700">
                                {configDraft.verifyButtonTitle.trim() || DEFAULT_VERIFY_LABEL}
                              </span>
                            </div>
                          </div>
                        </div>
                      </>
                    )}

                    <div className="min-w-0">
                      <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        {configDraft.requireFollow ? "Step 3 · After Follow (Final DM)" : "Main DM"}
                      </div>
                      {(() => {
                        const sendAsButton =
                          configDraft.includeLink &&
                          configDraft.dmMessage.trim().length <= MAX_BUTTON_BODY_CHARS;
                        const sendAsInlineLink =
                          configDraft.includeLink &&
                          configDraft.dmMessage.trim().length > MAX_BUTTON_BODY_CHARS;
                        return (
                          <div className="overflow-hidden rounded-2xl rounded-tl-md border border-slate-200 bg-white shadow-sm">
                            <div className="whitespace-pre-wrap break-words px-3.5 py-3 text-left text-sm leading-relaxed text-slate-800">
                              {configDraft.dmMessage.trim()
                                ? renderTemplate(configDraft.dmMessage)
                                : configDraft.includeLink
                                  ? "Tap below to continue."
                                  : "Thanks for your comment!"}
                              {sendAsInlineLink && !configDraft.dmMessage.includes("{link}") && (
                                <span className="mt-2 block font-mono text-xs text-sky-600 underline">
                                  https://www.askoxy.ai/r/••••••••
                                </span>
                              )}
                            </div>
                            {sendAsButton && (
                              <div className="border-t border-slate-100 bg-slate-50 p-2.5">
                                <span className="block w-full rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 py-2 text-center text-xs font-semibold text-white">
                                  {configDraft.ctaButtonTitle.trim() || DEFAULT_CTA_LABEL}
                                </span>
                              </div>
                            )}
                            {sendAsInlineLink && (
                              <div className="border-t border-amber-100 bg-amber-50 px-3 py-1.5 text-[10px] font-semibold text-amber-700">
                                Sent as plain text + link (message exceeds 640-char button limit)
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    {configDraft.includeLink && configDraft.reminderMessage?.trim() && (
                      <div className="min-w-0">
                        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          If not clicked (within 24h window):
                        </div>
                        <div className="overflow-hidden rounded-2xl rounded-tl-md border border-slate-200 bg-white shadow-sm">
                          <div className="whitespace-pre-wrap break-words px-3.5 py-3 text-left text-sm leading-relaxed text-slate-700">
                            {renderTemplate(configDraft.reminderMessage)}
                          </div>
                          <div className="border-t border-slate-100 bg-slate-50 p-2.5">
                            <span className="block w-full rounded-xl bg-slate-800 py-2 text-center text-xs font-semibold text-white">
                              {configDraft.ctaButtonTitle.trim() || DEFAULT_CTA_LABEL}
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