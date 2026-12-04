import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Card, Space, Statistic, Table, Tag, Typography, message } from "antd";
import type { ColumnsType } from "antd/es/table";
import { CopyOutlined, LinkOutlined, ReloadOutlined } from "@ant-design/icons";
import BASE_URL from "../Config";
import { getAdminAccessToken } from "../utils/cookieUtils";

interface InstagramLead {
  id: number;
  leadToken: string;
  clickCount: number;
  instagramUserId: string | null;
  instagramUsername: string | null;
  commentText: string | null;
  pincode: string | null;
  campaignId: string | null;
  reelId: string | null;
  status: string;
  optedIn: boolean;
  createdAt: string;
  commentedAt: string | null;
  lastClickedAt: string | null;
  connectedAt: string | null;
}

const API_URL = `${BASE_URL}/vibecode-service/instagram/leads`;

function trackedLink(token: string): string {
  return `https://askoxy.ai/r/${encodeURIComponent(token)}`;
}

async function readError(response: Response): Promise<string> {
  const body = await response.json().catch(() => ({}));
  return body.message || `Request failed (${response.status}).`;
}

export default function InstagramLeads() {
  const [leads, setLeads] = useState<InstagramLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newLeadLink, setNewLeadLink] = useState("");

  const authorizedFetch = useCallback(
    async (url: string, init?: RequestInit) => {
      const token = getAdminAccessToken();
      if (!token) throw new Error("Please sign in as an admin to view Instagram leads.");

      const headers = new Headers(init?.headers);
      headers.set("Authorization", `Bearer ${token}`);
      if (init?.body) headers.set("Content-Type", "application/json");

      return fetch(url, {
        ...init,
        headers,
      });
    },
    [],
  );

  const loadLeads = useCallback(async () => {
    setLoading(true);
    try {
      const response = await authorizedFetch(API_URL);
      if (!response.ok) throw new Error(await readError(response));
      setLeads((await response.json()) as InstagramLead[]);
    } catch (error) {
      message.error(error instanceof Error ? error.message : "Could not load Instagram leads.");
    } finally {
      setLoading(false);
    }
  }, [authorizedFetch]);

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  const createLeadLink = async () => {
    setCreating(true);
    try {
      const response = await authorizedFetch(API_URL, { method: "POST" });
      if (!response.ok) throw new Error(await readError(response));
      const lead = (await response.json()) as InstagramLead;
      setNewLeadLink(trackedLink(lead.leadToken));
      message.success("Instagram tracking link created.");
      await loadLeads();
    } catch (error) {
      message.error(error instanceof Error ? error.message : "Could not create a tracking link.");
    } finally {
      setCreating(false);
    }
  };

  const updateStatus = async (lead: InstagramLead, status: "INTERESTED" | "COMPLETED") => {
    try {
      const response = await authorizedFetch(`${API_URL}/${lead.id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error(await readError(response));
      message.success(`Lead marked ${status.toLowerCase()}.`);
      await loadLeads();
    } catch (error) {
      message.error(error instanceof Error ? error.message : "Could not update lead status.");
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

  const totalClicks = useMemo(
    () => leads.reduce((total, lead) => total + lead.clickCount, 0),
    [leads],
  );
  const connectedCount = useMemo(
    () => leads.filter((lead) => lead.connectedAt).length,
    [leads],
  );

  const columns: ColumnsType<InstagramLead> = [
    {
      title: "Tracking link",
      dataIndex: "leadToken",
      key: "leadToken",
      render: (token: string) => {
        const link = trackedLink(token);
        return (
          <Space>
            <a href={link} target="_blank" rel="noreferrer">{link}</a>
            <Button
              aria-label="Copy tracking link"
              icon={<CopyOutlined />}
              size="small"
              onClick={() => void copyLink(link)}
            />
          </Space>
        );
      },
    },
    {
      title: "Clicks",
      dataIndex: "clickCount",
      key: "clickCount",
      sorter: (left, right) => left.clickCount - right.clickCount,
    },
    {
      title: "Instagram account ID",
      dataIndex: "instagramUserId",
      key: "instagramUserId",
      render: (userId: string | null) =>
        userId ? <Typography.Text copyable>{userId}</Typography.Text> : <Tag>Not connected</Tag>,
    },
    { title: "Username", dataIndex: "instagramUsername", key: "instagramUsername", render: (value: string | null) => value || "—" },
    { title: "Comment", dataIndex: "commentText", key: "commentText", render: (value: string | null) => value || "—" },
    { title: "Pincode", dataIndex: "pincode", key: "pincode", render: (value: string | null) => value || "—" },
    { title: "Campaign", dataIndex: "campaignId", key: "campaignId", render: (value: string | null) => value || "Manual link" },
    { title: "Status", dataIndex: "status", key: "status", render: (value: string) => <Tag>{value}</Tag> },
    { title: "Opted in", dataIndex: "optedIn", key: "optedIn", render: (value: boolean) => <Tag color={value ? "green" : "default"}>{value ? "Yes" : "No"}</Tag> },
    {
      title: "Created",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (value: string) => new Date(value).toLocaleString(),
    },
    {
      title: "Last click",
      dataIndex: "lastClickedAt",
      key: "lastClickedAt",
      render: (value: string | null) => value ? new Date(value).toLocaleString() : "—",
    },
    {
      title: "Connected",
      dataIndex: "connectedAt",
      key: "connectedAt",
      render: (value: string | null) =>
        value ? new Date(value).toLocaleString() : <Tag>Not connected</Tag>,
    },
    {
      title: "Update status",
      key: "statusActions",
      render: (_, lead) => (
        <Space>
          <Button size="small" onClick={() => void updateStatus(lead, "INTERESTED")}>Interested</Button>
          <Button size="small" onClick={() => void updateStatus(lead, "COMPLETED")}>Completed</Button>
        </Space>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Typography.Title level={2} className="!mb-1">Instagram Leads</Typography.Title>
            <Typography.Text type="secondary">
              Create tracked links and review clicks and completed Instagram connections.
            </Typography.Text>
          </div>
          <Space wrap>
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
          <Card title="New tracking link">
            <Space wrap>
              <Typography.Text copyable>{newLeadLink}</Typography.Text>
              <Button icon={<CopyOutlined />} onClick={() => void copyLink(newLeadLink)}>
                Copy link
              </Button>
            </Space>
          </Card>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <Card><Statistic title="Tracked leads" value={leads.length} /></Card>
          <Card><Statistic title="Total link clicks" value={totalClicks} /></Card>
          <Card><Statistic title="Instagram connections" value={connectedCount} /></Card>
        </div>

        <Card>
          <Table<InstagramLead>
            rowKey="id"
            columns={columns}
            dataSource={leads}
            loading={loading}
            pagination={{ pageSize: 10, showSizeChanger: true }}
            scroll={{ x: 1500 }}
          />
        </Card>
      </div>
    </div>
  );
}
