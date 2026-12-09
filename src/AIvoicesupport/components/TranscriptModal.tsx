import React from "react";
import { Modal, Empty, Spin, Button } from "antd";
import {
  RiTimeLine,
  RiUserVoiceLine,
  RiRobot2Line,
  RiHeadphoneLine,
  RiExternalLinkLine,
  RiCalendarEventLine,
  RiEmotionHappyLine,
  RiCheckDoubleLine,
  RiCloseLine,
} from "react-icons/ri";
import dayjs from "dayjs";
import { PLATFORM_LABELS, type Platform, type TranscriptMessage } from "../types";
import { normalizeTranscript } from "../transcript";
import "../voiceAdmin.css";

export interface CallMeta {
  callerNumber?: string | null;
  phoneNumber?: string | null;
  platform?: string | null;
  callDirection?: string | null;
  callScenario?: string | null;
  purpose?: string | null;
  summary?: string | null;
  timestamp?: string | null;
  date?: string | null;
  recordingUrl?: string | null;
  disposition?: string | null;
  customerSentiment?: string | null;
  nextFollowup?: string | null;
  nextFollowupAt?: string | null;
  promisedPaymentDate?: string | null;
  talkDurationSeconds?: number | null;
}

interface TranscriptModalProps {
  open: boolean;
  onClose: () => void;
  meta: CallMeta | null;
  transcript: TranscriptMessage[] | string | any[] | null | undefined;
  loading?: boolean;
}

export { normalizeTranscript } from "../transcript";

