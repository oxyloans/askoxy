import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Card,
  Form,
  Input,
  message,
  Modal,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { PlusOutlined, ReloadOutlined } from "@ant-design/icons";
import BASE_URL from "../Config";
import { getAdminAccessToken } from "../utils/cookieUtils";

interface InstagramCampaign {
  id: number;
  campaignId: string;
  reelId: string;
  reelUrl: string;
  triggerType: "PINCODE" | "KEYWORD";
  triggerKeyword: string;
  dmMessage: string;
  reminderMessage: string;
  landingPage: string;
  active: boolean;
}

type CampaignForm = Omit<InstagramCampaign, "id">;

const API_URL = `${BASE_URL}/vibecode-service/instagram/campaigns`;
const initialForm: CampaignForm = {
  campaignId: "",
  reelId: "",
  reelUrl: "",
  triggerType: "PINCODE",
  triggerKeyword: "",
  dmMessage: "Hi {username}, thanks for your comment! Continue here: {link}. Reply YES if you want one follow-up, or STOP to opt out.",
  reminderMessage: "",
  landingPage: "",
  active: true,
};

async function errorMessage(response: Response): Promise<string> {
  const body = await response.json().catch(() => ({}));
  return body.message || `Request failed (${response.status}).`;
}

export default function InstagramCampaigns() {
  const [form] = Form.useForm<CampaignForm>();
  const [campaigns, setCampaigns] = useState<InstagramCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<InstagramCampaign | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const triggerType = Form.useWatch("triggerType", form);

  const request = useCallback(async (url: string, init?: RequestInit) => {
    const token = getAdminAccessToken();
    if (!token) throw new Error("Please sign in as an admin to manage campaigns.");
    const headers = new Headers(init?.headers);
    headers.set("Authorization", `Bearer ${token}`);
    if (init?.body) headers.set("Content-Type", "application/json");
    return fetch(url, { ...init, headers });
  }, []);

  const loadCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const response = await request(API_URL);
      if (!response.ok) throw new Error(await errorMessage(response));
      setCampaigns((await response.json()) as InstagramCampaign[]);
    } catch (error) {
      message.error(error instanceof Error ? error.message : "Could not load campaigns.");
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  const openNewCampaign = () => {
    setEditing(null);
    form.setFieldsValue(initialForm);
    setModalOpen(true);
  };

  const openEditCampaign = (campaign: InstagramCampaign) => {
    setEditing(campaign);
    form.setFieldsValue(campaign);
    setModalOpen(true);
  };

  const saveCampaign = async (values: CampaignForm) => {
    setSaving(true);
    try {
      const response = await request(
        editing ? `${API_URL}/${editing.id}` : API_URL,
        {
          method: editing ? "PUT" : "POST",
          body: JSON.stringify(values),
        },
      );
      if (!response.ok) throw new Error(await errorMessage(response));
      message.success(editing ? "Campaign updated." : "Campaign created.");
      setModalOpen(false);
      await loadCampaigns();
    } catch (error) {
      message.error(error instanceof Error ? error.message : "Could not save campaign.");
    } finally {
      setSaving(false);
    }
  };

  const columns: ColumnsType<InstagramCampaign> = [
    { title: "Campaign", dataIndex: "campaignId", key: "campaignId" },
    { title: "Reel / media ID", dataIndex: "reelId", key: "reelId" },
    { title: "Trigger", dataIndex: "triggerType", key: "triggerType" },
    {
      title: "Keyword",
      dataIndex: "triggerKeyword",
      key: "triggerKeyword",
      render: (value: string) => value || "Six-digit pincode",
    },
    {
      title: "Status",
      dataIndex: "active",
      key: "active",
      render: (active: boolean) => <Tag color={active ? "green" : "default"}>{active ? "Active" : "Paused"}</Tag>,
    },
    {
      title: "Action",
      key: "action",
      render: (_, campaign) => <Button onClick={() => openEditCampaign(campaign)}>Edit</Button>,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Typography.Title level={2} className="!mb-1">Instagram Campaigns</Typography.Title>
            <Typography.Text type="secondary">
              Match comment triggers to a reel and configure the permitted private reply.
            </Typography.Text>
          </div>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => void loadCampaigns()}>Refresh</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openNewCampaign}>New campaign</Button>
          </Space>
        </div>
        <Card>
          <Table<InstagramCampaign>
            rowKey="id"
            columns={columns}
            dataSource={campaigns}
            loading={loading}
            pagination={{ pageSize: 10 }}
            scroll={{ x: 800 }}
          />
        </Card>
      </div>

      <Modal
        title={editing ? "Edit Instagram campaign" : "Create Instagram campaign"}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={saving}
        width={720}
        destroyOnClose
      >
        <Form<CampaignForm>
          form={form}
          layout="vertical"
          initialValues={initialForm}
          onFinish={(values) => void saveCampaign(values)}
        >
          <Form.Item name="campaignId" label="Campaign ID" rules={[{ required: true }]}>
            <Input placeholder="PINCODE_CAMPAIGN" />
          </Form.Item>
          <Form.Item name="reelId" label="Instagram media / reel ID" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="reelUrl" label="Reel URL">
            <Input />
          </Form.Item>
          <Form.Item name="triggerType" label="Trigger type" rules={[{ required: true }]}>
            <Select options={[
              { value: "PINCODE", label: "Six-digit pincode" },
              { value: "KEYWORD", label: "Exact keyword" },
            ]} />
          </Form.Item>
          {triggerType === "KEYWORD" && (
            <Form.Item name="triggerKeyword" label="Trigger keyword" rules={[{ required: true }]}>
              <Input placeholder="PRIVATE JET" />
            </Form.Item>
          )}
          <Form.Item
            name="dmMessage"
            label="Comment private reply"
            rules={[{ required: true, max: 2000 }]}
            extra="Supported placeholders: {username}, {pincode}, {link}. Meta limits private replies to eligible comments."
          >
            <Input.TextArea rows={4} maxLength={2000} showCount />
          </Form.Item>
          <Form.Item
            name="reminderMessage"
            label="Opt-in reminder"
            extra="Sent only to users who replied YES, and only while their messaging window is open."
          >
            <Input.TextArea rows={3} maxLength={2000} showCount />
          </Form.Item>
          <Form.Item name="landingPage" label="Landing page">
            <Input placeholder="/register" />
          </Form.Item>
          <Form.Item name="active" label="Campaign active" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
