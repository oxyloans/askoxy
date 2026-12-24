import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Button,
  Input,
  Modal,
  Select,
  Table,
  Tag,
  Tooltip,
  Typography,
  message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  CheckCircleOutlined,
  CheckOutlined,
  CopyOutlined,
  ExclamationCircleOutlined,
  EyeOutlined,
  HeartOutlined,
  LinkOutlined,
  SendOutlined,
  UserOutlined,
  TeamOutlined,
  ThunderboltOutlined,
  AimOutlined,
  ApiOutlined,
  InstagramOutlined,
  MessageOutlined,
} from "@ant-design/icons";
import axios from "axios";
import BASE_URL from "../Config";
import { adminApi } from "../utils/axiosInstances";

// const BASE_URL = "http://localhost:9876/api";

interface InstagramLead {
  id: number;
  leadToken: string;
  clickCount: number;
  instagramUserId: string | null;
  instagramUsername: string | null;
  commentId?: string | null;
  commentText: string | null;
  pincode: string | null;
  campaignId: string | null;
  reelId: string | null;
  status: string;
  dmError?: string | null;
  optedIn: boolean;
  reminderSent?: boolean;
  createdAt: string;
  commentedAt: string | null;
  finalDmSentAt?: string | null;
  isFollowing?: boolean | null;
  followCheckedAt?: string | null;
  followCheckAttempts?: number | null;
  lastClickedAt: string | null;
  connectedAt: string | null;
}

const API_URL = `${BASE_URL}/vibecode-service/instagram/leads`;

function trackedLink(token: string): string {
  return `https://www.askoxy.ai/r/${encodeURIComponent(token)}`;
}

function readError(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const serverMessage = (error.response?.data as { message?: string } | undefined)?.message;
    if (serverMessage) return serverMessage;
    if (error.response?.status) return `Request failed (${error.response.status}).`;
  }
  return error instanceof Error ? error.message : fallback;
}