const TranscriptModal: React.FC<TranscriptModalProps> = ({
  open,
  onClose,
  meta,
  transcript,
  loading,
}) => {
  const turns = React.useMemo(
    () => normalizeTranscript(transcript),
    [transcript],
  );

  const displayTime = meta?.timestamp || meta?.date;
  const displayNumber = meta?.callerNumber || meta?.phoneNumber || "Call Details";
  const nextFollowup =
    meta?.nextFollowupAt || meta?.nextFollowup || meta?.promisedPaymentDate;

  return (
    <Modal
      title={
        <div className="flex items-center justify-between gap-3 min-w-0 pr-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shadow-xs shrink-0 text-white">
              <RiUserVoiceLine className="text-lg text-sky-300" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-white font-semibold text-sm sm:text-base break-words leading-tight">
                  {displayNumber}
                </span>
                {meta?.callDirection && (
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                      meta.callDirection === "INBOUND"
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/30"
                        : "bg-blue-500/25 text-sky-200 border-sky-400/30"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        meta.callDirection === "INBOUND"
                          ? "bg-emerald-400"
                          : "bg-sky-300"
                      }`}
                    />
                    {meta.callDirection}
                  </span>
                )}
              </div>
              {displayTime && (
                <span className="text-xs font-normal text-blue-100/75 block mt-0.5">
                  {dayjs(displayTime).format("DD MMM YYYY, hh:mm A")}
                </span>
              )}
            </div>
          </div>
        </div>
      }
      closeIcon={<RiCloseLine className="text-slate-300 hover:text-white text-xl" />}
      open={open}
      onCancel={onClose}
      footer={null}
      width={1060}
      centered
      destroyOnClose
      className="!max-w-[calc(100vw-24px)] my-3"
      classNames={{
        content:
          "!flex !flex-col !max-h-[calc(100vh-24px)] supports-[height:100dvh]:!max-h-[calc(100dvh-24px)] lg:!h-[min(680px,calc(100vh-32px))] lg:supports-[height:100dvh]:!h-[min(680px,calc(100dvh-32px))] !p-0 !overflow-hidden",
        header:
          "!shrink-0 !px-4 sm:!px-6 !py-3.5 sm:!py-4 !m-0 !bg-gradient-to-r !from-[#0f172a] !via-[#172554] !to-[#1e3a8a] !border-b !border-blue-900/60",
        body: "!flex-1 !min-h-0 !overflow-y-auto lg:!overflow-hidden !p-4 sm:!p-5 !bg-[#eef2f7] voice-scroll-light",
      }}
      styles={{
        content: { borderRadius: 14 },
      }}
    >
      <div className="flex flex-col lg:flex-row gap-4 sm:gap-5 items-stretch lg:h-full lg:min-h-0">
        {/* Left column: recording + metadata + purpose + summary */}
        <div className="w-full lg:w-[375px] shrink-0 flex flex-col gap-3 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:pr-1 voice-scroll-light">
            {meta?.recordingUrl ? (
              <div className="bg-gradient-to-br from-blue-50/80 via-white to-indigo-50/40 border border-blue-200/80 rounded-xl p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <RiHeadphoneLine className="text-base" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-slate-900 block leading-tight">
                        Call Audio Recording
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Stream or download call audio
                      </span>
                    </div>
                  </div>
                  <Button
                    type="link"
                    size="small"
                    icon={<RiExternalLinkLine />}
                    href={meta.recordingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="!text-xs !text-blue-700 hover:!text-blue-800 !px-2.5 !py-1 !h-auto !rounded-md !bg-blue-50 border !border-blue-200 font-medium"
                  >
                    Open Audio
                  </Button>
                </div>
                <audio
                  controls
                  src={meta.recordingUrl}
                  className="w-full"
                  style={{ width: "100%", height: 36 }}
                />
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex items-center gap-3 text-slate-500 text-xs">
                <RiHeadphoneLine className="text-slate-400 text-lg shrink-0" />
                <span>No recording file attached for this call.</span>
              </div>
            )}

            {meta && (
              <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3.5">
                <div className="flex flex-wrap gap-1.5">
                  {meta.platform && (
                    <span className="inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                      {PLATFORM_LABELS[meta.platform.toUpperCase() as Platform] || meta.platform}
                    </span>
                  )}

                  {displayTime && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-50 text-slate-600 border border-slate-200">
                      <RiTimeLine className="text-xs text-slate-400" />
                      {dayjs(displayTime).format("DD MMM YYYY, hh:mm A")}
                    </span>
                  )}

                  {meta.customerSentiment && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200">
                      <RiEmotionHappyLine className="text-xs text-amber-600" />
                      Sentiment: {meta.customerSentiment}
                    </span>
                  )}

                  {meta.disposition && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <RiCheckDoubleLine className="text-xs text-emerald-600" />
                      {meta.disposition.replace(/_/g, " ")}
                    </span>
                  )}
                </div>

                {meta.purpose && (
                  <div className="rounded-lg border border-slate-200 border-l-[3px] border-l-blue-600 bg-slate-50/80 p-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5">
                      Call Purpose
                    </div>
                    <div className="text-sm font-medium text-slate-800 leading-snug">
                      {meta.purpose}
                    </div>
                  </div>
                )}

                <div className="rounded-lg border border-blue-200/70 bg-gradient-to-br from-blue-50/40 via-white to-white p-3.5 shadow-xs">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                      AI Executive Summary
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                  </div>
                  <div className="text-xs sm:text-[13px] leading-relaxed text-slate-700">
                    {meta.summary || "Summary generation in progress or not available."}
                  </div>
                </div>

                {nextFollowup && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 flex items-start gap-2.5">
                    <RiCalendarEventLine className="text-emerald-600 text-base mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-emerald-900">
                        Next Follow-up / Promised Date
                      </div>
                      <div className="text-xs text-emerald-800 mt-0.5">
                        {dayjs(nextFollowup).format("DD MMM YYYY, hh:mm A")}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right column: conversation */}
          <div className="flex-1 min-w-0 w-full flex flex-col bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden lg:h-full lg:min-h-0">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 bg-gradient-to-r from-[#eff4ff] via-slate-50 to-white shrink-0">
              <div className="flex items-center gap-2">
                <RiRobot2Line className="text-blue-600 text-base" />
                <span className="text-xs font-semibold text-slate-800 uppercase tracking-wider">
                  Transcript ({turns.length} turns)
                </span>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-400" /> AI Agent
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-600" /> Caller
                </span>
              </div>
            </div>

            <div className="max-h-[48vh] lg:max-h-none lg:flex-1 lg:min-h-0 overflow-y-auto bg-[#f8fafc] p-3.5 sm:p-4 voice-scroll-light">
              <Spin spinning={!!loading}>
                {turns.length === 0 ? (
                  <div className="h-full flex items-center justify-center py-10">
                    <Empty
                      description={
                        meta?.summary
                          ? "Conversation turns not itemized; see executive summary on the left."
                          : "No transcript available yet for this call"
                      }
                    />
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {turns.map((msg, idx) => {
                      const isAI = msg.speaker === "AI";
                      return (
                        <div
                          key={idx}
                          className={`flex ${isAI ? "justify-start" : "justify-end"}`}
                        >
                          <div
                            className={`max-w-[92%] sm:max-w-[85%] px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl border shadow-xs transition-shadow hover:shadow-sm [overflow-wrap:anywhere] ${
                              isAI
                                ? "bg-white border-slate-200/90 text-slate-800 rounded-tl-xs"
                                : "bg-gradient-to-br from-[#eff6ff] to-[#e0ecff]/60 border-blue-200 text-slate-900 rounded-tr-xs"
                            }`}
                          >
                            <div
                              className={`text-[11px] font-semibold mb-1.5 flex items-center gap-2 flex-wrap ${
                                isAI ? "text-slate-700" : "text-blue-800"
                              }`}
                            >
                              {isAI ? (
                                <>
                                  <span className="w-5 h-5 rounded-full bg-slate-900 text-sky-300 flex items-center justify-center shrink-0">
                                    <RiRobot2Line className="text-[11px]" />
                                  </span>
                                  <span>AI Assistant (Radha Krishna / Priya)</span>
                                </>
                              ) : (
                                <>
                                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                                    <RiUserVoiceLine className="text-[11px]" />
                                  </span>
                                  <span>Caller / User</span>
                                </>
                              )}
                              <span className="font-normal ml-auto text-[10px] text-slate-400 tabular-nums">
                                Turn #{idx + 1}
                              </span>
                            </div>
                            <div className="text-xs sm:text-[13.5px] leading-relaxed text-slate-800 whitespace-pre-wrap">
                              {msg.text}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Spin>
            </div>
          </div>
        </div>
    </Modal>
  );
};

export default TranscriptModal;
