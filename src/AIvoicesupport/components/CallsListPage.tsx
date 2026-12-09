import React, { useEffect, useMemo, useRef, useState } from "react";
import { DatePicker, Table, Button, message, Spin, Empty, Pagination } from "antd";
import { EyeOutlined } from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import dayjs, { Dayjs } from "dayjs";
import {
  RiPhoneLine,
  RiPhoneFindLine,
  RiHeadphoneLine,
} from "react-icons/ri";
import { getInboundCalls, getOutboundCalls } from "../api";
import { PLATFORM_LABELS, type CallListItem, type CallsResponse, type Platform } from "../types";
import { getTranscriptForCall } from "../transcript";
import TranscriptModal from "./TranscriptModal";
import VoiceAdminLayout from "./VoiceAdminLayout";

const formatPlatform = (value?: string | null): string => {
  const key = (value || "TVRADHAKRISHNA").toUpperCase() as Platform;
  return PLATFORM_LABELS[key] || value || "TV Radha Krishna";
};

const { RangePicker } = DatePicker;
const API_DATE_FORMAT = "DD-MM-YYYY";
  
interface CallsListPageProps {
  direction: "inbound" | "outbound";
}

const CallsListPage: React.FC<CallsListPageProps> = ({ direction }) => {
  const [range, setRange] = useState<[Dayjs, Dayjs]>([dayjs(), dayjs()]);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<CallsResponse | null>(null);
  const [selected, setSelected] = useState<CallListItem | null>(null);
  const [modalTranscript, setModalTranscript] = useState<any>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [mobilePage, setMobilePage] = useState(1);
  const transcriptRequest = useRef(0);

  const isInbound = direction === "inbound";
  const HeaderIcon = isInbound ? RiPhoneLine : RiPhoneFindLine;

  const fetchData = async (start: Dayjs, end: Dayjs) => {
    setLoading(true);
    try {
      const fetcher =
        direction === "inbound" ? getInboundCalls : getOutboundCalls;
      const res = await fetcher(
        start.format(API_DATE_FORMAT),
        end.format(API_DATE_FORMAT),
      );
      setData(res);
      setMobilePage(1);
    } catch (err) {
      message.error("Failed to load calls. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(range[0], range[1]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [direction]);

  const handleSelectCall = async (record: CallListItem) => {
    const requestId = ++transcriptRequest.current;
    setSelected(record);
    setModalTranscript(null);
    setModalLoading(true);
    try {
      const turns = await getTranscriptForCall(record);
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

  const columns: ColumnsType<CallListItem & { _rowKey?: string }> = [
    {
      title: "Phone Number",
      key: "phoneNumber",
      width: 175,
      render: (_, record) => {
        const num = record.phoneNumber || record.callerNumber;
        return (
          <span className="inline-flex items-center gap-2 font-semibold text-slate-900 whitespace-nowrap tabular-nums">
            <span
              className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 text-xs ${
                isInbound
                  ? "bg-emerald-50 text-emerald-600 border border-emerald-200/70"
                  : "bg-blue-50 text-blue-600 border border-blue-200/70"
              }`}
            >
              <HeaderIcon />
            </span>
            <span>{num || "—"}</span>
          </span>
        );
      },
    },
    {
      title: "Platform",
      dataIndex: "platform",
      key: "platform",
      width: 170,
      render: (v) => (
        <span
          className={`inline-flex items-center whitespace-nowrap text-xs font-semibold px-2.5 py-0.5 rounded-md border ${
            v
              ? "bg-blue-50 text-blue-700 border-blue-200"
              : "bg-slate-50 text-slate-500 border-slate-200"
          }`}
        >
          {formatPlatform(v)}
        </span>
      ),
    },
    {
      title: "Purpose",
      key: "callPurpose",
      width: 200,
      render: (_, record) => {
        const p = record.callPurpose || record.purpose || record.callScenario;
        return <span className="text-gray-700">{p || "General Inquiry"}</span>;
      },
    },
    {
      title: "Summary",
      key: "callSummary",
      width: 240,
      ellipsis: true,
      render: (_, record) => {
        const s = record.callSummary || record.summary;
        return <span className="text-gray-600">{s || "—"}</span>;
      },
    },
    {
      title: "Recording",
      key: "recording",
      width: 110,
      render: (_, record) =>
        record.recordingUrl ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-teal-50 text-teal-700 border border-teal-200 whitespace-nowrap">
            <RiHeadphoneLine /> Audio
          </span>
        ) : (
          <span className="text-gray-400 text-xs">—</span>
        ),
    },
    {
      title: "Time",
      key: "timestamp",
      width: 170,
      render: (_, record) => {
        const t = record.timestamp || record.date;
        return (
          <span className="text-gray-500 text-xs whitespace-nowrap">
            {t ? dayjs(t).format("DD MMM YYYY, hh:mm A") : "—"}
          </span>
        );
      },
    },
    {
      title: "Actions",
      key: "actions",
      width: 100,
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

  const calls = data?.calls || [];
  const tableCalls = useMemo(
    () =>
      calls.map((c, idx) => ({
        ...c,
        _rowKey: c.id ? String(c.id) : `${c.callerNumber || c.phoneNumber}-${idx}`,
      })),
    [calls],
  );
  const recordingsCount = calls.filter((c) => !!c.recordingUrl).length;
  const mobileCalls = calls.slice((mobilePage - 1) * 10, mobilePage * 10);

  const applyPreset = (daysBack: number) => {
    const end = dayjs();
    const start =
      daysBack === 0
        ? dayjs()
        : daysBack === 30
          ? dayjs().startOf("month")
          : dayjs().subtract(daysBack, "day");
    setRange([start, end]);
    fetchData(start, end);
  };

  return (
    <VoiceAdminLayout activeKey={direction}>
      {/* Executive Page Header */}
      <div
        className={`relative overflow-hidden rounded-xl p-5 sm:p-6 mb-4 sm:mb-6 border shadow-md text-white ${
          isInbound
            ? "bg-gradient-to-r from-[#0f172a] via-[#0f2e2b] to-[#065f46] border-emerald-900/50"
            : "bg-gradient-to-r from-[#0f172a] via-[#172554] to-[#1e3a8a] border-blue-900/50"
        }`}
      >
        <div
          className={`pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full blur-3xl ${
            isInbound ? "bg-emerald-400/15" : "bg-blue-400/15"
          }`}
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div
              className={`p-3 rounded-xl shrink-0 text-white shadow-sm border border-white/15 ${
                isInbound ? "bg-emerald-500/25" : "bg-blue-500/25"
              }`}
            >
              <HeaderIcon className="text-xl text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-xl font-semibold text-white tracking-tight">
                  {isInbound ? "Inbound Support Calls" : "Outbound AI Calls"}
                </h2>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                    isInbound
                      ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/30"
                      : "bg-blue-500/25 text-sky-200 border-sky-400/30"
                  }`}
                >
                  {isInbound ? "Customer Initiated" : "AI Initiated"}
                </span>
              </div>
              <p className="text-slate-200/85 text-xs mt-1">
                {isInbound
                  ? "Monitor incoming customer conversations, AI summaries, and voice recordings"
                  : "Track automated outbound calls, campaign purposes, and customer responses"}
                {data?.startDate && data?.endDate
                  ? ` · ${data.startDate} to ${data.endDate}`
                  : ""}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="text-center rounded-xl px-4 sm:px-5 py-2.5 sm:min-w-[115px] bg-white/10 backdrop-blur-md border border-white/15">
              <div className="text-xl sm:text-2xl font-bold text-white tabular-nums">
                {data?.totalCalls ?? 0}
              </div>
              <div className="text-slate-200 text-[11px] font-medium mt-0.5">
                Total Calls
              </div>
            </div>
            <div className="text-center bg-white/10 backdrop-blur-md border border-white/15 rounded-xl px-4 sm:px-5 py-2.5 sm:min-w-[115px]">
              <div className="text-xl sm:text-2xl font-bold text-emerald-300 tabular-nums">
                {recordingsCount}
              </div>
              <div className="text-slate-200 text-[11px] font-medium mt-0.5">
                With Audio
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-3 sm:p-4 mb-4 sm:mb-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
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
            className={`w-full sm:w-auto !rounded-lg !border-none !font-semibold shadow-xs ${
              isInbound
                ? "!bg-emerald-600 hover:!bg-emerald-700"
                : "!bg-blue-600 hover:!bg-blue-700"
            }`}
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
            { label: "This Month", days: 30 },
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

      {/* Desktop / Tablet Table */}
      <div className="hidden md:block bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden voice-scroll-light">
        <Table
          rowKey="_rowKey"
          loading={loading}
          columns={columns}
          dataSource={tableCalls}
          pagination={{ pageSize: 10, className: "!px-4 !py-3 !m-0 border-t border-slate-100" }}
          scroll={{ x: 1165 }}
          className="[&_.ant-table-thead_th]:!bg-[#eff4ff] [&_.ant-table-thead_th]:!text-[#1e3a8a] [&_.ant-table-thead_th]:!text-[11px] [&_.ant-table-thead_th]:!uppercase [&_.ant-table-thead_th]:!tracking-wider [&_.ant-table-thead_th]:!font-semibold [&_.ant-table-thead_th]:!border-b [&_.ant-table-thead_th]:!border-blue-100 [&_.ant-table-tbody_td]:!text-slate-700 [&_.ant-table-tbody_td]:!border-b [&_.ant-table-tbody_td]:!border-slate-100 [&_.ant-table-tbody_tr:nth-child(even)_td]:!bg-slate-50/40 [&_.ant-table-tbody_tr:hover_td]:!bg-blue-50/60"
        />
      </div>

      {/* Mobile Card List */}
      <div className="md:hidden">
        <Spin spinning={loading}>
          {calls.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-8 shadow-sm">
              <Empty description="No calls found for this date range" />
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {mobileCalls.map((record, idx) => {
                const num = record.phoneNumber || record.callerNumber;
                const purpose =
                  record.callPurpose || record.purpose || record.callScenario;
                const summary = record.callSummary || record.summary;
                const time = record.timestamp || record.date;
                return (
                  <div
                    key={record.id || `${num}-${idx}`}
                    className="bg-white rounded-xl border border-slate-200 shadow-xs hover:border-blue-300 transition-colors p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 text-sm break-all">
                          {num || "—"}
                        </div>
                        <div className="text-slate-400 text-xs mt-0.5">
                          {time ? dayjs(time).format("DD MMM YYYY, hh:mm A") : "—"}
                        </div>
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

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center whitespace-nowrap text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${
                          record.platform
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : "bg-slate-50 text-slate-500 border-slate-200"
                        }`}
                      >
                        {formatPlatform(record.platform)}
                      </span>
                      {record.recordingUrl && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                          <RiHeadphoneLine /> Audio
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-700">
                      <span className="font-medium text-slate-500">Purpose: </span>
                      <span className="break-words">{purpose || "General Inquiry"}</span>
                    </div>

                    {summary && (
                      <div className="text-xs text-slate-600 line-clamp-3 break-words bg-slate-50 rounded-md p-2 border border-slate-100">
                        {summary}
                      </div>
                    )}
                  </div>
                );
              })}

              {calls.length > 10 && (
                <div className="flex justify-center pt-2">
                  <Pagination
                    size="small"
                    current={mobilePage}
                    total={calls.length}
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
                callerNumber: selected.callerNumber || selected.phoneNumber || "",
                phoneNumber: selected.phoneNumber || selected.callerNumber || "",
                platform: selected.platform,
                callDirection: selected.callDirection,
                callScenario: selected.callScenario,
                purpose: selected.callPurpose || selected.purpose,
                summary: selected.callSummary || selected.summary,
                timestamp: selected.timestamp || selected.date,
                recordingUrl: selected.recordingUrl,
                nextFollowup: selected.nextFollowupAt || selected.nextFollowup,
                disposition: selected.disposition,
                customerSentiment: selected.customerSentiment,
              }
            : null
        }
        transcript={modalTranscript}
      />
    </VoiceAdminLayout>
  );
};

export default CallsListPage;
