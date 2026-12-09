import React, { useMemo, useRef, useState } from "react";
import { Input, Button, message, Spin, Table, Pagination } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  RiSearchLine,
  RiHistoryLine,
  RiPlayCircleLine,
  RiHeadphoneLine,
} from "react-icons/ri";
import dayjs from "dayjs";
import { getCallHistory } from "./api";
import { getTranscriptForCall } from "./transcript";
import { PLATFORM_LABELS, type CallHistoryItem, type Platform } from "./types";
import TranscriptModal, { CallMeta } from "./components/TranscriptModal";
import VoiceAdminLayout from "./components/VoiceAdminLayout";

const formatPlatform = (value?: string | null): string => {
  const key = (value || "TVRADHAKRISHNA").toUpperCase() as Platform;
  return PLATFORM_LABELS[key] || value || "TV Radha Krishna";
};

const normalizeCallerNumber = (raw: string): string => {
  let digits = raw.trim().replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(-10);
  }
  if (!digits.startsWith("0")) {
    digits = `0${digits}`;
  }
  return digits;
};

const CallHistory: React.FC = () => {
  const [number, setNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<CallHistoryItem[] | null>(null);
  const [searched, setSearched] = useState(false);
  const [searchedNumber, setSearchedNumber] = useState("");
  const [mobilePage, setMobilePage] = useState(1);

  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [transcriptLoading, setTranscriptLoading] = useState(false);
  const [modalMeta, setModalMeta] = useState<CallMeta | null>(null);
  const [modalTranscript, setModalTranscript] = useState<any>(null);
  const transcriptRequest = useRef(0);

  const handleSearch = async () => {
    if (!number.trim()) {
      message.warning("Enter a caller number to search.");
      return;
    }
    const normalized = normalizeCallerNumber(number);
    setNumber(normalized);
    setLoading(true);
    setSearched(true);
    setSearchedNumber(normalized);
    try {
      const res = await getCallHistory(normalized);
      setHistory(res);
      setMobilePage(1);
    } catch (err) {
      message.error("Failed to load call history.");
      setHistory([]);
    } finally {
      setLoading(false);
    }
  };

  const handleViewCall = async (record: CallHistoryItem) => {
    const requestId = ++transcriptRequest.current;
    const meta: CallMeta = {
      callerNumber: record.callerNumber,
      phoneNumber: record.phoneNumber || record.callerNumber,
      platform: record.platform || "TVRADHAKRISHNA",
      callDirection: record.callDirection,
      callScenario: record.callScenario,
      purpose: record.purpose || record.callPurpose || record.callScenario,
      summary: record.summary || record.callSummary,
      timestamp: record.date || record.timestamp,
      date: record.date,
      recordingUrl: record.recordingUrl,
      disposition: record.disposition,
      customerSentiment: record.customerSentiment,
      nextFollowup: record.nextFollowupAt || record.nextFollowup,
      promisedPaymentDate: record.promisedPaymentDate,
    };
    setModalMeta(meta);
    setTranscriptOpen(true);
    setModalTranscript(null);
    setTranscriptLoading(true);
    try {
      const turns = await getTranscriptForCall(record);
      if (requestId === transcriptRequest.current) setModalTranscript(turns);
    } catch {
      if (requestId === transcriptRequest.current) setModalTranscript([]);
    } finally {
      if (requestId === transcriptRequest.current) setTranscriptLoading(false);
    }
  };

  const handleCloseModal = () => {
    transcriptRequest.current += 1;
    setTranscriptOpen(false);
    setModalMeta(null);
    setModalTranscript(null);
    setTranscriptLoading(false);
  };

  const columns: ColumnsType<CallHistoryItem & { _rowKey?: string }> = [
    {
      title: "Direction",
      dataIndex: "callDirection",
      key: "callDirection",
      width: 115,
      render: (v) => (
        <span
          className={`inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-md text-[11px] font-semibold border ${
            v === "INBOUND"
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-blue-50 text-blue-700 border-blue-200"
          }`}
        >
          {v}
        </span>
      ),
    },
    {
      title: "Date & Time",
      dataIndex: "date",
      key: "date",
      width: 170,
      render: (v) => (
        <span className="text-slate-600 text-xs whitespace-nowrap">
          {v ? dayjs(v).format("DD MMM YYYY, hh:mm A") : "—"}
        </span>
      ),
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
      key: "purpose",
      width: 190,
      render: (_, record) => {
        const p = record.purpose || record.callPurpose || record.callScenario;
        return <span className="text-slate-700 text-xs">{p || "General Inquiry"}</span>;
      },
    },
    {
      title: "Summary",
      key: "summary",
      width: 230,
      ellipsis: true,
      render: (_, record) => {
        const s = record.summary || record.callSummary;
        return <span className="text-slate-600 text-xs">{s || "—"}</span>;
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
      title: "Actions",
      key: "actions",
      width: 100,
      render: (_, record) => (
        <Button
          size="small"
          icon={<RiPlayCircleLine />}
          onClick={() => handleViewCall(record)}
          className="!rounded-lg !border-blue-200 !bg-blue-50/70 !text-blue-700 hover:!bg-blue-600 hover:!text-white hover:!border-blue-600 !font-medium !transition-colors"
        >
          View
        </Button>
      ),
    },
  ];

  const historyList = history || [];
  const tableHistory = useMemo(
    () =>
      historyList.map((record, idx) => ({
        ...record,
        _rowKey: `${record.callerNumber}-${record.date || record.timestamp}-${idx}`,
      })),
    [historyList],
  );
  const inboundCount = historyList.filter(
    (c) => c.callDirection === "INBOUND",
  ).length;
  const outboundCount = historyList.length - inboundCount;
  const audioCount = historyList.filter((c) => !!c.recordingUrl).length;
  const mobileHistory = historyList.slice((mobilePage - 1) * 10, mobilePage * 10);

  return (
    <VoiceAdminLayout activeKey="history">
      {/* Executive Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#0f172a] via-[#172554] to-[#0369a1] rounded-xl p-5 sm:p-6 mb-4 sm:mb-6 border border-blue-900/50 shadow-md text-white">
        <div className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-sky-400/15 blur-3xl" />
        <div className="relative flex items-start sm:items-center gap-3.5">
          <div className="p-3 bg-white/10 border border-white/15 text-sky-300 rounded-xl shrink-0">
            <RiHistoryLine className="text-xl" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-semibold text-white tracking-tight">
              Caller History &amp; Recordings
            </h2>
            <p className="text-blue-100/80 text-xs mt-1 leading-relaxed">
              Search any phone number to inspect complete call timelines, AI summaries, voice recordings, and full transcripts
            </p>
          </div>
        </div>
      </div>

      {!searched ? (
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-sky-500 to-indigo-600" />
          <div className="p-6 sm:p-14 text-center">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-50 to-sky-100 border border-blue-200 flex items-center justify-center mx-auto mb-4 shadow-xs">
              <RiSearchLine className="text-2xl text-blue-600" />
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-slate-900 mb-1">
              Look up a caller's complete history
            </h3>
            <p className="text-slate-500 text-xs sm:text-sm mb-6 max-w-md mx-auto">
              Enter a 10-digit mobile number or caller ID to review every inbound and outbound call.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto">
              <Input
                size="large"
                placeholder="e.g. 9849257032 or 09849257032"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                onPressEnter={handleSearch}
                prefix={<RiSearchLine className="text-gray-400" />}
                className="rounded-lg min-w-0 flex-1"
              />
              <Button
                type="primary"
                size="large"
                onClick={handleSearch}
                loading={loading}
                className="w-full sm:w-auto !rounded-lg !bg-blue-600 hover:!bg-blue-700 !border-none !font-semibold shadow-xs"
              >
                Search History
              </Button>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-500">
              <span className="text-slate-400">Accepted formats:</span>
              <span className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200">
                9849257032
              </span>
              <span className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200">
                09849257032
              </span>
              <span className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200">
                919849257032
              </span>
            </div>
          </div>
        </div>
      ) : (
        <Spin spinning={loading}>
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-200 bg-gradient-to-r from-[#eff4ff] via-slate-50 to-white flex flex-col gap-3">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-semibold text-slate-900 break-words">
                    Call Timeline for {searchedNumber}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-white text-slate-700 border border-slate-200">
                      {historyList.length} Total
                    </span>
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {inboundCount} Inbound
                    </span>
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                      {outboundCount} Outbound
                    </span>
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                      {audioCount} Recordings
                    </span>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto md:max-w-sm">
                  <Input
                    placeholder="Search another number..."
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                    onPressEnter={handleSearch}
                    prefix={<RiSearchLine className="text-gray-400" />}
                    className="rounded-lg min-w-0 flex-1"
                  />
                  <Button
                    type="primary"
                    onClick={handleSearch}
                    loading={loading}
                    className="w-full sm:w-auto !rounded-lg !bg-blue-600 hover:!bg-blue-700 !border-none !font-semibold shadow-xs"
                  >
                    Search
                  </Button>
                </div>
              </div>
            </div>

            {/* Desktop / Tablet Table */}
            <div className="hidden md:block voice-scroll-light">
              <Table
                rowKey="_rowKey"
                columns={columns}
                dataSource={tableHistory}
                pagination={{ pageSize: 10, className: "!px-4 !py-3 !m-0 border-t border-slate-100" }}
                scroll={{ x: 1085 }}
                locale={{
                  emptyText: (
                    <div className="p-6 text-center text-slate-400 text-sm">
                      No history found for this number
                    </div>
                  ),
                }}
                className="[&_.ant-table-thead_th]:!bg-[#eff4ff] [&_.ant-table-thead_th]:!text-[#1e3a8a] [&_.ant-table-thead_th]:!text-[11px] [&_.ant-table-thead_th]:!uppercase [&_.ant-table-thead_th]:!tracking-wider [&_.ant-table-thead_th]:!font-semibold [&_.ant-table-thead_th]:!border-b [&_.ant-table-thead_th]:!border-blue-100 [&_.ant-table-tbody_td]:!text-slate-700 [&_.ant-table-tbody_td]:!border-b [&_.ant-table-tbody_td]:!border-slate-100 [&_.ant-table-tbody_tr:nth-child(even)_td]:!bg-slate-50/40 [&_.ant-table-tbody_tr:hover_td]:!bg-blue-50/60"
              />
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden p-3 space-y-3">
              {historyList.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-sm">
                  No history found for this number
                </div>
              ) : (
                <>
                  {mobileHistory.map((record, idx) => {
                    const t = record.date || record.timestamp;
                    const purpose =
                      record.purpose || record.callPurpose || record.callScenario;
                    const summary = record.summary || record.callSummary;
                    return (
                      <div
                        key={`${record.callerNumber}-${t}-${idx}`}
                        className="rounded-xl border border-slate-200 shadow-xs hover:border-blue-300 transition-colors p-3.5 space-y-2.5 bg-white"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md font-semibold text-[11px] border ${
                                record.callDirection === "INBOUND"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-blue-50 text-blue-700 border-blue-200"
                              }`}
                            >
                              {record.callDirection}
                            </span>
                            <span className="text-slate-500 text-xs">
                              {t ? dayjs(t).format("DD MMM YYYY, hh:mm A") : "—"}
                            </span>
                          </div>
                          <Button
                            size="small"
                            icon={<RiPlayCircleLine />}
                            onClick={() => handleViewCall(record)}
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

                  {historyList.length > 10 && (
                    <div className="flex justify-center pt-1">
                      <Pagination
                        size="small"
                        current={mobilePage}
                        total={historyList.length}
                        pageSize={10}
                        onChange={setMobilePage}
                        showSizeChanger={false}
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </Spin>
      )}

      <TranscriptModal
        open={transcriptOpen}
        onClose={handleCloseModal}
        loading={transcriptLoading}
        meta={modalMeta}
        transcript={modalTranscript}
      />
    </VoiceAdminLayout>
  );
};

export default CallHistory;
