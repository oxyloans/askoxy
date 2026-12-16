import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { customerApi } from "../utils/axiosInstance";
import Footer from "../components/Footer";
import { ColumnsType } from "antd/es/table";
import {
  FaArrowLeft,
  FaFilter,
  FaFile,
  FaComments,
  FaBan,
  FaPen,
  FaDownload,
  FaEye,
  
} from "react-icons/fa";
import {
  Modal,
  Spin,
  Select,
  Tag,
  Button,
  Card,
  Empty,
  Row,
  Col,
  message,
  Table,
} from "antd";
import BASE_URL from "../Config";

const { Option } = Select;

const RADHAKRISHNA_TOPICS = [
  { value: "JOBS", label: "Jobs" },
  { value: "LOANS", label: "Loans" },
  { value: "GOLD", label: "Gold" },
  { value: "REAL_ESTATE", label: "Real Estate" },
  { value: "OTHER", label: "Other" },
] as const;

const radhaTopicLabel = (value?: string | null) =>
  RADHAKRISHNA_TOPICS.find((topic) => topic.value === value)?.label || value || "Not recorded";

type TicketStatus = "PENDING" | "COMPLETED" | "CANCELLED";

interface Ticket {
  id: string;
  createdAt: string;
  randomTicketId: string;
  name: string;
  query: string;
  askOxyOfers?: string | null;
  subCategory?: string | null;
  source?: string | null;
  date: string;
  comments: string;
  status: TicketStatus;
  resolvedOn: string;
  userQueryDocumentStatus: {
    fileName: string | null;
    filePath: string | null;
  };
  userPendingQueries: Comment[];
}

interface Comment {
  resolvedBy: string;
  resolvedOn: string | null;
  pendingComments: string;
  adminFileName: string;
  adminFilePath: string;
}

interface ProfileData {
  firstName: string;
  lastName: string;
  email: string;
  whatsappNumber: string;
}

type TicketRow = {
  key: string;
  sno: number;
  ticketId: Ticket;
  query: Ticket;
  actions: Ticket;
  comments: string;
};

interface PreviewFile {
  fileName: string;
  filePath: string;
}

const TicketHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const searchParams = new URLSearchParams(location.search);
  const paramOffer =
    searchParams.get("offer") ||
    searchParams.get("askOxyOffer") ||
    searchParams.get("askOxyOffersFilter");
  const locationState = location.state as
    | { askOxyOffer?: string; askOxyOffersFilter?: string; subCategory?: string }
    | undefined;
  const initialOffer =
    paramOffer ||
    locationState?.askOxyOffersFilter ||
    locationState?.askOxyOffer ||
    "FREESAMPLE";

  const storedUserId = localStorage.getItem("userId") || "";
  const storedProfileData = localStorage.getItem("profileData") || "";

  const [profileData, setProfileData] = useState<ProfileData>({
    firstName: "",
    lastName: "",
    email: "",
    whatsappNumber: "",
  });

  const [selectedStatus, setSelectedStatus] = useState<TicketStatus>("PENDING");
  const [askOxyOffersFilter, setAskOxyOffersFilter] =
    useState<string>(initialOffer);

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [isCommentsModalOpen, setIsCommentsModalOpen] = useState(false);
  const [reasonModal, setReasonModal] = useState(false);
  const [reason, setReason] = useState("");
  const [cancelLoader, setCancelLoader] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  const [filePreviewModal, setFilePreviewModal] = useState(false);
  const [previewFile, setPreviewFile] = useState<PreviewFile | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  useEffect(() => {
    if (storedProfileData) {
      try {
        setProfileData(JSON.parse(storedProfileData));
      } catch (error) {
        console.error("Error parsing profile data");
      }
    }
  }, [storedProfileData]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const offer =
      params.get("offer") ||
      params.get("askOxyOffer") ||
      params.get("askOxyOffersFilter") ||
      (
        location.state as
          | { askOxyOffer?: string; askOxyOffersFilter?: string; subCategory?: string }
          | undefined
      )?.askOxyOffersFilter ||
      (
        location.state as
          | { askOxyOffer?: string; askOxyOffersFilter?: string; subCategory?: string }
          | undefined
      )?.askOxyOffer;
    if (offer && offer !== askOxyOffersFilter) {
      setAskOxyOffersFilter(offer);
    }
  }, [location.search, location.state]);

  useEffect(() => {
    fetchTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStatus, askOxyOffersFilter]);

  const requestSequence = useRef(0);

  const fetchTickets = async () => {
    const requestId = ++requestSequence.current;
    setLoading(true);
    setError(null);

    try {
      const response = await customerApi.post(
        BASE_URL + "/user-service/write/getAllQueries",
        {
          askOxyOfers:
            askOxyOffersFilter ||
            "FREERUDRAKSHA,FREEAI,JOURNEYS,ROTARIAN,WEAREHIRING,LEGALSERVICES,LAUNCHAGENTS,BLOGS,SERVICES,STUDYABROAD,FREESAMPLE,TVRADHA",
          userId: storedUserId,
          projectType: "ASKOXY",
          queryStatus: selectedStatus,
        },
      );

      if (requestId !== requestSequence.current) return;

      const fetchedTickets: Ticket[] = (response.data || []).map(
        (item: any) => ({
          id: item.id,
          randomTicketId: item.randomTicketId,
          createdAt: item.createdAt?.substring(0, 10) || "",
          name: item.email,
          query: item.query,
          askOxyOfers: item.askOxyOfers ?? (askOxyOffersFilter || null),
          subCategory: item.subCategory ?? null,
          source: item.source ?? null,
          comments: item.comments || "",
          date: item.resolvedOn
            ? new Date(item.resolvedOn).toLocaleDateString()
            : "",
          status: item.queryStatus,
          resolvedOn: item.resolvedOn || "",
          userQueryDocumentStatus: {
            fileName: item.userQueryDocumentStatus?.fileName || null,
            filePath: item.userQueryDocumentStatus?.filePath || null,
          },
          userPendingQueries: item.userPendingQueries || [],
        }),
      );

      setTickets(fetchedTickets);
    } catch (err) {
      if (requestId !== requestSequence.current) return;
      console.error(err);
      setError("Failed to fetch tickets. Please try again.");
      message.error("Failed to fetch tickets. Please try again.");
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  };

  const showComments = (value: Comment[]) => {
    setComments(value || []);
    setIsCommentsModalOpen(true);
  };

  const cancelQuery = async () => {
    if (!reason.trim()) {
      message.warning("Please enter a cancellation reason.");
      return;
    }

    if (!selectedTicketId) {
      message.error("No ticket selected.");
      return;
    }

    const selectedTicket = tickets.find((ticket) => ticket.id === selectedTicketId);
    if (!selectedTicket) {
      message.error("Ticket details are unavailable. Please refresh.");
      return;
    }
    setCancelLoader(true);

    try {
      await customerApi.post(BASE_URL + "/user-service/write/saveData", {
        adminDocumentId: "",
        askOxyOfers: selectedTicket.askOxyOfers || "FREESAMPLE",
        ...(selectedTicket.subCategory ? { subCategory: selectedTicket.subCategory } : {}),
        ...(selectedTicket.source ? { source: selectedTicket.source } : {}),
        comments: reason,
        email: profileData.email,
        id: selectedTicketId,
        mobileNumber: profileData.whatsappNumber,
        projectType: "ASKOXY",
        query: "",
        queryStatus: "CANCELLED",
        resolvedBy: "user",
        resolvedOn: "",
        status: "",
        userDocumentId: "",
        userId: storedUserId,
      });

      message.success("Ticket cancelled successfully.");
      setReason("");
      setReasonModal(false);
      fetchTickets();
    } catch (error) {
      console.error(error);
      message.error("Failed to cancel query. Please try again.");
    } finally {
      setCancelLoader(false);
    }
  };

  const getStatusTag = (status: TicketStatus) => {
    switch (status) {
      case "PENDING":
        return <Tag color="gold">Pending</Tag>;
      case "COMPLETED":
        return <Tag color="green">Resolved</Tag>;
      case "CANCELLED":
        return <Tag color="red">Cancelled</Tag>;
      default:
        return <Tag>Unknown</Tag>;
    }
  };

  const formatDate = (date: string | Date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getFileExtension = (fileName?: string, filePath?: string) => {
    const value = (fileName || filePath || "").split("?")[0];
    return value.split(".").pop()?.toLowerCase() || "";
  };

  const isImageFile = (fileName?: string, filePath?: string) => {
    const ext = getFileExtension(fileName, filePath);
    return ["jpg", "jpeg", "png", "webp", "gif", "bmp", "svg"].includes(ext);
  };

  const isPdfFile = (fileName?: string, filePath?: string) => {
    return getFileExtension(fileName, filePath) === "pdf";
  };

  const openFileOverview = (
    fileName: string | null | undefined,
    filePath: string | null | undefined,
  ) => {
    if (!filePath) {
      message.warning("File path is not available.");
      return;
    }

    setPreviewFile({
      fileName: fileName || "Attachment",
      filePath,
    });
    setZoomLevel(1);
    setFilePreviewModal(true);
  };

  const openInNewTab = (filePath?: string) => {
    if (!filePath) {
      message.warning("File is not available.");
      return;
    }

    window.open(filePath, "_blank", "noopener,noreferrer");
  };

  const downloadFile = async (filePath?: string, fileName?: string) => {
    if (!filePath) {
      message.warning("Download file is not available.");
      return;
    }

    try {
      const response = await fetch(filePath);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = fileName || "attachment";
      document.body.appendChild(link);
      link.click();

      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      window.open(filePath, "_blank", "noopener,noreferrer");
    }
  };

  const dataSource: TicketRow[] = tickets.map((ticket, index) => ({
    key: ticket.id,
    sno: index + 1,
    ticketId: ticket,
    query: ticket,
    actions: ticket,
    comments: ticket.comments,
  }));

  const renderFilePreview = () => {
    if (!previewFile?.filePath) {
      return <Empty description="File preview is not available." />;
    }

    if (isImageFile(previewFile.fileName, previewFile.filePath)) {
      return (
        <div className="w-full h-[45vh] overflow-auto bg-slate-50 rounded-lg border border-slate-200 p-2 flex justify-center items-center">
          <img
            src={previewFile.filePath}
            alt={previewFile.fileName}
            style={{
              transform: `scale(${zoomLevel})`,
              transition: "transform 0.2s ease",
              maxWidth: "100%",
              maxHeight: "100%",
              objectFit: "contain",
            }}
            onError={() =>
              message.warning(
                "Image preview is not available. Please use Open or Download.",
              )
            }
          />
        </div>
      );
    }

    if (isPdfFile(previewFile.fileName, previewFile.filePath)) {
      return (
        <iframe
          src={previewFile.filePath}
          title={previewFile.fileName}
          className="w-full h-[45vh] rounded-lg border border-slate-200"
        />
      );
    }

    return (
      <div className="text-center py-12 bg-slate-50 border border-slate-200 rounded-xl">
        <FaFile className="mx-auto text-5xl text-purple-700 mb-4" />
        <p className="text-sm font-semibold text-slate-700">
          Preview not supported for this file type.
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Please use Open or Download option.
        </p>
      </div>
    );
  };

  const columns: ColumnsType<TicketRow> = [
    {
      title: "SNO",
      dataIndex: "sno",
      key: "sno",
      width: 80,
      align: "center",
    },
    {
      title: "Ticket Id",
      dataIndex: "ticketId",
      key: "ticketId",
      width: 260,
      render: (ticket: Ticket) => (
        <div>
          <div className="font-semibold text-gray-800">
            #{ticket.randomTicketId.slice(-4)}
          </div>

          <div className="text-xs text-gray-500">
            Received On: {formatDate(ticket.createdAt)}
          </div>

          <div className="mt-1">{getStatusTag(ticket.status)}</div>

          {ticket.resolvedOn && (
            <div className="text-xs text-gray-500 mt-1">
              Resolved On: {formatDate(ticket.resolvedOn)}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Query",
      dataIndex: "query",
      key: "query",
      render: (_: any, record: TicketRow) => {
        const ticket = record.ticketId;

        return (
          <div className="text-gray-800 text-sm font-medium">
            {ticket.askOxyOfers === "TVRADHA" && (
              <div className="mb-1 text-xs text-gray-500">
                <Tag color="purple">TVRADHA / {radhaTopicLabel(ticket.subCategory)}</Tag>
                {ticket.source && <span>{ticket.source}</span>}
              </div>
            )}
            <p>{ticket.query}</p>

            {ticket.userQueryDocumentStatus?.fileName && (
              <Button
                type="link"
                onClick={() =>
                  openFileOverview(
                    ticket.userQueryDocumentStatus.fileName,
                    ticket.userQueryDocumentStatus.filePath,
                  )
                }
                className="flex items-center gap-1 text-xs p-0 mt-1"
              >
                <FaEye /> Overview: {ticket.userQueryDocumentStatus.fileName}
              </Button>
            )}

            {ticket.comments && selectedStatus !== "PENDING" && (
              <p className="text-xs text-gray-700 mt-2">
                Admin Comments: {ticket.comments}
              </p>
            )}
          </div>
        );
      },
    },
    {
      title: "Actions",
      dataIndex: "actions",
      key: "actions",
      align: "center",
      render: (ticket: Ticket) => (
        <div className="flex flex-col sm:flex-row justify-center items-center gap-2">
          <Button
            icon={<FaComments />}
            onClick={() => showComments(ticket.userPendingQueries)}
            style={{
              backgroundColor: "#008cba",
              borderColor: "#a5b4fc",
              color: "#ffffff",
            }}
          >
            View Comments
          </Button>

          {selectedStatus === "PENDING" && (
            <Button
              icon={<FaPen />}
              style={{
                backgroundColor: "#1ab394",
                borderColor: "#a5b4fc",
                color: "#ffffff",
              }}
              onClick={() =>
                navigate(
                  `/main/writetous/${ticket.id}?userQuery=${encodeURIComponent(
                    ticket.query,
                  )}${searchParams.get("source") === "tvradhakrishna" ? "&source=tvradhakrishna" : ""}`,
                  {
                    state: {
                      fromTicketHistory: true,
                      askOxyOffer: ticket.askOxyOfers || askOxyOffersFilter || "FREESAMPLE",
                      subCategory: ticket.subCategory,
                      source: ticket.source,
                    },
                  },
                )
              }
            >
              Reply
            </Button>
          )}

          {selectedStatus === "PENDING" && (
            <Button
              danger
              icon={<FaBan />}
              onClick={() => {
                setReasonModal(true);
                setSelectedTicketId(ticket.id);
              }}
            >
              Cancel
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <div className="flex-1 px-3 py-4 sm:px-4 lg:px-6 lg:py-6">
        <div className="max-w-7xl mx-auto">
          <div className="mb-4 sm:mb-6">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-3">
                <Button
                  type="text"
                  icon={<FaArrowLeft />}
                  className="hidden sm:inline-flex"
                  onClick={() => navigate(-1)}
                />

                <div>
                  <div
                    role="heading"
                    aria-level={1}
                    className="text-xl sm:text-2xl font-bold text-slate-900"
                  >
                    Ticket History
                  </div>
                </div>
              </div>

              <Button
                type="primary"
                icon={<FaPen />}
                style={{
                  backgroundColor: "#6b21a8",
                  borderColor: "#6b21a8",
                  color: "#ffffff",
                }}
                size="middle"
                onClick={() => navigate(
                  searchParams.get("source") === "tvradhakrishna"
                    ? "/main/writetous?source=tvradhakrishna"
                    : "/main/writetous"
                )}
              >
                New Ticket
              </Button>
            </div>

            {profileData?.firstName && (
              <p className="text-xs sm:text-sm text-slate-500">
                Logged in as{" "}
                <span className="font-semibold text-slate-700">
                  {profileData.firstName} {profileData.lastName}
                </span>{" "}
                ({profileData.email})
              </p>
            )}
          </div>

          <Card
            className="shadow-sm border border-slate-50 rounded-md max-w-7xl"
            bodyStyle={{ padding: 0 }}
          >
            <div className="px-4 py-4 sm:px-6 sm:py-4 border-b border-slate-100 bg-slate-50/60">
              <Row gutter={[16, 12]} align="middle">
                <Col xs={24} md={8}>
                  <div className="flex items-center gap-2 mb-1">
                    <FaFilter className="text-slate-400" />
                    <span className="text-xs  tracking-wide text-slate-500 font-semibold">
                      Filter by Status
                    </span>
                  </div>

                  <select
                    value={selectedStatus}
                    onChange={(e) =>
                      setSelectedStatus(e.target.value as TicketStatus)
                    }
                    className="w-full mt-1 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="COMPLETED">RESOLVED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </Col>

                <Col xs={24} md={8}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs  tracking-wide text-slate-500 font-semibold">
                      Filter by Query Type
                    </span>
                  </div>

                  <Select
                    placeholder="Filter by Query Type"
                    value={askOxyOffersFilter}
                    onChange={(value) => {
                      setAskOxyOffersFilter(value);
                    }}
                    className="w-full mt-1"
                    size="middle"
                  >

                    <Option value="FREESAMPLE">RICE QUERIES</Option>
                    <Option value="BLOGS">BLOG QUERIES</Option>
                    <Option value="SERVICES">SERVICES QUERIES</Option>
                    <Option value="WEAREHIRING">JOB QUERIES</Option>
                    <Option value="JOURNEYS">LEAGUE JOURNEYS QUERIES</Option>
                    <Option value="TVRADHA">TV RADHA QUERIES</Option>

                  </Select>
                </Col>

                <Col xs={24} md={8}>
                  <div className="flex md:justify-end mt-2 md:mt-6">
                    <Button type="default" size="middle" onClick={fetchTickets}>
                      Refresh
                    </Button>
                  </div>
                </Col>
              </Row>
            </div>

            <div className="px-3 py-4 sm:px-4 sm:py-5 lg:px-6">
              {loading ? (
                <div className="flex justify-center items-center py-16">
                  <Spin size="large" />
                </div>
              ) : error ? (
                <div className="text-center py-10">
                  <p className="text-sm text-red-500 mb-2">{error}</p>
                  <Button type="primary" onClick={fetchTickets}>
                    Try Again
                  </Button>
                </div>
              ) : tickets.length === 0 ? (
                <div className="py-10">
                  <Empty
                    description={
                      <span className="text-slate-500 text-sm">
                        No tickets found for the selected filters.
                      </span>
                    }
                  />
                </div>
              ) : (
                <Table<TicketRow>
                  dataSource={dataSource}
                  columns={columns}
                  bordered
                  pagination={false}
                  className="text-sm"
                  scroll={{ x: 900 }}
                />
              )}
            </div>
          </Card>
        </div>

        <Footer />

        <Modal
          title="Ticket Comments History"
          open={isCommentsModalOpen}
          onCancel={() => setIsCommentsModalOpen(false)}
          footer={null}
          width={800}
        >
          {comments.length > 0 ? (
            <Table
              dataSource={comments.map((c, i) => ({
                key: i,
                sno: i + 1,
                resolvedBy: c.resolvedBy,
                resolvedOn: c.resolvedOn,
                pendingComments: c.pendingComments,
                adminFileName: c.adminFileName,
                adminFilePath: c.adminFilePath,
              }))}
              pagination={false}
              bordered
              size="small"
              scroll={{ x: 700 }}
              columns={[
                {
                  title: "S.No",
                  dataIndex: "sno",
                  key: "sno",
                  width: 70,
                  align: "center",
                },
                {
                  title: "Resolved By",
                  dataIndex: "resolvedBy",
                  key: "resolvedBy",
                  align: "center",
                  render: (value) => value || "-",
                },
                {
                  title: "Date",
                  dataIndex: "resolvedOn",
                  key: "resolvedOn",
                  align: "center",
                  render: (value) =>
                    value ? new Date(value).toLocaleDateString() : "-",
                },
                {
                  title: "Comments / Attachments",
                  dataIndex: "pendingComments",
                  key: "pendingComments",
                  render: (_, record) => (
                    <div style={{ textAlign: "center" }}>
                      <div>{record.pendingComments || "-"}</div>

                      {record.adminFileName && (
                        <Button
                          type="link"
                          size="small"
                          onClick={() =>
                            openFileOverview(
                              record.adminFileName,
                              record.adminFilePath,
                            )
                          }
                          icon={<FaEye />}
                        >
                          Overview: {record.adminFileName}
                        </Button>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          ) : (
            <p className="text-center py-4 text-slate-500 text-sm">
              No comments found for this ticket.
            </p>
          )}
        </Modal>

        <Modal
          title={
            <span className="text-sm font-semibold">
              {previewFile?.fileName || "File Overview"}
            </span>
          }
          open={filePreviewModal}
          onCancel={() => {
            setFilePreviewModal(false);
            setPreviewFile(null);
            setZoomLevel(1);
          }}
          width="58%"
          style={{ maxWidth: 720, top: 40 }}
          centered
          footer={[
            <Button
              key="zoomout"
              onClick={() => setZoomLevel((prev) => Math.max(prev - 0.2, 0.5))}
            >
              Zoom -
            </Button>,
            <Button
              key="zoomin"
              onClick={() => setZoomLevel((prev) => Math.min(prev + 0.2, 3))}
            >
              Zoom +
            </Button>,
            <Button
              key="download"
              type="primary"
              icon={<FaDownload />}
              style={{
                backgroundColor: "#6b21a8",
                borderColor: "#6b21a8",
              }}
              onClick={() =>
                downloadFile(previewFile?.filePath, previewFile?.fileName)
              }
            >
              Download
            </Button>,
          ]}
        >
          {previewFile?.filePath ? (
            <div>
              <div className="mb-2 flex items-center gap-2 rounded-md bg-slate-50 px-3 py-2 border border-slate-200">
                <FaFile className="text-purple-700 shrink-0" />
                <span className="text-xs font-medium text-slate-700 break-all">
                  {previewFile.fileName}
                </span>
              </div>

              {renderFilePreview()}
            </div>
          ) : (
            <Empty description="File preview is not available." />
          )}
        </Modal>

        <Modal
          title="Cancel Ticket"
          open={reasonModal}
          onCancel={() => {
            setReasonModal(false);
            setReason("");
          }}
          onOk={cancelQuery}
          okButtonProps={{ className: "bg-red-600" }}
          confirmLoading={cancelLoader}
          okText="Submit"
        >
          <label className="block font-medium text-sm mt-2 mb-1 text-slate-700">
            Reason for cancellation
          </label>

          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={4}
            className="w-full p-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            placeholder="Please share why you want to cancel this ticket..."
          />
        </Modal>
      </div>
    </div>
  );
};

export default TicketHistoryPage;
