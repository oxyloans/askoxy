import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Button,
  Card,
  Input,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Tooltip,
  Typography,
  message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  CheckCircleOutlined,
  CopyOutlined,
  ExclamationCircleOutlined,
  LinkOutlined,
  ReloadOutlined,
  SendOutlined,
  UserOutlined,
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

function statusTagColor(status: string): string {
  switch (status) {
    case "DM_SENT":
      return "green";
    case "DM_FAILED":
      return "red";
    case "CLICKED":
      return "blue";
    case "CONNECTED":
      return "cyan";
    case "REMINDER_SENT":
      return "purple";
    case "INTERESTED":
      return "magenta";
    case "COMPLETED":
      return "gold";
    case "OPTED_OUT":
      return "default";
    default:
      return "default";
  }
}

export default function InstagramLeads() {
  const [leads, setLeads] = useState<InstagramLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newLeadLink, setNewLeadLink] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(false);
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

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => {
      void loadLeads(true);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, loadLeads]);

  const createLeadLink = async () => {
    setCreating(true);
    try {
      const response = await adminApi.post<InstagramLead>(API_URL);
      setNewLeadLink(trackedLink(response.data.leadToken));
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
    const dmSent = leads.filter((l) => l.status === "DM_SENT" || l.status === "CLICKED" || l.status === "CONNECTED" || l.status === "REMINDER_SENT").length;
    const dmFailed = leads.filter((l) => l.status === "DM_FAILED").length;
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

  const columns: ColumnsType<InstagramLead> = [
    {
      title: "Instagram User & Comment",
      key: "userComment",
      width: 260,
      render: (_, lead) => (
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Tag icon={<UserOutlined />} color="geekblue" className="!mr-0">
              {lead.instagramUsername ? `@${lead.instagramUsername}` : "Manual Link"}
            </Tag>
            {lead.pincode && <Tag color="green">{lead.pincode}</Tag>}
          </div>
          <div className="text-sm font-medium text-slate-800">
            {lead.commentText ? `“${lead.commentText}”` : <span className="text-slate-400">No comment</span>}
          </div>
        </div>
      ),
    },
    {
      title: "Campaign",
      dataIndex: "campaignId",
      key: "campaignId",
      width: 170,
      render: (value: string | null) =>
        value ? <Tag color="purple">{value}</Tag> : <Tag>Manual link</Tag>,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 210,
      render: (value: string, lead) => (
        <div>
          <Tag color={statusTagColor(value)}>{value}</Tag>
          {lead.reminderSent && (
            <Tag color="purple" className="!mt-1">
              24h Reminded
            </Tag>
          )}
          {lead.dmError && (
            <Tooltip title={lead.dmError}>
              <div className="mt-1 line-clamp-2 max-w-xs break-words text-xs text-rose-600">
                {lead.dmError}
              </div>
            </Tooltip>
          )}
        </div>
      ),
    },
    {
      title: "Clicks & Link",
      key: "tracking",
      width: 240,
      sorter: (left, right) => left.clickCount - right.clickCount,
      render: (_, lead) => {
        const link = trackedLink(lead.leadToken);
        return (
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Tag color={lead.clickCount > 0 ? "blue" : "default"}>
                {lead.clickCount} {lead.clickCount === 1 ? "click" : "clicks"}
              </Tag>
              <Button
                aria-label="Copy tracking link"
                icon={<CopyOutlined />}
                size="small"
                onClick={() => void copyLink(link)}
              >
                Copy link
              </Button>
            </div>
            <a
              href={link}
              target="_blank"
              rel="noreferrer"
              className="block truncate text-xs text-indigo-600 hover:underline"
            >
              /r/{lead.leadToken}
            </a>
          </div>
        );
      },
    },
    {
      title: "Activity",
      key: "activity",
      width: 210,
      render: (_, lead) => (
        <div className="space-y-1 text-xs text-slate-600">
          <div>
            <span className="font-semibold text-slate-500">Created: </span>
            {new Date(lead.createdAt).toLocaleString()}
          </div>
          <div>
            <span className="font-semibold text-slate-500">Last click: </span>
            {lead.lastClickedAt ? new Date(lead.lastClickedAt).toLocaleString() : "—"}
          </div>
          <div>
            {lead.connectedAt ? (
              <Tag icon={<CheckCircleOutlined />} color="cyan">
                Connected
              </Tag>
            ) : (
              <Tag>Not connected</Tag>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "Actions",
      key: "statusActions",
      width: 230,
      render: (_, lead) => (
        <Space wrap size="small">
          <Button size="small" onClick={() => void updateStatus(lead, "INTERESTED")}>
            Interested
          </Button>
          <Button size="small" onClick={() => void updateStatus(lead, "COMPLETED")}>
            Completed
          </Button>
          {lead.commentId && lead.status === "DM_FAILED" && (
            <Button
              size="small"
              type="primary"
              ghost
              icon={<SendOutlined />}
              onClick={() => void retryDm(lead)}
            >
              Retry DM
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-rose-50/30 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-purple-600 to-rose-500 text-lg text-white shadow-md shadow-indigo-100">
              <UserOutlined />
            </span>
            <div>
              <Typography.Title level={3} className="!mb-0">
                Instagram Leads & Funnel Insights
              </Typography.Title>
              <Typography.Text type="secondary">
                Track every Reel comment, DM delivery, link click, and 24-hour follow-up in real time.
              </Typography.Text>
            </div>
          </div>
          <Space wrap>
            <Space className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
              <Switch size="small" checked={autoRefresh} onChange={setAutoRefresh} />
              <span className="text-xs font-medium text-slate-700">Live (10s)</span>
            </Space>
            <Button icon={<ReloadOutlined />} onClick={() => void loadLeads()}>
              Refresh
            </Button>
            <Button
              type="primary"
              icon={<LinkOutlined />}
              loading={creating}
              onClick={() => void createLeadLink()}
            >
              Create tracking link
            </Button>
          </Space>
        </div>

        {newLeadLink && (
          <Card className="rounded-2xl border-indigo-200 bg-indigo-50/50">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  New Tracking Link Created
                </div>
                <Typography.Text copyable className="text-sm font-medium">
                  {newLeadLink}
                </Typography.Text>
              </div>
              <Button icon={<CopyOutlined />} onClick={() => void copyLink(newLeadLink)}>
                Copy link
              </Button>
            </div>
          </Card>
        )}

        {/* Funnel Insights */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 p-4 text-white shadow-sm">
            <div className="text-xs font-medium uppercase tracking-wider text-indigo-100">
              Total Leads
            </div>
            <div className="mt-1 text-3xl font-bold">{stats.total}</div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-4 text-white shadow-sm">
            <div className="text-xs font-medium uppercase tracking-wider text-emerald-100">
              DMs Delivered
            </div>
            <div className="mt-1 text-3xl font-bold">{stats.dmSent}</div>
          </div>

          <div
            className={`rounded-2xl p-4 shadow-sm ${
              stats.dmFailed > 0
                ? "bg-gradient-to-br from-rose-500 to-red-600 text-white"
                : "border border-slate-200 bg-white text-slate-900"
            }`}
          >
            <div
              className={`flex items-center gap-1 text-xs font-semibold uppercase tracking-wider ${
                stats.dmFailed > 0 ? "text-rose-100" : "text-slate-500"
              }`}
            >
              <ExclamationCircleOutlined /> DM Failed
            </div>
            <div className="mt-1 text-3xl font-bold">{stats.dmFailed}</div>
          </div>

          <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wider text-sky-600">
              Link Clicks ({stats.ctr}% CTR)
            </div>
            <div className="mt-1 text-3xl font-bold text-slate-900">{stats.totalClicks}</div>
          </div>

          <div className="rounded-2xl border border-fuchsia-200 bg-white p-4 shadow-sm">
            <div className="text-xs font-semibold uppercase tracking-wider text-fuchsia-600">
              Connected / 24h Reminded
            </div>
            <div className="mt-1 text-3xl font-bold text-slate-900">
              {stats.connected} <span className="text-lg font-normal text-slate-400">/ {stats.reminded}</span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <Card className="rounded-2xl border-slate-200 shadow-sm" bodyStyle={{ padding: "14px 20px" }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Space wrap>
              <Select
                value={campaignFilter}
                onChange={setCampaignFilter}
                options={campaignOptions}
                className="min-w-[190px]"
              />
              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                className="min-w-[170px]"
                options={[
                  { value: "ALL", label: "All Statuses" },
                  { value: "DM_SENT", label: "DM_SENT" },
                  { value: "DM_FAILED", label: "DM_FAILED" },
                  { value: "CLICKED", label: "CLICKED" },
                  { value: "REMINDER_SENT", label: "REMINDER_SENT" },
                  { value: "CONNECTED", label: "CONNECTED" },
                  { value: "INTERESTED", label: "INTERESTED" },
                  { value: "COMPLETED", label: "COMPLETED" },
                  { value: "OPTED_OUT", label: "OPTED_OUT" },
                ]}
              />
            </Space>
            <Input.Search
              allowClear
              placeholder="Search @username, comment, pincode, or campaign..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-sm"
            />
          </div>
        </Card>

        {/* Leads Table */}
        <Card className="rounded-2xl border-slate-200 shadow-sm">
          <Table<InstagramLead>
            rowKey="id"
            columns={columns}
            dataSource={filteredLeads}
            loading={loading}
            pagination={{ pageSize: 10, showSizeChanger: true }}
            scroll={{ x: 1200 }}
          />
        </Card>
      </div>
    </div>
  );
}
