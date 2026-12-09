import React, { useEffect, useMemo, useRef, useState } from "react";
import { DatePicker, Button, message, Table, Tooltip, Spin, Empty, Pagination } from "antd";
import { EyeOutlined } from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import dayjs, { Dayjs } from "dayjs";
import {
  RiCalendarScheduleLine,
  RiPhoneLine,
  RiTimeLine,
  RiCheckboxCircleFill,
  RiCloseCircleFill,
  RiLoader4Line,
  RiPulseLine,
  RiHeadphoneLine,
} from "react-icons/ri";
import { getScheduledCalls } from "./api";
import type { ScheduledCallItem, ScheduledCallsResponse } from "./types";
import { getTranscriptForCall } from "./transcript";
import TranscriptModal from "./components/TranscriptModal";
import VoiceAdminLayout from "./components/VoiceAdminLayout";
import { OUTBOUND_SCENARIO_LABELS } from "./types";

const { RangePicker } = DatePicker;
const API_DATE_FORMAT = "DD-MM-YYYY";

const STATUS_STYLES: Record<
  string,
  { bg: string; text: string; border: string; icon: React.ReactNode }
> = {
  ANSWERED: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    icon: <RiCheckboxCircleFill className="text-emerald-500" />,
  },
  COMPLETED: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    icon: <RiCheckboxCircleFill className="text-emerald-500" />,
  },
  IN_PROGRESS: {
    bg: "bg-amber-50",
    text: "text-[#b8860b]",
    border: "border-amber-200",
    icon: <RiPulseLine className="text-[#c9a24b] animate-pulse" />,
  },
  INITIATED: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
    icon: <RiLoader4Line className="text-blue-500" />,
  },
  SCHEDULED: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
    icon: <RiTimeLine className="text-blue-500" />,
  },
  NO_ANSWER: {
    bg: "bg-orange-50",
    text: "text-orange-700",
    border: "border-orange-200",
    icon: <RiCloseCircleFill className="text-orange-500" />,
  },
  BUSY: {
    bg: "bg-orange-50",
    text: "text-orange-700",
    border: "border-orange-200",
    icon: <RiCloseCircleFill className="text-orange-500" />,
  },
  FAILED: {
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
    icon: <RiCloseCircleFill className="text-rose-500" />,
  },
};