function formatDay(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTime(value: string | null): string {
  if (!value) return "";
  return new Date(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).toUpperCase();
}

function formatDate(value: string | null): string {
  return value ? `${formatDay(value)}  ·  ${formatTime(value)}` : "—";
}

const STATUS_STYLES: Record<string, { pill: string; dot: string }> = {
  GATE_SENT: { pill: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200", dot: "bg-fuchsia-500" },
  FOLLOW_REQUIRED: { pill: "bg-amber-50 text-amber-700 ring-amber-200", dot: "bg-amber-500" },
  FOLLOW_VERIFIED: { pill: "bg-sky-50 text-sky-700 ring-sky-200", dot: "bg-sky-500" },
  DM_SENT: { pill: "bg-emerald-50 text-emerald-700 ring-emerald-200", dot: "bg-emerald-500" },
  DM_FAILED: { pill: "bg-rose-50 text-rose-700 ring-rose-200", dot: "bg-rose-500" },
  FINAL_DM_FAILED: { pill: "bg-rose-50 text-rose-700 ring-rose-200", dot: "bg-rose-500" },
  CLICKED: { pill: "bg-indigo-50 text-indigo-700 ring-indigo-200", dot: "bg-indigo-500" },
  CONNECTED: { pill: "bg-cyan-50 text-cyan-700 ring-cyan-200", dot: "bg-cyan-500" },
  REMINDER_SENT: { pill: "bg-violet-50 text-violet-700 ring-violet-200", dot: "bg-violet-500" },
  INTERESTED: { pill: "bg-pink-50 text-pink-700 ring-pink-200", dot: "bg-pink-500" },
  COMPLETED: { pill: "bg-teal-50 text-teal-700 ring-teal-200", dot: "bg-teal-500" },
};

function StatusPill({ status }: { status: string }) {
  const style = STATUS_STYLES[status] || {
    pill: "bg-slate-50 text-slate-600 ring-slate-200",
    dot: "bg-slate-400",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide ring-1 ${style.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status.replace(/_/g, " ")}
    </span>
  );
}

/* Animations + antd overrides for this page */
const pageStyles = `
  @keyframes fadeUp3d {
    0%   { opacity: 0; transform: perspective(800px) translateY(24px) rotateX(18deg); }
    100% { opacity: 1; transform: perspective(800px) translateY(0) rotateX(0deg); }
  }
  @keyframes floatIcon {
    0%, 100% { transform: translateY(0) rotate(0deg); }
    50%      { transform: translateY(-5px) rotate(-6deg); }
  }
  @keyframes popIn {
    0%   { opacity: 0; transform: perspective(900px) scale(.9) rotateX(14deg); }
    100% { opacity: 1; transform: perspective(900px) scale(1) rotateX(0deg); }
  }
  .anim-up { animation: fadeUp3d .7s cubic-bezier(.2,.8,.2,1) both; }
  .tilt-card { transition: transform .35s ease, box-shadow .35s ease; transform-style: preserve-3d; }
  .tilt-card:hover { transform: perspective(700px) translateY(-6px) rotateX(6deg) rotateY(-4deg); }

  .leads-table .ant-table-thead > tr > th {
    background: #f8fafc !important;
    color: #475569 !important;
    font-weight: 700 !important;
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: .05em;
    border-bottom: 1px solid #e2e8f0 !important;
    padding: 12px 14px !important;
    white-space: nowrap;
  }
  .leads-table .ant-table-thead > tr > th::before { display: none; }
  .leads-table .ant-table-tbody > tr > td {
    vertical-align: middle;
    padding: 12px 14px !important;
    border-bottom: 1px solid #f1f5f9 !important;
  }
  .leads-table .ant-table-tbody > tr:hover > td { background: #f8fafc !important; }
  .leads-table .ant-table-content::-webkit-scrollbar,
  .leads-table .ant-table-body::-webkit-scrollbar { height: 8px; }
  .leads-table .ant-table-content::-webkit-scrollbar-thumb,
  .leads-table .ant-table-body::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 999px; }
  .leads-table .ant-table-content::-webkit-scrollbar-track,
  .leads-table .ant-table-body::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 999px; }
  .leads-table .ant-pagination { margin: 16px 4px 4px !important; }

  .lead-modal .ant-modal-content { padding: 0 !important; overflow: hidden; border-radius: 22px !important; }
  .lead-modal .ant-modal-body { padding: 0 !important; }
  .lead-modal .ant-modal-close { top: 14px; right: 14px; }
  .lead-modal .modal-inner { animation: popIn .45s cubic-bezier(.2,.8,.2,1) both; }
`;

export default function InstagramLeads() {
  const [leads, setLeads] = useState<InstagramLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newLeadLink, setNewLeadLink] = useState("");
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<InstagramLead | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [campaignFilter, setCampaignFilter] = useState<string>("ALL");

  const loadLeads = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await adminApi.get<InstagramLead[]>(API_URL);
      setLeads(response.data);
    } catch (error) {
      if (!silent) {
        message.error(readError(error, "Could not load Instagram leads."));
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  // Keep the open details popup in sync with refreshed data
  useEffect(() => {
    if (!selectedLead) return;
    const fresh = leads.find((l) => l.id === selectedLead.id);
    if (fresh && fresh !== selectedLead) setSelectedLead(fresh);
  }, [leads]);

  const createLeadLink = async () => {
    setCreating(true);
    try {
      const response = await adminApi.post<InstagramLead>(API_URL);
      setNewLeadLink(trackedLink(response.data.leadToken));
      setLinkModalOpen(true);
      message.success("Instagram tracking link created.");
      await loadLeads();
    } catch (error) {
      message.error(readError(error, "Could not create a tracking link."));
    } finally {
      setCreating(false);
    }
  };

  const updateStatus = async (lead: InstagramLead, status: "INTERESTED" | "COMPLETED") => {
    try {
      await adminApi.put(`${API_URL}/${lead.id}/status`, { status });
      message.success(`Lead marked ${status.toLowerCase()}.`);
      await loadLeads();
    } catch (error) {
      message.error(readError(error, "Could not update lead status."));
    }
  };

  const retryDm = async (lead: InstagramLead) => {
    try {
      await adminApi.post(`${API_URL}/${lead.id}/retry-dm`);
      message.success("Instagram DM sent.");
      await loadLeads();
    } catch (error) {
      message.error(readError(error, "Instagram DM retry failed."));
      await loadLeads();
    }
  };

  const retryFinalDm = async (lead: InstagramLead) => {
    try {
      await adminApi.post(`${API_URL}/${lead.id}/retry-final-dm`);
      message.success("Instagram final DM sent.");
      await loadLeads();
    } catch (error) {
      message.error(readError(error, "Instagram final DM retry failed."));
      await loadLeads();
    }
  };

  const copyLink = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
      message.success("Tracking link copied.");
    } catch {
      message.error("Could not copy the link. Copy it directly from the page.");
    }
  };

  const stats = useMemo(() => {
    const total = leads.length;
    const dmSent = leads.filter((l) => l.status === "DM_SENT" || l.status === "CLICKED" || l.status === "CONNECTED" || l.status === "REMINDER_SENT" || l.status === "COMPLETED").length;
    const dmFailed = leads.filter((l) => l.status === "DM_FAILED" || l.status === "FINAL_DM_FAILED").length;
    const totalClicks = leads.reduce((sum, l) => sum + l.clickCount, 0);
    const clickedLeads = leads.filter((l) => l.clickCount > 0).length;
    const connected = leads.filter((l) => Boolean(l.connectedAt)).length;
    const reminded = leads.filter((l) => Boolean(l.reminderSent)).length;
    const ctr = total > 0 ? Math.round((clickedLeads / total) * 100) : 0;
    return { total, dmSent, dmFailed, totalClicks, clickedLeads, connected, reminded, ctr };
  }, [leads]);

  const campaignOptions = useMemo(() => {
    const names = Array.from(new Set(leads.map((l) => l.campaignId).filter(Boolean) as string[]));
    return [{ value: "ALL", label: "All Campaigns" }, ...names.map((c) => ({ value: c, label: c }))];
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (statusFilter !== "ALL" && lead.status !== statusFilter) return false;
      if (campaignFilter !== "ALL" && lead.campaignId !== campaignFilter) return false;
      if (!q) return true;
      return (
        (lead.instagramUsername || "").toLowerCase().includes(q) ||
        (lead.commentText || "").toLowerCase().includes(q) ||
        (lead.pincode || "").toLowerCase().includes(q) ||
        (lead.campaignId || "").toLowerCase().includes(q)
      );
    });
  }, [leads, statusFilter, campaignFilter, search]);

  const avatar = (lead: InstagramLead, size = "h-10 w-10 text-sm") => (
    <span
      className={`${size} inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 font-bold uppercase text-white shadow-sm ring-2 ring-white`}
    >
      {lead.instagramUsername ? lead.instagramUsername.charAt(0) : <UserOutlined />}
    </span>
  );

  const actionBtn =
    "!inline-flex !h-8 !w-[113px] !items-center !justify-center !gap-1 !rounded-lg !border !px-2 !text-xs !font-semibold !shadow-none transition-all hover:!-translate-y-0.5 hover:!shadow-sm";

  const columns: ColumnsType<InstagramLead> = [
    {
      title: "Lead",
      key: "userComment",
      width: 270,
      render: (_, lead) => (
        <div className="flex items-center gap-3">
          {avatar(lead)}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold text-slate-800">
                {lead.instagramUsername ? `@${lead.instagramUsername}` : "Manual Link"}
              </span>
              {lead.pincode && (
                <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                  {lead.pincode}
                </span>
              )}
            </div>
            {lead.commentText ? (
              <Tooltip title={lead.commentText}>
                <div className="mt-1 inline-flex max-w-full items-center gap-1.5 rounded-lg rounded-tl-sm border border-teal-200 bg-teal-50 px-2 py-1">
                  <MessageOutlined className="shrink-0 text-[11px] text-teal-500" />
                  <span className="truncate text-xs font-semibold text-teal-900">
                    {lead.commentText}
                  </span>
                </div>
              </Tooltip>
            ) : (
              <div className="mt-1 text-xs italic text-slate-400">No comment</div>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "Campaign",
      dataIndex: "campaignId",
      key: "campaignId",
      width: 180,
      render: (value: string | null) => (
        <Tooltip title={value || undefined}>
          <span
            className={`block max-w-[160px] truncate rounded-md px-2 py-1 text-xs font-semibold ${
              value ? "bg-violet-50 text-violet-700" : "bg-slate-100 text-slate-500"
            }`}
          >
            {value || "Manual link"}
          </span>
        </Tooltip>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 170,
      render: (value: string, lead) => (
        <div className="flex flex-col items-start gap-1">
          <StatusPill status={value} />
          {lead.reminderSent && (
            <span className="text-[11px] font-semibold text-violet-600">24h Reminded</span>
          )}
          {lead.dmError && (
            <Tooltip title={lead.dmError}>
              <span className="flex max-w-[150px] items-center gap-1 text-[11px] text-rose-600">
                <ExclamationCircleOutlined className="shrink-0" />
                <span className="truncate">{lead.dmError}</span>
              </span>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: "Clicks & Link",
      key: "tracking",
      width: 210,
      sorter: (left, right) => left.clickCount - right.clickCount,
      render: (_, lead) => {
        const link = trackedLink(lead.leadToken);
        return (
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex h-9 min-w-[36px] shrink-0 items-center justify-center rounded-lg px-2 text-sm font-bold ${
                lead.clickCount > 0 ? "bg-sky-50 text-sky-700 ring-1 ring-sky-200" : "bg-slate-100 text-slate-500"
              }`}
            >
              {lead.clickCount}
            </span>
            <div className="flex min-w-0 flex-1 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 py-1 pl-2 pr-1">
              <Tooltip title={link}>
                <a
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  className="min-w-0 flex-1 truncate font-mono text-[11px] text-sky-700 hover:underline"
                >
                  /r/{lead.leadToken}
                </a>
              </Tooltip>
              <Tooltip title="Copy link">
                <Button
                  aria-label="Copy tracking link"
                  size="small"
                  type="text"
                  icon={<CopyOutlined />}
                  className="!h-6 !w-6 !min-w-0 shrink-0 !text-slate-400 hover:!bg-white hover:!text-sky-600"
                  onClick={() => void copyLink(link)}
                />
              </Tooltip>
            </div>
          </div>
        );
      },
    },
    {
      title: "Created",
      key: "created",
      width: 140,
      render: (_, lead) => (
        <div className="leading-tight">
          <div className="text-[13px] font-semibold text-slate-700">{formatDay(lead.createdAt)}</div>
          <div className="mt-0.5 text-xs text-slate-400">{formatTime(lead.createdAt)}</div>
        </div>
      ),
    },
    {
      title: "Activity",
      key: "activity",
      width: 150,
      render: (_, lead) =>
        lead.connectedAt ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-2.5 py-1 text-xs font-semibold text-cyan-700 ring-1 ring-cyan-200">
            <CheckCircleOutlined />
            Connected
          </span>
        ) : lead.lastClickedAt ? (
          <div className="leading-tight">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Last click
            </div>
            <div className="text-[13px] font-semibold text-slate-700">{formatDay(lead.lastClickedAt)}</div>
            <div className="text-xs text-slate-400">{formatTime(lead.lastClickedAt)}</div>
          </div>
        ) : (
          <span className="text-xs font-medium text-slate-400">No clicks yet</span>
        ),
    },
    {
      title: "Actions",
      key: "statusActions",
      width: 260,
      align: "center",
      render: (_, lead) => (
        <div className="mx-auto flex w-[232px] flex-wrap justify-center gap-1.5">
          <Button
            icon={<EyeOutlined />}
            className={`${actionBtn} !border-slate-200 !bg-slate-100 !text-slate-700 hover:!border-slate-300 hover:!bg-slate-200`}
            onClick={() => setSelectedLead(lead)}
          >
            View
          </Button>
          <Button
            icon={<HeartOutlined />}
            className={`${actionBtn} !border-rose-200 !bg-rose-50 !text-rose-700 hover:!border-rose-300 hover:!bg-rose-100`}
            onClick={() => void updateStatus(lead, "INTERESTED")}
          >
            Interested
          </Button>
          <Button
            icon={<CheckOutlined />}
            className={`${actionBtn} !border-emerald-200 !bg-emerald-50 !text-emerald-700 hover:!border-emerald-300 hover:!bg-emerald-100`}
            onClick={() => void updateStatus(lead, "COMPLETED")}
          >
            Completed
          </Button>
          {lead.commentId && lead.status === "DM_FAILED" && (
            <Button
              icon={<SendOutlined />}
              className={`${actionBtn} !border-indigo-200 !bg-indigo-50 !text-indigo-700 hover:!border-indigo-300 hover:!bg-indigo-100`}
              onClick={() => void retryDm(lead)}
            >
              Retry DM
            </Button>
          )}
          {lead.status === "FINAL_DM_FAILED" && lead.isFollowing && (
            <Button
              icon={<SendOutlined />}
              className={`${actionBtn} !border-fuchsia-200 !bg-fuchsia-50 !text-fuchsia-700 hover:!border-fuchsia-300 hover:!bg-fuchsia-100`}
              onClick={() => void retryFinalDm(lead)}
            >
              Retry Final
            </Button>
          )}
        </div>
      ),
    },
  ];

  const pct = (n: number) => (stats.total > 0 ? Math.round((n / stats.total) * 100) : 0);

  const statCards = [
    {
      label: "Total Leads",
      value: stats.total,
      icon: <TeamOutlined />,
      card: "from-indigo-50 via-white to-indigo-100/60 border-indigo-100",
      chip: "from-indigo-500 to-violet-500 shadow-indigo-200",
      bar: "from-indigo-400 to-violet-500",
      track: "bg-indigo-100",
      percent: 100,
    },
    {
      label: "DMs Delivered",
      value: stats.dmSent,
      icon: <SendOutlined />,
      card: "from-emerald-50 via-white to-emerald-100/60 border-emerald-100",
      chip: "from-emerald-500 to-teal-500 shadow-emerald-200",
      bar: "from-emerald-400 to-teal-500",
      track: "bg-emerald-100",
      percent: pct(stats.dmSent),
    },
    {
      label: "DM Failed",
      value: stats.dmFailed,
      icon: <ExclamationCircleOutlined />,
      card: "from-rose-50 via-white to-rose-100/60 border-rose-100",
      chip: "from-rose-500 to-pink-500 shadow-rose-200",
      bar: "from-rose-400 to-pink-500",
      track: "bg-rose-100",
      percent: pct(stats.dmFailed),
    },
    {
      label: "Link Clicks",
      badge: `${stats.ctr}% CTR`,
      value: stats.totalClicks,
      icon: <AimOutlined />,
      card: "from-sky-50 via-white to-sky-100/60 border-sky-100",
      chip: "from-sky-500 to-cyan-500 shadow-sky-200",
      bar: "from-sky-400 to-cyan-500",
      track: "bg-sky-100",
      percent: stats.ctr,
    },
    {
      label: "Connected / 24h Reminded",
      value: (
        <>
          {stats.connected}
          <span className="ml-1 text-lg font-semibold text-fuchsia-300">/ {stats.reminded}</span>
        </>
      ),
      icon: <ApiOutlined />,
      card: "from-fuchsia-50 via-white to-fuchsia-100/60 border-fuchsia-100",
      chip: "from-fuchsia-500 to-purple-500 shadow-fuchsia-200",
      bar: "from-fuchsia-400 to-purple-500",
      track: "bg-fuchsia-100",
      percent: pct(stats.connected),
    },
  ];

  return (
    <div className="flex w-full min-w-0 flex-col gap-4 overflow-x-hidden">
      <style>{pageStyles}</style>

        {/* Header */}
        <div className="anim-up relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl border border-teal-100 bg-gradient-to-r from-teal-50 via-cyan-50 to-teal-100 px-6 py-5 shadow-[0_10px_30px_-15px_rgba(13,148,136,0.45)]">
          <div className="pointer-events-none absolute -right-8 -top-14 h-36 w-36 rounded-full bg-white/50" />
          <div className="pointer-events-none absolute -bottom-16 right-1/3 h-28 w-28 rounded-full bg-teal-200/40" />
          <div className="relative flex items-center gap-3">
            <span
              className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-rose-400 text-2xl text-white shadow-lg shadow-fuchsia-200"
              style={{ animation: "floatIcon 4s ease-in-out infinite" }}
            >
              <InstagramOutlined />
            </span>
            <div>
              <Typography.Title level={2} className="!mb-0 !text-[26px] !font-extrabold !leading-tight !text-teal-900">
                Instagram Leads & Funnel Insights
              </Typography.Title>
              <div className="mt-1 text-sm text-teal-800/70">
                Track every Reel comment, DM delivery, link click, and 24-hour follow-up in real time.
              </div>
            </div>
          </div>
          <Button
            icon={<LinkOutlined />}
            loading={creating}
            onClick={() => void createLeadLink()}
            className="relative !h-10 !rounded-xl !border-0 !bg-gradient-to-r !from-teal-600 !to-cyan-600 !px-5 !font-semibold !text-white shadow-lg shadow-teal-300/60 transition-all hover:-translate-y-0.5 hover:!from-teal-500 hover:!to-cyan-500"
          >
            Create tracking link
          </Button>
        </div>

        {/* Funnel Insights - 3D cards */}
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
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-slate-900">{card.value}</span>
                    {card.badge && (
                      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-sky-600 shadow-sm ring-1 ring-sky-100">
                        {card.badge}
                      </span>
                    )}
                  </div>
                </div>
                <span
                  className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${card.chip} text-lg text-white shadow-lg transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110`}
                >
                  {card.icon}
                </span>
              </div>
              <div className={`relative mt-3 h-1.5 w-full overflow-hidden rounded-full ${card.track}`}>
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${card.bar} transition-all duration-700`}
                  style={{ width: `${Math.min(card.percent, 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Filters + Table */}
        <div
          className="anim-up min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          style={{ animationDelay: "0.5s" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={campaignFilter}
                onChange={setCampaignFilter}
                options={campaignOptions}
                className="min-w-[180px]"
              />
              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                className="min-w-[205px]"
                options={[
                  { value: "ALL", label: "All Statuses" },
                  { value: "GATE_SENT", label: "Follow Gate Sent" },
                  { value: "FOLLOW_REQUIRED", label: "Not Following Yet" },
                  { value: "FOLLOW_VERIFIED", label: "Follow Verified" },
                  { value: "DM_SENT", label: "DM Sent" },
                  { value: "DM_FAILED", label: "Gate / DM Failed" },
                  { value: "FINAL_DM_FAILED", label: "Final DM Failed" },
                  { value: "CLICKED", label: "Link Clicked" },
                  { value: "REMINDER_SENT", label: "24h Reminder Sent" },
                  { value: "CONNECTED", label: "Account Connected" },
                  { value: "INTERESTED", label: "Interested" },
                  { value: "COMPLETED", label: "Completed" },
                  { value: "OPTED_OUT", label: "Opted Out" },
                ]}
              />
            </div>
            <Input.Search
              allowClear
              placeholder="Search @username, comment, pincode, or campaign..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:max-w-sm"
            />
          </div>

          <div className="min-w-0 px-3 pb-3 pt-1">
            <Table<InstagramLead>
              className="leads-table"
              rowKey="id"
              columns={columns}
              dataSource={filteredLeads}
              loading={loading}
              size="middle"
              pagination={{
                defaultPageSize: 10,
                pageSizeOptions: ["10", "20"],
                showSizeChanger: true,
              }}
              tableLayout="fixed"
              scroll={{ x: 1380 }}
              onRow={(lead) => ({
                onDoubleClick: () => setSelectedLead(lead),
              })}
            />
          </div>
        </div>

      {/* Popup: new tracking link */}
      <Modal
        open={linkModalOpen}
        onCancel={() => setLinkModalOpen(false)}
        footer={null}
        centered
        width={480}
        className="lead-modal"
      >
        <div className="modal-inner">
          <div className="relative overflow-hidden bg-gradient-to-br from-emerald-100 via-emerald-50 to-teal-100 px-6 pb-5 pt-7 text-center">
            <div className="pointer-events-none absolute -left-8 -top-8 h-24 w-24 rounded-full bg-white/60" />
            <span
              className="relative mx-auto mb-3 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-2xl text-white shadow-lg shadow-emerald-300/60"
              style={{ animation: "floatIcon 4s ease-in-out infinite" }}
            >
              <LinkOutlined />
            </span>
            <div className="relative text-base font-bold uppercase tracking-wider text-emerald-900">
              New Tracking Link Created
            </div>
          </div>
          <div className="space-y-4 p-6">
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
              <ThunderboltOutlined className="shrink-0 text-emerald-600" />
              <span className="min-w-0 flex-1 break-all font-mono text-sm text-slate-800">
                {newLeadLink}
              </span>
            </div>
            <Button
              block
              icon={<CopyOutlined />}
              onClick={() => void copyLink(newLeadLink)}
              className="!h-10 !rounded-xl !border-0 !bg-gradient-to-r !from-emerald-500 !to-teal-600 !font-semibold !text-white shadow-md shadow-emerald-200 hover:!opacity-90"
            >
              Copy link
            </Button>
          </div>
        </div>
      </Modal>

      {/* Popup: lead details */}
      <Modal
        open={Boolean(selectedLead)}
        onCancel={() => setSelectedLead(null)}
        footer={null}
        centered
        width={620}
        className="lead-modal"
        destroyOnClose
      >
        {selectedLead && (
          <div className="modal-inner">
            <div className="relative overflow-hidden bg-gradient-to-br from-violet-100 via-violet-50 to-fuchsia-100 px-6 py-5">
              <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-white/50" />
              <div className="relative flex items-center gap-3">
                {avatar(selectedLead, "h-12 w-12 text-lg")}
                <div className="min-w-0">
                  <div className="truncate text-lg font-bold text-violet-950">
                    {selectedLead.instagramUsername
                      ? `@${selectedLead.instagramUsername}`
                      : "Manual Link"}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
<StatusPill status={selectedLead.status} />
                    {selectedLead.reminderSent && (
                      <Tag color="purple" className="!mr-0 !rounded-full">
                        24h Reminded
                      </Tag>
                    )}
                    {selectedLead.connectedAt && (
                      <Tag icon={<CheckCircleOutlined />} color="cyan" className="!mr-0 !rounded-full">
                        Connected
                      </Tag>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="max-h-[60vh] space-y-4 overflow-y-auto p-6">
              {/* Comment */}
              <div>
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Comment
                </div>
                {selectedLead.commentText ? (
                  <div className="whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm border border-teal-200 bg-gradient-to-br from-teal-50 to-cyan-50 px-4 py-3 text-sm font-semibold leading-relaxed text-teal-900">
                    {selectedLead.commentText}
                  </div>
                ) : (
                  <div className="text-sm italic text-slate-400">No comment</div>
                )}
              </div>

              {/* DM error */}
              {selectedLead.dmError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-relaxed text-rose-700">
                  <ExclamationCircleOutlined className="mt-1 shrink-0" />
                  <span className="whitespace-pre-wrap break-words">{selectedLead.dmError}</span>
                </div>
              )}

              {/* Info grid */}
              <div className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-xl border border-slate-100 p-4 sm:grid-cols-2">
                {[
                  ["Campaign", selectedLead.campaignId || "Manual link"],
                  ["Pincode", selectedLead.pincode || "—"],
                  ["Reel", selectedLead.reelId || "—"],
                  ["Clicks", String(selectedLead.clickCount)],
                  [
                    "Follow",
                    selectedLead.isFollowing === true
                      ? "Following"
                      : selectedLead.isFollowing === false
                        ? "Not following"
                        : "Not checked",
                  ],
                  ["Check tries", String(selectedLead.followCheckAttempts ?? 0)],
                  ["Follow check", formatDate(selectedLead.followCheckedAt || null)],
                  ["Final DM", formatDate(selectedLead.finalDmSentAt || null)],
                  ["Created", formatDate(selectedLead.createdAt)],
                  ["Commented", formatDate(selectedLead.commentedAt)],
                  ["Last click", formatDate(selectedLead.lastClickedAt)],
                  ["Connected", formatDate(selectedLead.connectedAt)],
                ].map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[96px_1fr] items-start gap-2 text-sm">
                    <span className="font-semibold text-slate-400">{label}</span>
                    <span className="break-words text-slate-800">{value}</span>
                  </div>
                ))}
              </div>

              {/* Link */}
              <div className="flex items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
                <LinkOutlined className="shrink-0 text-indigo-500" />
                <a
                  href={trackedLink(selectedLead.leadToken)}
                  target="_blank"
                  rel="noreferrer"
                  className="min-w-0 flex-1 truncate font-mono text-xs text-indigo-600 hover:underline"
                >
                  {trackedLink(selectedLead.leadToken)}
                </a>
                <Button
                  size="small"
                  icon={<CopyOutlined />}
                  className="!rounded-lg"
                  onClick={() => void copyLink(trackedLink(selectedLead.leadToken))}
                >
                  Copy link
                </Button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
              {selectedLead.commentId && selectedLead.status === "DM_FAILED" && (
                <Button
                  icon={<SendOutlined className="text-indigo-500" />}
                  onClick={() => void retryDm(selectedLead)}
                  className="!rounded-xl !border-slate-200 !font-semibold !text-slate-700"
                >
                  Retry DM
                </Button>
              )}
              {selectedLead.status === "FINAL_DM_FAILED" && selectedLead.isFollowing && (
                <Button
                  icon={<SendOutlined className="text-fuchsia-500" />}
                  onClick={() => void retryFinalDm(selectedLead)}
                  className="!rounded-xl !border-fuchsia-200 !bg-fuchsia-50 !font-semibold !text-fuchsia-700"
                >
                  Retry Final DM
                </Button>
              )}
              <Button
                icon={<HeartOutlined className="text-rose-500" />}
                onClick={() => void updateStatus(selectedLead, "INTERESTED")}
                className="!rounded-xl !border-slate-200 !font-semibold !text-slate-700"
              >
                Interested
              </Button>
              <Button
                icon={<CheckOutlined />}
                onClick={() => void updateStatus(selectedLead, "COMPLETED")}
                className="!rounded-xl !border-0 !bg-teal-600 !font-semibold !text-white hover:!bg-teal-500 hover:!text-white"
              >
                Completed
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}