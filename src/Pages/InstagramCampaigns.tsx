import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Empty,
  Input,
  Modal,
  Segmented,
  Select,
  Space,
  Switch,
  Tag,
  Typography,
  message,
} from "antd";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CommentOutlined,
  EditOutlined,
  HeartOutlined,
  LinkOutlined,
  PlayCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
  ThunderboltOutlined,
  VideoCameraOutlined,
} from "@ant-design/icons";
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

function formatDmPreviewText(template: string): string {
  return (template || "")
    .replace(/\{username\}/g, "harish_official")
    .replace(/\{comment\}/g, "Interested!")
    .replace(/\{pincode\}/g, "500081")
    .replace(/\{link\}/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/[:\-]+$/, "")
    .trim();
}

function instagramEmbedUrl(permalink?: string | null): string | null {
  if (!permalink) return null;
  const clean = permalink.split("?")[0].replace(/\/+$/, "");
  return `${clean}/embed`;
}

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
      setConfigDraft(null);
      setConfigReel(null);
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-rose-50/30 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-500 via-rose-500 to-amber-400 text-lg text-white shadow-md shadow-rose-100">
              <VideoCameraOutlined />
            </span>
            <div>
              <Typography.Title level={3} className="!mb-0">
                Instagram Reels & Auto-DM Campaigns
              </Typography.Title>
              <Typography.Text type="secondary">
                Preview your Reels, configure instant button DMs, and automate 24-hour unclicked follow-ups.
              </Typography.Text>
            </div>
          </div>
          <Space wrap>
            <Button icon={<ReloadOutlined />} onClick={() => void loadData()} loading={loading}>
              Refresh Reels
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openManualConfig}>
              Manual Campaign
            </Button>
          </Space>
        </div>

        {/* Summary KPIs */}
        {reelsData && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 p-4 text-white shadow-sm">
              <div className="text-xs font-medium uppercase tracking-wider text-indigo-100">
                Total Reels
              </div>
              <div className="mt-1 text-3xl font-bold">{reelsData.totalReels}</div>
            </div>
            <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-4 text-white shadow-sm">
              <div className="text-xs font-medium uppercase tracking-wider text-emerald-100">
                Configured
              </div>
              <div className="mt-1 text-3xl font-bold">{reelsData.campaignConfigured}</div>
            </div>
            <div className="rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 p-4 text-white shadow-sm">
              <div className="text-xs font-medium uppercase tracking-wider text-amber-100">
                Not Configured
              </div>
              <div className="mt-1 text-3xl font-bold">{reelsData.campaignNotConfigured}</div>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-rose-500">
                <HeartOutlined /> Total Likes
              </div>
              <div className="mt-1 text-3xl font-bold text-slate-900">
                {reelsData.totalLikes.toLocaleString()}
              </div>
            </div>
            <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-600">
                <CommentOutlined /> Total Comments
              </div>
              <div className="mt-1 text-3xl font-bold text-slate-900">
                {reelsData.totalComments.toLocaleString()}
              </div>
            </div>
          </div>
        )}

        {reelsError && (
          <Alert
            type="warning"
            showIcon
            message="Could not load live Reels from Meta"
            description={`${reelsError} — You can still create or review campaigns below.`}
          />
        )}

        {/* Filter Bar */}
        <Card className="rounded-2xl border-slate-200 shadow-sm" bodyStyle={{ padding: "14px 20px" }}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Segmented<FilterTab>
              value={filterTab}
              onChange={(val) => setFilterTab(val)}
              options={[
                { label: `All Reels (${reels.length})`, value: "ALL" },
                { label: `Configured (${reels.filter((r) => r.campaignExists).length})`, value: "CONFIGURED" },
                { label: `Needs Setup (${reels.filter((r) => !r.campaignExists).length})`, value: "UNCONFIGURED" },
              ]}
            />
            <Input.Search
              allowClear
              placeholder="Search Reel caption, campaign ID, or Reel ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-sm"
            />
          </div>
        </Card>

        {/* Clean Compact Reel Cards Grid */}
        {loading && reels.length === 0 ? (
          <Card loading className="rounded-2xl" />
        ) : filteredReels.length === 0 ? (
          <Card className="rounded-2xl">
            <Empty description="No matching Instagram Reels found." />
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredReels.map((reel) => {
              const isConfigured = reel.campaignExists && reel.campaign !== null;

              return (
                <div
                  key={reel.id}
                  className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:shadow-md ${
                    isConfigured
                      ? reel.campaign?.active
                        ? "border-emerald-200"
                        : "border-slate-200"
                      : "border-amber-200"
                  }`}
                >
                  <div>
                    {/* Top strip */}
                    <div
                      className={`h-1.5 w-full ${
                        isConfigured
                          ? reel.campaign?.active
                            ? "bg-gradient-to-r from-emerald-500 to-teal-500"
                            : "bg-slate-300"
                          : "bg-gradient-to-r from-amber-400 to-orange-500"
                      }`}
                    />

                    <div className="p-5">
                      {/* Thumbnail + Meta */}
                      <div className="flex gap-4">
                        <button
                          type="button"
                          onClick={() => setPreviewReel(reel)}
                          className="group relative h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 focus:outline-none"
                          title="Preview Reel"
                        >
                          {reel.thumbnail_url ? (
                            <img
                              src={reel.thumbnail_url}
                              alt="Reel thumbnail"
                              className="h-full w-full object-cover transition group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-fuchsia-500 via-rose-500 to-amber-400 text-white">
                              <VideoCameraOutlined className="text-xl" />
                            </div>
                          )}
                          <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white transition group-hover:bg-black/45">
                            <PlayCircleOutlined className="text-2xl drop-shadow" />
                          </span>
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            {isConfigured ? (
                              reel.campaign?.active ? (
                                <Tag icon={<CheckCircleOutlined />} color="success" className="!mr-0">
                                  Active
                                </Tag>
                              ) : (
                                <Tag icon={<ClockCircleOutlined />} color="default" className="!mr-0">
                                  Paused
                                </Tag>
                              )
                            ) : (
                              <Tag icon={<ThunderboltOutlined />} color="warning" className="!mr-0">
                                Not Configured
                              </Tag>
                            )}
                            <span className="text-xs text-slate-400">
                              {reel.timestamp ? new Date(reel.timestamp).toLocaleDateString() : ""}
                            </span>
                          </div>

                          <p className="mt-2 line-clamp-3 text-sm font-medium text-slate-800">
                            {reel.caption || (
                              <span className="italic text-slate-400">No caption on this Reel</span>
                            )}
                          </p>

                          <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1 font-medium text-rose-600">
                              <HeartOutlined /> {reel.like_count}
                            </span>
                            <span className="inline-flex items-center gap-1 font-medium text-sky-600">
                              <CommentOutlined /> {reel.comments_count}
                            </span>
                            <button
                              type="button"
                              onClick={() => setPreviewReel(reel)}
                              className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                            >
                              <PlayCircleOutlined /> Preview
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Automation summary OR compact CTA */}
                      {isConfigured && reel.campaign ? (
                        <div className="mt-4 space-y-2.5 rounded-xl border border-emerald-100 bg-emerald-50/40 p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Space size={4} wrap>
                              <Tag color="purple">{reel.campaign.campaignId}</Tag>
                              <Tag color="blue">
                                {triggerLabel(reel.campaign.triggerType, reel.campaign.triggerKeyword)}
                              </Tag>
                            </Space>
                            <Switch
                              size="small"
                              checked={reel.campaign.active}
                              loading={saving}
                              onChange={(checked) => void toggleActive(reel, checked)}
                            />
                          </div>
                          <p className="line-clamp-2 text-xs text-slate-700">
                            <span className="font-semibold text-slate-900">Auto-DM: </span>
                            {reel.campaign.dmMessage}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                            <span className="rounded bg-white px-2 py-0.5 ring-1 ring-slate-200">
                              Button → {reel.campaign.landingPage || "/userregister"}
                            </span>
                            {reel.campaign.reminderMessage && (
                              <span className="rounded bg-indigo-50 px-2 py-0.5 text-indigo-700">
                                24h Reminder ON
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="mt-4 rounded-xl border border-dashed border-amber-200 bg-amber-50/40 p-3.5 text-xs text-amber-800">
                          No Auto-DM configured yet. Click below to set the message, CTA button destination, and 24h reminder.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3">
                    {reel.permalink ? (
                      <a
                        href={reel.permalink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-indigo-600"
                      >
                        <LinkOutlined /> Open on Instagram
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">ID: {reel.id}</span>
                    )}

                    <Button
                      type={isConfigured ? "default" : "primary"}
                      size="small"
                      icon={isConfigured ? <EditOutlined /> : <ThunderboltOutlined />}
                      onClick={() => openReelConfig(reel)}
                    >
                      {isConfigured ? "Edit Auto-DM" : "Configure Auto-DM"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Other DB Campaigns */}
        {unlinkedCampaigns.length > 0 && (
          <Card title="Other Saved Campaigns" className="rounded-2xl border-slate-200 shadow-sm">
            <div className="grid gap-4 md:grid-cols-2">
              {unlinkedCampaigns.map((c) => (
                <div key={c.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between">
                    <Space>
                      <Tag color="purple">{c.campaignId}</Tag>
                      <Tag color="blue">{triggerLabel(c.triggerType, c.triggerKeyword)}</Tag>
                    </Space>
                    <Tag color={c.active ? "green" : "default"}>{c.active ? "Active" : "Paused"}</Tag>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">Reel ID: {c.reelId}</p>
                  <p className="mt-2 text-sm text-slate-800">{c.dmMessage}</p>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      {/* Reel Preview Modal */}
      <Modal
        open={Boolean(previewReel)}
        onCancel={() => setPreviewReel(null)}
        footer={
          previewReel && (
            <Space>
              {previewReel.permalink && (
                <Button
                  icon={<LinkOutlined />}
                  href={previewReel.permalink}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open on Instagram
                </Button>
              )}
              <Button
                type="primary"
                icon={<ThunderboltOutlined />}
                onClick={() => {
                  const selected = previewReel;
                  setPreviewReel(null);
                  openReelConfig(selected);
                }}
              >
                {previewReel.campaignExists ? "Edit Auto-DM" : "Configure Auto-DM"}
              </Button>
            </Space>
          )
        }
        title="Instagram Reel Preview"
        width={520}
        destroyOnClose
      >
        {previewReel && (
          <div className="space-y-4">
            {previewReel.media_url ? (
              <video
                src={previewReel.media_url}
                poster={previewReel.thumbnail_url || undefined}
                controls
                autoPlay
                playsInline
                className="max-h-[460px] w-full rounded-xl bg-black object-contain"
              />
            ) : instagramEmbedUrl(previewReel.permalink) ? (
              <iframe
                src={instagramEmbedUrl(previewReel.permalink) || undefined}
                title="Instagram Reel Preview"
                className="h-[460px] w-full rounded-xl border border-slate-200"
                allowFullScreen
              />
            ) : previewReel.thumbnail_url ? (
              <img
                src={previewReel.thumbnail_url}
                alt="Reel thumbnail"
                className="max-h-[420px] w-full rounded-xl object-contain"
              />
            ) : null}

            <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-800">
              {previewReel.caption || "No caption"}
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1 text-rose-600">
                <HeartOutlined /> {previewReel.like_count} likes
              </span>
              <span className="inline-flex items-center gap-1 text-sky-600">
                <CommentOutlined /> {previewReel.comments_count} comments
              </span>
              <span className="font-mono">Reel ID: {previewReel.id}</span>
            </div>
          </div>
        )}
      </Modal>

      {/* Clean Configure / Edit Modal with Live DM Button Preview */}
      <Modal
        open={Boolean(configDraft)}
        onCancel={() => {
          setConfigDraft(null);
          setConfigReel(null);
        }}
        onOk={() => void saveConfig()}
        okText={configDraft?.id ? "Save Changes" : "Save & Activate"}
        confirmLoading={saving}
        title={configDraft?.id ? "Edit Reel Auto-DM" : "Configure Reel Auto-DM"}
        width={880}
        destroyOnClose
      >
        {configDraft && (
          <div className="grid gap-6 pt-2 md:grid-cols-5">
            {/* Left Form */}
            <div className="space-y-4 md:col-span-3">
              {configReel && (
                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  {configReel.thumbnail_url && (
                    <img
                      src={configReel.thumbnail_url}
                      alt="Selected reel"
                      className="h-14 w-12 shrink-0 rounded-lg object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-xs font-medium text-slate-800">
                      {configReel.caption || "Selected Instagram Reel"}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                      ID: {configReel.id}
                    </p>
                  </div>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Campaign ID
                  </label>
                  <Input
                    value={configDraft.campaignId}
                    onChange={(e) =>
                      setConfigDraft((d) => (d ? { ...d, campaignId: e.target.value } : d))
                    }
                    placeholder="WALKIN_DRIVE"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Reply Trigger
                  </label>
                  <Select<TriggerType>
                    className="w-full"
                    value={configDraft.triggerType}
                    onChange={(val) =>
                      setConfigDraft((d) => (d ? { ...d, triggerType: val } : d))
                    }
                    options={[
                      { value: "ALL", label: "Any Comment (Recommended)" },
                      { value: "KEYWORD", label: "Exact Keyword" },
                      { value: "PINCODE", label: "6-digit Pincode" },
                    ]}
                  />
                </div>
              </div>

              {!configReel && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Instagram Reel ID
                  </label>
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
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Trigger Keyword
                  </label>
                  <Input
                    value={configDraft.triggerKeyword}
                    onChange={(e) =>
                      setConfigDraft((d) => (d ? { ...d, triggerKeyword: e.target.value } : d))
                    }
                    placeholder="Interested"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Main DM Message{" "}
                  <span className="font-normal text-slate-400">
                    ({"{username}"}, {"{comment}"}, {"{pincode}"})
                  </span>
                </label>
                <Input.TextArea
                  rows={3}
                  maxLength={640}
                  showCount
                  value={configDraft.dmMessage}
                  onChange={(e) =>
                    setConfigDraft((d) => (d ? { ...d, dmMessage: e.target.value } : d))
                  }
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Sent with a clickable <strong>Continue</strong> button (automatically opens your Landing Page and tracks clicks).
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Landing Page URL (where the Continue button goes)
                </label>
                <Input
                  value={configDraft.landingPage}
                  onChange={(e) =>
                    setConfigDraft((d) => (d ? { ...d, landingPage: e.target.value } : d))
                  }
                  placeholder="https://www.askoxy.ai/main/viewjobdetails/default/ALL"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  24h Reminder Message (sent only if user has NOT clicked after 24 hours)
                </label>
                <Input.TextArea
                  rows={2}
                  maxLength={640}
                  value={configDraft.reminderMessage}
                  onChange={(e) =>
                    setConfigDraft((d) => (d ? { ...d, reminderMessage: e.target.value } : d))
                  }
                  placeholder="Hi {username}, quick reminder — check details below. Reply STOP to opt out."
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <Switch
                  checked={configDraft.active}
                  onChange={(checked) =>
                    setConfigDraft((d) => (d ? { ...d, active: checked } : d))
                  }
                />
                <span className="text-xs font-semibold text-slate-700">Campaign Active</span>
              </div>
            </div>

            {/* Right Live DM Button Preview */}
            <div className="md:col-span-2">
              <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/70 via-white to-rose-50/60 p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  Live Instagram DM Preview
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  How it appears in the user&apos;s Instagram DM:
                </p>

                <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="p-3.5 text-sm text-slate-800 whitespace-pre-wrap">
                    {formatDmPreviewText(configDraft.dmMessage) || "Tap below to continue."}
                  </div>
                  <div className="border-t border-slate-100 bg-slate-50 p-2.5 text-center">
                    <span className="inline-block w-full rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 py-2 text-xs font-semibold text-white">
                      Continue
                    </span>
                  </div>
                </div>

                {configDraft.reminderMessage?.trim() && (
                  <div className="mt-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      If not clicked in 24h:
                    </div>
                    <div className="mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                      <div className="p-3 text-xs text-slate-700 whitespace-pre-wrap">
                        {formatDmPreviewText(configDraft.reminderMessage)}
                      </div>
                      <div className="border-t border-slate-100 bg-slate-50 p-2 text-center">
                        <span className="inline-block w-full rounded-lg bg-slate-800 py-1.5 text-[11px] font-semibold text-white">
                          Continue
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