const statusStyle = (status: string) =>
  STATUS_STYLES[status] || {
    bg: "bg-slate-50",
    text: "text-slate-600",
    border: "border-slate-200",
    icon: <RiTimeLine className="text-slate-400" />,
  };

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const s = statusStyle(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border whitespace-nowrap ${s.bg} ${s.text} ${s.border}`}
    >
      {s.icon}
      {status ? status.replace(/_/g, " ") : "UNKNOWN"}
    </span>
  );
};

const scenarioLabel = (scenario: string) =>
  (OUTBOUND_SCENARIO_LABELS as Record<string, string>)[scenario] || scenario;

/** Inline attempt chips shown directly in the Attempts table cell. */
const AttemptChips: React.FC<{ call: ScheduledCallItem }> = ({ call }) => {
  const attemptCount = call.attempts?.length || 0;
  if (attemptCount === 0) return <span className="text-gray-400">—</span>;

  return (
    <div className="flex flex-wrap gap-1.5 max-w-full md:max-w-[280px]">
      {call.attempts.map((a) => {
        const as = statusStyle(a.status);
        return (
          <Tooltip
            key={a.attemptNumber}
            title={
              <div className="text-xs leading-relaxed">
                <div>
                  Scheduled: {a.scheduledAt ? dayjs(a.scheduledAt).format("DD MMM, hh:mm:ss A") : "—"}
                </div>
                {a.answeredAt && (
                  <div>
                    Answered: {dayjs(a.answeredAt).format("DD MMM, hh:mm:ss A")}
                  </div>
                )}
                {a.endedAt && (
                  <div>Ended: {dayjs(a.endedAt).format("DD MMM, hh:mm:ss A")}</div>
                )}
                {a.talkDurationSeconds != null && (
                  <div>Talk duration: {a.talkDurationSeconds}s</div>
                )}
              </div>
            }
          >
            <div
              className={`flex items-center gap-1.5 px-2 py-1 rounded-md border bg-white shrink-0 ${as.border} cursor-default`}
            >
              <span className="w-4 h-4 flex items-center justify-center rounded-full bg-slate-900 text-white text-[9px] font-bold shrink-0">
                {a.attemptNumber}
              </span>
              <span className={`text-[11px] font-semibold whitespace-nowrap ${as.text}`}>
                {a.status ? a.status.replace(/_/g, " ") : "Attempt"}
              </span>
              <span className="text-[10px] text-slate-400 whitespace-nowrap">
                {a.scheduledAt ? dayjs(a.scheduledAt).format("hh:mm A") : ""}
              </span>
            </div>
          </Tooltip>
        );
      })}
    </div>
  );
};

const ScheduledCalls: React.FC = () => {
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs(), dayjs()]);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ScheduledCallsResponse | null>(null);
  const [selected, setSelected] = useState<ScheduledCallItem | null>(null);
  const [modalTranscript, setModalTranscript] = useState<any>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [mobilePage, setMobilePage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ANSWERED" | "IN_PROGRESS" | "PENDING">("ALL");
  const transcriptRequest = useRef(0);

  const fetchData = async (start: Dayjs, end: Dayjs) => {
    setLoading(true);
    try {
      const res = await getScheduledCalls(
        start.format(API_DATE_FORMAT),
        end.format(API_DATE_FORMAT),
      );
      setData(res);
      setMobilePage(1);
    } catch (err) {
      message.error("Failed to load scheduled calls. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(range[0], range[1]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const calls = data?.calls || [];
  const inProgress = calls.filter(
    (c) => c.finalStatus === "IN_PROGRESS" || c.finalStatus === "INITIATED",
  ).length;
  const answered = calls.filter(
    (c) => c.finalStatus === "ANSWERED" || c.finalStatus === "COMPLETED",
  ).length;
  const pending = calls.length - inProgress - answered;

  const filteredCalls = calls.filter((c) => {
    if (statusFilter === "ALL") return true;
    if (statusFilter === "IN_PROGRESS") {
      return c.finalStatus === "IN_PROGRESS" || c.finalStatus === "INITIATED";
    }
    if (statusFilter === "ANSWERED") {
      return c.finalStatus === "ANSWERED" || c.finalStatus === "COMPLETED";
    }
    return (
      c.finalStatus !== "IN_PROGRESS" &&
      c.finalStatus !== "INITIATED" &&
      c.finalStatus !== "ANSWERED" &&
      c.finalStatus !== "COMPLETED"
    );
  });

  const tableCalls = useMemo(
    () =>
      filteredCalls.map((record, idx) => ({
        ...record,
        _rowKey: `${record.phoneNumber}-${idx}`,
      })),
    [filteredCalls],
  );

  const applyPreset = (daysBack: number) => {
    const end = dayjs();
    const start = daysBack === 0 ? dayjs() : dayjs().subtract(daysBack, "day");
    setRange([start, end]);
    fetchData(start, end);
  };

  const handleSelectCall = async (record: ScheduledCallItem) => {
    const requestId = ++transcriptRequest.current;
    setSelected(record);
    setModalTranscript(null);
    setModalLoading(true);
    try {
      const turns = await getTranscriptForCall(
        record.finalStatus === "IN_PROGRESS" || record.finalStatus === "INITIATED"
          ? undefined
          : record.callRecording,
        record.liveConversation,
        record.transcript,
        record.conversation,
      );
      if (requestId === transcriptRequest.current) setModalTranscript(turns);
    } catch {
      if (requestId === transcriptRequest.current) setModalTranscript([]);
    } finally {
      if (requestId === transcriptRequest.current) setModalLoading(false);
    }
  };

  const handleCloseModal = () => {
    transcriptRequest.current += 1;
    setSelected(null);
    setModalTranscript(null);
    setModalLoading(false);
  };

  const columns: ColumnsType<ScheduledCallItem & { _rowKey?: string }> = [
    {
      title: "Caller Number",
      dataIndex: "phoneNumber",
      key: "phoneNumber",
      width: 165,
      render: (v) => (
        <span className="font-medium text-gray-900 inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums">
          <RiPhoneLine className="text-slate-400 shrink-0" />
          {v}
        </span>
      ),
    },
    {
      title: "Scenario",
      dataIndex: "scenario",
      key: "scenario",
      width: 170,
      render: (v) => (
        <span className="inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
          {scenarioLabel(v)}
        </span>
      ),
    },
    {
      title: "Follow-up Reason",
      dataIndex: "followUpReason",
      key: "followUpReason",
      width: 170,
      render: (v) => (
        <span className="text-gray-600 text-xs">{v ? v.replace(/_/g, " ") : "—"}</span>
      ),
    },
    {
      title: "Status",
      dataIndex: "finalStatus",
      key: "finalStatus",
      width: 150,
      render: (v) => <StatusBadge status={v} />,
    },
    {
      title: "Summary",
      key: "summary",
      width: 210,
      ellipsis: true,
      render: (_, record) => {
        const s =
          record.callRecording?.callSummary ||
          record.callRecording?.summary ||
          (record as any).summary ||
          record.followUpReason;
        return <span className="text-gray-600 text-xs">{s || "—"}</span>;
      },
    },
    {
      title: "Recording",
      key: "recording",
      width: 110,
      render: (_, record) => {
        const rec = record.callRecording?.recordingUrl || (record as any).recordingUrl;
        return rec ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200 whitespace-nowrap">
            <RiHeadphoneLine /> Audio
          </span>
        ) : (
          <span className="text-gray-400 text-xs">—</span>
        );
      },
    },
    {
      title: "Attempts",
      key: "attempts",
      width: 230,
      render: (_, record) => <AttemptChips call={record} />,
    },
    {
      title: "Next Follow-up",
      key: "nextFollowup",
      width: 170,
      render: (_, record) => {
        const followup =
          record.nextFollowupAt ||
          record.nextFollowup ||
          record.callbackRequestedAt ||
          record.nextRetryAt;
        return followup ? (
          <span className="text-slate-800 font-medium text-xs whitespace-nowrap">
            {dayjs(followup).format("DD MMM YYYY, hh:mm A")}
          </span>
        ) : (
          <span className="text-gray-400 text-xs">—</span>
        );
      },
    },
    {
      title: "Actions",
      key: "actions",
      width: 90,
      render: (_, record) => (
        <Button
          size="small"
          icon={<EyeOutlined />}
          onClick={() => handleSelectCall(record)}
          className="!rounded-lg !border-blue-200 !bg-blue-50/70 !text-blue-700 hover:!bg-blue-600 hover:!text-white hover:!border-blue-600 !font-medium !transition-colors"
        >
          View
        </Button>
      ),
    },
  ];

  const mobileCalls = filteredCalls.slice(
    (mobilePage - 1) * 10,
    mobilePage * 10,
  );

  return (
    <VoiceAdminLayout activeKey="scheduled">
      {/* Executive Header + KPI row */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#0f172a] via-[#172554] to-[#1e3a8a] rounded-xl p-5 sm:p-6 mb-4 sm:mb-6 border border-blue-900/50 shadow-md text-white">
        <div className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-blue-400/15 blur-3xl" />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-3 bg-white/10 border border-white/15 text-sky-300 rounded-xl shrink-0">
              <RiCalendarScheduleLine className="text-xl" />
            </div>
            <div>
              <h2 className="text-base sm:text-xl font-semibold text-white tracking-tight">
                Scheduled Follow-ups &amp; Callbacks
              </h2>
              <p className="text-blue-100/80 text-xs mt-1">
                Monitor automated retry attempts, active outbound queues, and promised follow-up schedules
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:flex lg:items-center gap-2.5 sm:gap-3">
            <div className="text-center bg-white/10 backdrop-blur-md border border-white/15 rounded-xl px-3 sm:px-5 py-2.5 lg:min-w-[105px]">
              <div className="text-xl sm:text-2xl font-bold text-white tabular-nums">
                {data?.totalCalls ?? 0}
              </div>
              <div className="text-slate-200 text-[11px] font-medium mt-0.5">Total Queue</div>
            </div>
            <div className="text-center bg-white/10 backdrop-blur-md border border-amber-300/30 rounded-xl px-3 sm:px-5 py-2.5 lg:min-w-[105px]">
              <div className="text-xl sm:text-2xl font-bold text-amber-300 tabular-nums">
                {inProgress}
              </div>
              <div className="text-slate-200 text-[11px] font-medium mt-0.5">In Progress</div>
            </div>
            <div className="text-center bg-white/10 backdrop-blur-md border border-emerald-300/30 rounded-xl px-3 sm:px-5 py-2.5 lg:min-w-[105px]">
              <div className="text-xl sm:text-2xl font-bold text-emerald-300 tabular-nums">
                {answered}
              </div>
              <div className="text-slate-200 text-[11px] font-medium mt-0.5">Answered</div>
            </div>
            <div className="text-center bg-white/10 backdrop-blur-md border border-sky-300/30 rounded-xl px-3 sm:px-5 py-2.5 lg:min-w-[105px]">
              <div className="text-xl sm:text-2xl font-bold text-sky-300 tabular-nums">
                {pending}
              </div>
              <div className="text-slate-200 text-[11px] font-medium mt-0.5">Pending/Retry</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-3 sm:p-4 mb-4 sm:mb-6 flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
            <RangePicker
              value={range}
              format={API_DATE_FORMAT}
              className="w-full sm:w-auto"
              popupClassName="max-sm:[&_.ant-picker-panels]:!flex-col max-sm:[&_.ant-picker-panel-container]:!max-w-[calc(100vw-24px)] max-sm:[&_.ant-picker-panel-container]:!overflow-x-auto"
              onChange={(vals) => {
                if (vals && vals[0] && vals[1]) {
                  setRange([vals[0], vals[1]]);
                }
              }}
            />
            <Button
              type="primary"
              onClick={() => fetchData(range[0], range[1])}
              loading={loading}
              className="w-full sm:w-auto !rounded-lg !bg-blue-600 hover:!bg-blue-700 !border-none !font-semibold shadow-xs"
            >
              Apply Range
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-400 mr-1">
              Quick range:
            </span>
            {[
              { label: "Today", days: 0 },
              { label: "Last 7 Days", days: 6 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={loading}
                onClick={() => applyPreset(preset.days)}
                className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-50 text-slate-600 border border-slate-200 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-slate-100">
          <span className="text-[11px] font-medium text-slate-400 mr-1">
            Status:
          </span>
          {(
            [
              { key: "ALL", label: `All (${calls.length})` },
              { key: "ANSWERED", label: `Answered (${answered})` },
              { key: "IN_PROGRESS", label: `In Progress (${inProgress})` },
              { key: "PENDING", label: `Pending/Retry (${pending})` },
            ] as const
          ).map((pill) => {
            const active = statusFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => {
                  setStatusFilter(pill.key);
                  setMobilePage(1);
                }}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-all border ${
                  active
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                    : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop / Tablet Table */}
      <div className="hidden md:block bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden voice-scroll-light">
        <Table
          rowKey="_rowKey"
          loading={loading}
          columns={columns}
          dataSource={tableCalls}
          pagination={{ pageSize: 10, className: "!px-4 !py-3 !m-0 border-t border-slate-100" }}
          scroll={{ x: 1470 }}
          className="[&_.ant-table-thead_th]:!bg-[#eff4ff] [&_.ant-table-thead_th]:!text-[#1e3a8a] [&_.ant-table-thead_th]:!text-[11px] [&_.ant-table-thead_th]:!uppercase [&_.ant-table-thead_th]:!tracking-wider [&_.ant-table-thead_th]:!font-semibold [&_.ant-table-thead_th]:!border-b [&_.ant-table-thead_th]:!border-blue-100 [&_.ant-table-tbody_td]:!text-slate-700 [&_.ant-table-tbody_td]:!border-b [&_.ant-table-tbody_td]:!border-slate-100 [&_.ant-table-tbody_tr:nth-child(even)_td]:!bg-slate-50/40 [&_.ant-table-tbody_tr:hover_td]:!bg-blue-50/60"
        />
      </div>

      {/* Mobile Card List */}
      <div className="md:hidden">
        <Spin spinning={loading}>
          {filteredCalls.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200/80 p-8 shadow-sm">
              <Empty description="No scheduled calls match this filter" />
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {mobileCalls.map((record, idx) => {
                const summary =
                  record.callRecording?.callSummary ||
                  record.callRecording?.summary ||
                  (record as any).summary ||
                  record.followUpReason;
                const rec =
                  record.callRecording?.recordingUrl ||
                  (record as any).recordingUrl;
                const followup =
                  record.nextFollowupAt ||
                  record.nextFollowup ||
                  record.callbackRequestedAt ||
                  record.nextRetryAt;

                return (
                  <div
                    key={`${record.phoneNumber}-${idx}`}
                    className="bg-white rounded-xl border border-slate-200 shadow-xs hover:border-blue-300 transition-colors p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <span className="font-semibold text-slate-900 text-sm inline-flex items-center gap-1.5 break-all">
                        <RiPhoneLine className="text-slate-400 shrink-0" />
                        {record.phoneNumber}
                      </span>
                      <StatusBadge status={record.finalStatus} />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                        {scenarioLabel(record.scenario)}
                      </span>
                      {rec && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                          <RiHeadphoneLine /> Audio
                        </span>
                      )}
                    </div>

                    {record.followUpReason && (
                      <div className="text-xs text-slate-700">
                        <span className="font-medium text-slate-500">Reason: </span>
                        {record.followUpReason.replace(/_/g, " ")}
                      </div>
                    )}

                    {summary && (
                      <div className="text-xs text-slate-600 line-clamp-3 break-words bg-slate-50 rounded-md p-2 border border-slate-100">
                        {summary}
                      </div>
                    )}

                    {record.attempts && record.attempts.length > 0 && (
                      <div>
                        <div className="text-[11px] font-medium text-slate-500 mb-1">
                          Attempts:
                        </div>
                        <AttemptChips call={record} />
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-gray-100">
                      <div className="text-xs text-slate-500 min-w-0">
                        {followup ? (
                          <span className="truncate block">
                            Next:{" "}
                            <strong className="text-slate-700">
                              {dayjs(followup).format("DD MMM, hh:mm A")}
                            </strong>
                          </span>
                        ) : (
                          <span>No follow-up set</span>
                        )}
                      </div>
                      <Button
                        size="small"
                        icon={<EyeOutlined />}
                        onClick={() => handleSelectCall(record)}
                        className="!rounded-lg !border-blue-200 !bg-blue-50/70 !text-blue-700 hover:!bg-blue-600 hover:!text-white !font-medium shrink-0"
                      >
                        View
                      </Button>
                    </div>
                  </div>
                );
              })}

              {filteredCalls.length > 10 && (
                <div className="flex justify-center pt-2">
                  <Pagination
                    size="small"
                    current={mobilePage}
                    total={filteredCalls.length}
                    pageSize={10}
                    onChange={setMobilePage}
                    showSizeChanger={false}
                  />
                </div>
              )}
            </div>
          )}
        </Spin>
      </div>

      <TranscriptModal
        open={!!selected}
        onClose={handleCloseModal}
        loading={modalLoading}
        meta={
          selected
            ? {
                callerNumber:
                  selected.callRecording?.callerNumber || selected.phoneNumber,
                phoneNumber: selected.phoneNumber,
                platform:
                  selected.callRecording?.platform ||
                  selected.platform ||
                  "OXYLOANS",
                callDirection:
                  selected.callRecording?.callDirection || "OUTBOUND",
                purpose:
                  selected.callRecording?.callPurpose ||
                  selected.callRecording?.purpose ||
                  scenarioLabel(selected.scenario),
                summary:
                  selected.callRecording?.callSummary ||
                  selected.callRecording?.summary ||
                  (selected as any).summary ||
                  selected.followUpReason,
                timestamp:
                  selected.callRecording?.timestamp ||
                  selected.callRecording?.date ||
                  selected.nextFollowupAt ||
                  selected.nextRetryAt,
                recordingUrl:
                  selected.callRecording?.recordingUrl ||
                  (selected as any).recordingUrl,
                nextFollowup:
                  selected.nextFollowupAt ||
                  selected.nextFollowup ||
                  selected.callbackRequestedAt ||
                  selected.nextRetryAt,
                disposition:
                  selected.disposition ||
                  (selected.callRecording as any)?.disposition,
                customerSentiment:
                  selected.customerSentiment ||
                  (selected.callRecording as any)?.customerSentiment,
                promisedPaymentDate:
                  selected.promisedPaymentDate ||
                  (selected.callRecording as any)?.promisedPaymentDate,
              }
            : null
        }
        transcript={modalTranscript}
      />
    </VoiceAdminLayout>
  );
};

export default ScheduledCalls;
