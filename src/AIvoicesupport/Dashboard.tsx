import React, { useEffect, useRef, useState, useMemo } from "react";
import { Spin, Card, Tag, Empty, Row, Col, Statistic } from "antd";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import {
  RiPhoneLine,
  RiPhoneFindLine,
  RiPulseLine,
  RiBarChartLine,
  RiPieChartLine,
  RiListCheck2,
  RiHeadphoneLine,
  RiArrowRightUpLine,
  RiSparklingLine,
} from "react-icons/ri";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
} from "recharts";
import { getInboundCalls, getOutboundCalls } from "./api";
import type { CallsResponse } from "./types";
import { PLATFORMS, PLATFORM_LABELS } from "./types";
import VoiceAdminLayout from "./components/VoiceAdminLayout";
import TranscriptModal from "./components/TranscriptModal";
import { getTranscriptForCall } from "./transcript";

const API_DATE_FORMAT = "DD-MM-YYYY";
const CALL_DIRECTION_COLORS = {
  INBOUND: "#059669",
  OUTBOUND: "#2563eb",
  EMPTY: "#e2e8f0",
} as const;

const PLATFORM_DOT_COLORS: Record<string, string> = {
  TVRADHAKRISHNA: "bg-gradient-to-br from-purple-500 to-indigo-600",
  OXYLOANS: "bg-gradient-to-br from-blue-400 to-blue-600",
  ASKOXY: "bg-gradient-to-br from-violet-400 to-purple-600",
  OXYGOLD: "bg-gradient-to-br from-amber-400 to-amber-600",
  OXYBRICK: "bg-gradient-to-br from-orange-400 to-orange-600",
  OXYFINSERV: "bg-gradient-to-br from-teal-400 to-teal-600",
  OXYJOURNEYS: "bg-gradient-to-br from-rose-400 to-rose-600",
  STUDYABROAD: "bg-gradient-to-br from-cyan-400 to-cyan-600",
  OXYBFSAI: "bg-gradient-to-br from-pink-400 to-pink-600",
  OXYGLOBAL: "bg-gradient-to-br from-emerald-400 to-emerald-600",
  DEFAULT: "bg-gradient-to-br from-slate-400 to-slate-600",
};

type CallLike = {
  timestamp?: string;
  date?: string;
  callDirection?: string;
  callPurpose?: string;
  callSummary?: string;
  purpose?: string;
  summary?: string;
  platform?: string | null;
  recordingUrl?: string;
};

/** Custom dark glass tooltip shared across all Recharts visualizations. */
const ChartTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
    dataKey?: string;
  }>;
  label?: string;
}> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl bg-slate-900/95 backdrop-blur-md text-white px-3.5 py-2.5 shadow-xl border border-white/10 text-xs">
      {label && (
        <div className="font-semibold text-amber-300 mb-1.5 pb-1 border-b border-white/10">
          {label}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || "#e8c675" }}
              />
              {entry.name}
            </span>
            <span className="font-bold text-white tabular-nums">
              {entry.value ?? 0}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

/** Group calls into hourly buckets trimmed around active hours. */
function useCombinedHourlyData(calls: CallLike[]) {
  return useMemo(() => {
    const counts = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      label: dayjs().hour(hour).minute(0).format("hA"),
      inbound: 0,
      outbound: 0,
      total: 0,
    }));
    calls.forEach((c) => {
      const time = c.timestamp || c.date;
      if (time) {
        const h = dayjs(time).hour();
        if (c.callDirection === "INBOUND") counts[h].inbound += 1;
        else counts[h].outbound += 1;
        counts[h].total += 1;
      }
    });
    const active = counts.filter((b) => b.total > 0);
    const startHour = active.length ? Math.max(0, active[0].hour - 1) : 8;
    const endHour = active.length
      ? Math.min(23, active[active.length - 1].hour + 1)
      : 20;
    return counts.slice(startHour, endHour + 1);
  }, [calls]);
}

function useDirectionHourlyData(calls: CallLike[]) {
  return useMemo(() => {
    const counts = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      label: dayjs().hour(hour).minute(0).format("hA"),
      calls: 0,
    }));
    calls.forEach((c) => {
      const time = c.timestamp || c.date;
      if (time) {
        counts[dayjs(time).hour()].calls += 1;
      }
    });
    const active = counts.filter((b) => b.calls > 0);
    const startHour = active.length ? Math.max(0, active[0].hour - 1) : 8;
    const endHour = active.length
      ? Math.min(23, active[active.length - 1].hour + 1)
      : 20;
    return counts.slice(startHour, endHour + 1);
  }, [calls]);
}

/** Combined hourly trend with Area / Bar view toggle powered by Recharts. */
const CombinedHourlyChart: React.FC<{
  calls: CallLike[];
  chartType: "area" | "bar";
}> = ({ calls, chartType }) => {
  const data = useCombinedHourlyData(calls);

  if (calls.length === 0) {
    return (
      <div className="py-12">
        <Empty description="No calls recorded yet today" />
      </div>
    );
  }

  return (
    <div className="px-2 sm:px-4 pb-4 pt-3">
      <div className="w-full h-[230px] sm:h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === "area" ? (
            <AreaChart
              data={data}
              margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient id="inboundAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="outboundAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
                minTickGap={16}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
              />
              <RechartsTooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey="inbound"
                name="Inbound"
                stroke="#059669"
                strokeWidth={2.25}
                fillOpacity={1}
                fill="url(#inboundAreaGrad)"
                activeDot={{ r: 5, strokeWidth: 0 }}
              />
              <Area
                type="monotone"
                dataKey="outbound"
                name="Outbound"
                stroke="#2563eb"
                strokeWidth={2.25}
                fillOpacity={1}
                fill="url(#outboundAreaGrad)"
                activeDot={{ r: 5, strokeWidth: 0 }}
              />
            </AreaChart>
          ) : (
            <BarChart
              data={data}
              margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
                minTickGap={16}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
              />
              <RechartsTooltip
                content={<ChartTooltip />}
                cursor={{ fill: "rgba(241, 245, 249, 0.7)" }}
              />
              <Bar
                dataKey="inbound"
                name="Inbound"
                stackId="calls"
                fill="#059669"
                radius={[0, 0, 4, 4]}
                maxBarSize={28}
              />
              <Bar
                dataKey="outbound"
                name="Outbound"
                stackId="calls"
                fill="#2563eb"
                radius={[5, 5, 0, 0]}
                maxBarSize={28}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-2 mt-2 text-xs text-slate-500">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 font-medium text-slate-700">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Inbound
          </span>
          <span className="flex items-center gap-1.5 font-medium text-slate-700">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Outbound
          </span>
        </div>
        <span className="text-[11px] text-slate-400">
          Hover or tap points for hourly totals
        </span>
      </div>
    </div>
  );
};

/** Single-direction Recharts BarChart for Inbound or Outbound hourly activity. */
const HourlyBarChart: React.FC<{
  calls: CallLike[];
  gradientId: string;
  colorStart: string;
  colorEnd: string;
  seriesName: string;
}> = ({ calls, gradientId, colorStart, colorEnd, seriesName }) => {
  const data = useDirectionHourlyData(calls);

  if (calls.length === 0) {
    return (
      <div className="py-10">
        <Empty description="No calls recorded yet today" />
      </div>
    );
  }

  return (
    <div className="px-2 sm:px-4 pb-4 pt-3">
      <div className="w-full h-[180px] sm:h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 8, right: 10, left: -14, bottom: 0 }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={colorStart} stopOpacity={0.95} />
                <stop offset="100%" stopColor={colorEnd} stopOpacity={0.7} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e2e8f0"
            />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: "#64748b" }}
              axisLine={false}
              tickLine={false}
              minTickGap={14}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 10, fill: "#94a3b8" }}
              axisLine={false}
              tickLine={false}
            />
            <RechartsTooltip
              content={<ChartTooltip />}
              cursor={{ fill: "rgba(241, 245, 249, 0.7)" }}
            />
            <Bar
              dataKey="calls"
              name={seriesName}
              fill={`url(#${gradientId})`}
              radius={[6, 6, 0, 0]}
              maxBarSize={26}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

/** Interactive Recharts Donut showing inbound/outbound ratio for today. */
const DirectionDonut: React.FC<{ inbound: number; outbound: number }> = ({
  inbound,
  outbound,
}) => {
  const total = inbound + outbound;
  const chartData =
    total > 0
      ? [
          {
            name: "Inbound",
            value: inbound,
            color: CALL_DIRECTION_COLORS.INBOUND,
          },
          {
            name: "Outbound",
            value: outbound,
            color: CALL_DIRECTION_COLORS.OUTBOUND,
          },
        ]
      : [{ name: "No Calls", value: 1, color: CALL_DIRECTION_COLORS.EMPTY }];

  return (
    <div className="relative w-[176px] h-[176px] shrink-0 mx-auto">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={52}
            outerRadius={74}
            paddingAngle={total > 0 && inbound > 0 && outbound > 0 ? 4 : 0}
            cornerRadius={total > 0 ? 6 : 0}
            stroke="none"
          >
            {chartData.map((entry, idx) => (
              <Cell key={idx} fill={entry.color} />
            ))}
          </Pie>
          {total > 0 && <RechartsTooltip content={<ChartTooltip />} />}
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-2xl font-bold text-slate-900 leading-tight tabular-nums">
          {total}
        </div>
        <div className="text-[11px] font-medium text-slate-500">
          Calls Today
        </div>
      </div>
    </div>
  );
};

/** Ranked horizontal progress bars with percentage share for top call reasons. */
const TopPurposesList: React.FC<{
  calls: CallLike[];
  barGradient: string;
  badgeClasses: string;
  topRankBg: string;
}> = ({ calls, barGradient, badgeClasses, topRankBg }) => {
  const ranked = useMemo(() => {
    const tally = new Map<string, number>();
    calls.forEach((c) => {
      const label = (
        c.callPurpose ||
        c.purpose ||
        c.callSummary ||
        c.summary ||
        "General Inquiry"
      ).trim();
      tally.set(label, (tally.get(label) ?? 0) + 1);
    });
    return Array.from(tally.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [calls]);

  if (ranked.length === 0) {
    return (
      <div className="py-8">
        <Empty description="No call reasons logged yet today" />
      </div>
    );
  }

  const max = ranked[0][1];
  const total = calls.length || 1;

  return (
    <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-3 space-y-3">
      {ranked.map(([label, count], idx) => {
        const sharePct = Math.round((count / total) * 100);
        return (
          <div
            key={label}
            className="rounded-lg p-2 -mx-2 hover:bg-slate-50/90 transition-colors"
          >
            <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-5 h-5 rounded-md font-bold text-[10px] flex items-center justify-center shrink-0 ${
                    idx === 0
                      ? `${topRankBg} text-white shadow-xs`
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {idx + 1}
                </span>
                <span className="text-slate-800 font-medium truncate">
                  {label}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {sharePct}%
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${badgeClasses}`}
                >
                  {count}
                </span>
              </div>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${barGradient} transition-all duration-300`}
                style={{ width: `${Math.max((count / max) * 100, 8)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

const SectionHeader: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  accent?: string;
  right?: React.ReactNode;
}> = ({ icon, title, subtitle, accent, right }) => (
  <div className="p-4 sm:p-5 pb-3 border-b border-slate-200/80 bg-gradient-to-r from-[#f8faff] via-white to-white flex flex-wrap items-center justify-between gap-2">
    <div className="flex items-center gap-2.5 min-w-0">
      <span
        className={`p-2 rounded-lg border shrink-0 ${accent || "bg-blue-50 text-blue-600 border-blue-200/70"}`}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <h3 className="text-sm sm:text-base font-semibold text-slate-900 leading-tight">
          {title}
        </h3>
        {subtitle && (
          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
            {subtitle}
          </p>
        )}
      </div>
    </div>
    {right}
  </div>
);

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [inbound, setInbound] = useState<CallsResponse | null>(null);
  const [outbound, setOutbound] = useState<CallsResponse | null>(null);
  const [error, setError] = useState(false);
  const [chartType, setChartType] = useState<"area" | "bar">("area");
  const [selectedCall, setSelectedCall] = useState<any | null>(null);
  const [modalTranscript, setModalTranscript] = useState<any>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const transcriptRequest = useRef(0);

  const handleSelectRecentCall = async (item: any) => {
    const requestId = ++transcriptRequest.current;
    setSelectedCall(item);
    setModalTranscript(null);
    setModalLoading(true);
    try {
      const turns = await getTranscriptForCall(item);
      if (requestId === transcriptRequest.current) setModalTranscript(turns);
    } catch {
      if (requestId === transcriptRequest.current) setModalTranscript([]);
    } finally {
      if (requestId === transcriptRequest.current) setModalLoading(false);
    }
  };

  const handleCloseModal = () => {
    transcriptRequest.current += 1;
    setSelectedCall(null);
    setModalTranscript(null);
    setModalLoading(false);
  };

  useEffect(() => {
    let isMounted = true;
    const today = dayjs().format(API_DATE_FORMAT);
    (async () => {
      setLoading(true);
      setError(false);
      const [inRes, outRes] = await Promise.allSettled([
        getInboundCalls(today, today),
        getOutboundCalls(today, today),
      ]);
      if (!isMounted) return;
      if (inRes.status === "fulfilled") setInbound(inRes.value);
      if (outRes.status === "fulfilled") setOutbound(outRes.value);
      if (inRes.status === "rejected" && outRes.status === "rejected")
        setError(true);
      setLoading(false);
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  const inboundCalls = inbound?.calls || [];
  const outboundCalls = outbound?.calls || [];
  const allCallsToday = useMemo(
    () => [...inboundCalls, ...outboundCalls],
    [inboundCalls, outboundCalls],
  );

  const recentCalls = useMemo(
    () =>
      [...allCallsToday]
        .sort(
          (a, b) =>
            dayjs(b.timestamp || b.date).valueOf() -
            dayjs(a.timestamp || a.date).valueOf(),
        )
        .slice(0, 6),
    [allCallsToday],
  );

  const platformCounts = useMemo(() => {
    const map = new Map<string, number>();
    allCallsToday.forEach((c) => {
      const p = (c.platform || "TVRADHAKRISHNA").toUpperCase();
      map.set(p, (map.get(p) ?? 0) + 1);
    });
    return map;
  }, [allCallsToday]);

  const peakHourLabel = useMemo(() => {
    if (allCallsToday.length === 0) return null;
    const counts = Array.from({ length: 24 }, () => 0);
    allCallsToday.forEach((c) => {
      const t = c.timestamp || c.date;
      if (t) counts[dayjs(t).hour()] += 1;
    });
    let bestHour = 0;
    let bestCount = 0;
    counts.forEach((cnt, h) => {
      if (cnt > bestCount) {
        bestCount = cnt;
        bestHour = h;
      }
    });
    return bestCount > 0
      ? `${dayjs().hour(bestHour).minute(0).format("hA")} (${bestCount})`
      : null;
  }, [allCallsToday]);

  const inboundTotal = inbound?.totalCalls ?? 0;
  const outboundTotal = outbound?.totalCalls ?? 0;
  const totalCallsToday = inboundTotal + outboundTotal;
  const recordingsToday = allCallsToday.filter((c) => !!c.recordingUrl).length;
  const inboundShare = totalCallsToday
    ? Math.round((inboundTotal / totalCallsToday) * 100)
    : 0;
  const outboundShare = totalCallsToday ? 100 - inboundShare : 0;

  const kpiCards = [
    {
      label: "Inbound Calls Today",
      sub: totalCallsToday ? `${inboundShare}% of total traffic` : "Customer initiated",
      value: inboundTotal,
      icon: RiPhoneLine,
      iconWrap: "bg-emerald-600 text-white shadow-xs",
      accentBar: "bg-emerald-600",
      cardBg: "bg-gradient-to-br from-emerald-50/75 via-white to-white border-emerald-200/80",
      onClick: () => navigate("/voiceadmin/inbound"),
    },
    {
      label: "Outbound Calls Today",
      sub: totalCallsToday ? `${outboundShare}% of total traffic` : "AI initiated",
      value: outboundTotal,
      icon: RiPhoneFindLine,
      iconWrap: "bg-blue-600 text-white shadow-xs",
      accentBar: "bg-blue-600",
      cardBg: "bg-gradient-to-br from-blue-50/75 via-white to-white border-blue-200/80",
      onClick: () => navigate("/voiceadmin/outbound"),
    },
    {
      label: "Total Calls Today",
      sub: "Combined inbound & outbound",
      value: totalCallsToday,
      icon: RiPulseLine,
      iconWrap: "bg-amber-600 text-white shadow-xs",
      accentBar: "bg-amber-500",
      cardBg: "bg-gradient-to-br from-amber-50/75 via-white to-white border-amber-200/80",
    },
    {
      label: "Audio Recordings",
      sub: "Calls ready for playback",
      value: recordingsToday,
      icon: RiHeadphoneLine,
      iconWrap: "bg-indigo-600 text-white shadow-xs",
      accentBar: "bg-indigo-600",
      cardBg: "bg-gradient-to-br from-indigo-50/75 via-white to-white border-indigo-200/80",
      onClick: () => navigate("/voiceadmin/history"),
    },
  ];

  const platformChartData = useMemo(
    () =>
      PLATFORMS.map((p) => ({
        name: PLATFORM_LABELS[p] || p,
        calls: platformCounts.get(p) ?? 0,
      }))
        .filter((d) => d.calls > 0)
        .sort((a, b) => b.calls - a.calls),
    [platformCounts],
  );

  return (
    <VoiceAdminLayout activeKey="dashboard">
      <Spin spinning={loading}>
        {/* Corporate Executive Header */}
        <div className="relative overflow-hidden bg-gradient-to-r from-[#0f172a] via-[#172554] to-[#1e3a8a] rounded-xl p-5 sm:p-6 mb-5 sm:mb-6 border border-blue-900/60 shadow-md text-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-blue-400/15 blur-3xl" />
          <div className="relative min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-[11px] font-semibold text-emerald-300 mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Operations · Priya AI
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
              Voice Operations Dashboard
            </h1>
            <p className="text-blue-100/80 text-xs sm:text-sm mt-0.5">
              {dayjs().format("dddd, DD MMMM YYYY")} · Real-time call volume,
              conversation insights, and platform activity
            </p>
          </div>
          <div className="relative flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate("/voiceadmin/makeacall")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 border border-blue-400/30 shadow-sm transition-colors"
            >
              <RiPhoneFindLine className="text-sm" />
              Launch Outbound Call
            </button>
            <button
              type="button"
              onClick={() => navigate("/voiceadmin/scheduled")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-white/10 border border-white/20 hover:bg-white/20 transition-colors"
            >
              <RiSparklingLine className="text-sm text-amber-300" />
              Scheduled Queue
            </button>
          </div>
        </div>

        {/* Top KPI Strip */}
        <Row gutter={[16, 16]} className="mb-5 sm:mb-6">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <Col xs={24} sm={12} xl={6} key={card.label}>
                <Card
                  hoverable={!!card.onClick}
                  onClick={card.onClick}
                  className={`rounded-xl shadow-xs overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${card.cardBg}`}
                  styles={{ body: { padding: 0 } }}
                >
                  <div className={`h-[3px] w-full ${card.accentBar}`} />
                  <div className="p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-3">
                      <div className={`p-2.5 rounded-lg ${card.iconWrap}`}>
                        <Icon className="text-lg" />
                      </div>
                      <Statistic
                        value={card.value}
                        valueStyle={{
                          fontSize: 28,
                          fontWeight: 700,
                          color: "#0f172a",
                          lineHeight: 1.1,
                        }}
                      />
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800 text-sm truncate">
                          {card.label}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">
                          {card.sub}
                        </div>
                      </div>
                      {card.onClick && (
                        <RiArrowRightUpLine className="text-slate-400 text-base shrink-0" />
                      )}
                    </div>
                  </div>
                </Card>
              </Col>
            );
          })}
        </Row>

        {/* Overview: combined hourly trend + inbound/outbound split */}
        <Row gutter={[16, 16]} className="mb-5 sm:mb-6">
          <Col xs={24} lg={16}>
            <Card
              className="rounded-xl border-slate-200/80 shadow-sm h-full overflow-hidden"
              styles={{ body: { padding: 0 } }}
            >
              <SectionHeader
                icon={<RiBarChartLine />}
                title="Hourly Call Activity Today"
                subtitle="Inbound vs outbound call volume across active hours"
                accent="bg-blue-50 text-blue-600 border-blue-200"
                right={
                  <div className="flex items-center gap-2">
                    {peakHourLabel && (
                      <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                        Peak: {peakHourLabel}
                      </span>
                    )}
                    <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200/80">
                      <button
                        type="button"
                        onClick={() => setChartType("area")}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                          chartType === "area"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Area
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartType("bar")}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                          chartType === "bar"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Bar
                      </button>
                    </div>
                  </div>
                }
              />
              <CombinedHourlyChart
                calls={allCallsToday}
                chartType={chartType}
              />
            </Card>
          </Col>
          <Col xs={24} lg={8}>
            <Card
              className="rounded-xl border-slate-200/80 shadow-sm h-full overflow-hidden"
              styles={{ body: { padding: 0 } }}
            >
              <SectionHeader
                icon={<RiPieChartLine />}
                title="Traffic Mix"
                subtitle="Inbound vs outbound distribution"
                accent="bg-indigo-50 text-indigo-600 border-indigo-200"
              />
              <div className="p-4 sm:p-5 flex flex-col items-center justify-center gap-3.5">
                <DirectionDonut
                  inbound={inboundTotal}
                  outbound={outboundTotal}
                />
                {totalCallsToday > 0 && (
                  <div className="w-full h-2 rounded-full bg-blue-100 overflow-hidden flex">
                    <div
                      className="h-full bg-emerald-600 transition-all duration-300"
                      style={{ width: `${inboundShare}%` }}
                    />
                    <div
                      className="h-full bg-blue-600 transition-all duration-300"
                      style={{ width: `${outboundShare}%` }}
                    />
                  </div>
                )}
                <div className="w-full grid grid-cols-2 gap-2.5">
                  <div className="flex flex-col gap-1 rounded-xl bg-emerald-50/85 border border-emerald-200 px-3 py-2.5 shadow-xs">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" />
                      Inbound
                    </span>
                    <span className="font-bold text-emerald-700 text-sm tabular-nums whitespace-nowrap">
                      {inboundTotal} ({inboundShare}%)
                    </span>
                  </div>
                  <div className="flex flex-col gap-1 rounded-xl bg-blue-50/85 border border-blue-200 px-3 py-2.5 shadow-xs">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-blue-950">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-600 shrink-0" />
                      Outbound
                    </span>
                    <span className="font-bold text-blue-700 text-sm tabular-nums whitespace-nowrap">
                      {outboundTotal} ({outboundShare}%)
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          </Col>
        </Row>

        {/* Per-direction hourly breakdown */}
        <Row gutter={[16, 16]} className="mb-5 sm:mb-6">
          <Col xs={24} lg={12}>
            <Card
              className="rounded-xl border-slate-200/80 shadow-sm h-full overflow-hidden"
              styles={{ body: { padding: 0 } }}
            >
              <SectionHeader
                icon={<RiPhoneLine />}
                title="Inbound Calls by Hour"
                subtitle="Incoming customer support volume"
                accent="bg-emerald-50 text-emerald-600 border-emerald-200"
              />
              <HourlyBarChart
                calls={inboundCalls}
                gradientId="inboundBarGrad"
                colorStart="#059669"
                colorEnd="#34d399"
                seriesName="Inbound Calls"
              />
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card
              className="rounded-xl border-slate-200/80 shadow-sm h-full overflow-hidden"
              styles={{ body: { padding: 0 } }}
            >
              <SectionHeader
                icon={<RiPhoneFindLine />}
                title="Outbound Calls by Hour"
                subtitle="AI-initiated follow-ups & reminders"
                accent="bg-blue-50 text-blue-600 border-blue-200"
              />
              <HourlyBarChart
                calls={outboundCalls}
                gradientId="outboundBarGrad"
                colorStart="#1d4ed8"
                colorEnd="#60a5fa"
                seriesName="Outbound Calls"
              />
            </Card>
          </Col>
        </Row>

        {/* Platform Activity Chart */}
        {platformChartData.length > 0 && (
          <Card
            className="rounded-xl border-slate-200/80 shadow-xs overflow-hidden mb-5 sm:mb-6"
            styles={{ body: { padding: 0 } }}
          >
            <SectionHeader
              icon={<RiBarChartLine />}
              title="Calls by Platform Today"
              subtitle="Distribution of today's calls across configured platforms"
              accent="bg-indigo-50 text-indigo-600 border-indigo-200"
            />
            <div className="px-2 sm:px-4 pb-4 pt-3">
              <div className="w-full h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={platformChartData}
                    margin={{ top: 8, right: 14, left: -12, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="platformBarGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1e40af" stopOpacity={0.95} />
                        <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.75} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#e2e8f0"
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={10}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <RechartsTooltip
                      content={<ChartTooltip />}
                      cursor={{ fill: "rgba(238, 242, 255, 0.7)" }}
                    />
                    <Bar
                      dataKey="calls"
                      name="Calls Today"
                      fill="url(#platformBarGrad)"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={36}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Card>
        )}

        {/* Per-direction top call purposes */}
        <Row gutter={[16, 16]} className="mb-5 sm:mb-6">
          <Col xs={24} lg={12}>
            <Card
              className="rounded-xl border-slate-200/80 shadow-sm h-full overflow-hidden"
              styles={{ body: { padding: 0 } }}
            >
              <SectionHeader
                icon={<RiListCheck2 />}
                title="Top Inbound Call Reasons"
                subtitle="Most frequent incoming inquiry topics today"
                accent="bg-emerald-50 text-emerald-600 border-emerald-200"
              />
              <TopPurposesList
                calls={inboundCalls}
                barGradient="from-emerald-500 to-teal-400"
                badgeClasses="bg-emerald-50 text-emerald-700 border border-emerald-200"
                topRankBg="bg-emerald-600"
              />
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card
              className="rounded-xl border-slate-200/80 shadow-sm h-full overflow-hidden"
              styles={{ body: { padding: 0 } }}
            >
              <SectionHeader
                icon={<RiListCheck2 />}
                title="Top Outbound Call Reasons"
                subtitle="Most frequent outbound campaign topics today"
                accent="bg-blue-50 text-blue-600 border-blue-200"
              />
              <TopPurposesList
                calls={outboundCalls}
                barGradient="from-blue-600 to-sky-500"
                badgeClasses="bg-blue-50 text-blue-700 border border-blue-200"
                topRankBg="bg-blue-600"
              />
            </Card>
          </Col>
        </Row>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6">
          {/* Recent calls */}
          <Card
            className="lg:col-span-3 rounded-xl border-slate-200/80 shadow-sm overflow-hidden"
            styles={{ body: { padding: 0 } }}
          >
            <div className="p-4 sm:p-5 border-b border-slate-200/80 bg-gradient-to-r from-[#eff4ff] via-slate-50 to-white flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                  Most Recent Calls
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Tap any call to listen to audio and inspect the transcript
                </p>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                Latest {recentCalls.length}
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {recentCalls.length === 0 ? (
                <div className="p-8">
                  <Empty description="No calls logged today yet" />
                </div>
              ) : (
                recentCalls.map((item, idx) => {
                  const isIn = item.callDirection === "INBOUND";
                  return (
                    <div
                      key={item.id || idx}
                      onClick={() => handleSelectRecentCall(item)}
                      className="group p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 hover:bg-blue-50/45 cursor-pointer transition-colors"
                    >
                      <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                            isIn
                              ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                              : "bg-blue-50 text-blue-600 border-blue-200"
                          }`}
                        >
                          {isIn ? (
                            <RiPhoneLine className="text-base" />
                          ) : (
                            <RiPhoneFindLine className="text-base" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-slate-900 text-sm flex items-center flex-wrap gap-1.5">
                            <span className="break-all group-hover:text-blue-600 transition-colors">
                              {item.callerNumber || item.phoneNumber}
                            </span>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold border shrink-0 ${
                                isIn
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-blue-50 text-blue-700 border-blue-200"
                              }`}
                            >
                              {item.callDirection}
                            </span>
                            {item.platform && (
                              <span className="inline-flex items-center whitespace-nowrap text-[10px] font-semibold px-2 py-0.5 rounded-md bg-blue-50/70 text-blue-700 border border-blue-200/70">
                                {(PLATFORM_LABELS as Record<string, string>)[item.platform.toUpperCase()] || item.platform}
                              </span>
                            )}
                            {item.recordingUrl && (
                              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                                <RiHeadphoneLine /> Audio
                              </span>
                            )}
                          </div>
                          <div className="text-slate-500 text-xs line-clamp-2 break-words mt-0.5">
                            {item.callPurpose ||
                              item.purpose ||
                              item.callSummary ||
                              item.summary ||
                              "General Support Conversation"}
                          </div>
                        </div>
                      </div>
                      <div className="text-slate-400 text-xs whitespace-nowrap self-end sm:self-center shrink-0 flex items-center gap-2">
                        <span>
                          {dayjs(item.timestamp || item.date).format("hh:mm A")}
                        </span>
                        <span className="text-blue-600 font-semibold px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          View →
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          {/* Platforms */}
          <Card
            className="lg:col-span-2 rounded-xl border-slate-200/80 shadow-xs overflow-hidden"
            styles={{ body: { padding: 0 } }}
          >
            <div className="p-4 sm:p-5 border-b border-slate-200/80 bg-gradient-to-r from-[#eff4ff] via-slate-50 to-white flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                  Configured Platforms
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Active call channels &amp; today's call count
                </p>
              </div>
              <span
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer shrink-0"
                onClick={() => navigate("/voiceadmin/instructions")}
              >
                Manage →
              </span>
            </div>
            <div className="p-2.5 sm:p-3 space-y-0.5">
              {PLATFORMS.map((p) => {
                const count = platformCounts.get(p) ?? 0;
                return (
                  <div
                    key={p}
                    className="group flex items-center justify-between gap-2 px-3 py-2 rounded-lg hover:bg-blue-50/60 cursor-pointer transition-colors"
                    onClick={() => navigate("/voiceadmin/instructions")}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${PLATFORM_DOT_COLORS[p] || "bg-gray-400"}`}
                      />
                      <span className="text-sm font-medium text-slate-800 group-hover:text-blue-700 truncate transition-colors">
                        {PLATFORM_LABELS[p]}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {count > 0 && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/80 tabular-nums">
                          {count} today
                        </span>
                      )}
                      <span className="text-[11px] font-mono text-slate-400 hidden sm:inline">
                        {p}
                      </span>
                      <span className="text-blue-600 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                        →
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </Spin>
      {error && (
        <div className="bg-gradient-to-r from-red-50 to-orange-50 border border-red-200/70 text-red-600 text-sm rounded-xl p-3.5 mt-4 shadow-xs">
          Couldn't load today's call data. Please refresh the page to try again.
        </div>
      )}

      <TranscriptModal
        open={!!selectedCall}
        onClose={handleCloseModal}
        loading={modalLoading}
        meta={
          selectedCall
            ? {
                callerNumber:
                  selectedCall.callerNumber || selectedCall.phoneNumber || "",
                phoneNumber:
                  selectedCall.phoneNumber || selectedCall.callerNumber || "",
                platform: selectedCall.platform,
                callDirection: selectedCall.callDirection,
                callScenario: selectedCall.callScenario,
                purpose: selectedCall.callPurpose || selectedCall.purpose,
                summary: selectedCall.callSummary || selectedCall.summary,
                timestamp: selectedCall.timestamp || selectedCall.date,
                recordingUrl: selectedCall.recordingUrl,
                nextFollowup:
                  selectedCall.nextFollowupAt || selectedCall.nextFollowup,
                disposition: selectedCall.disposition,
                customerSentiment: selectedCall.customerSentiment,
              }
            : null
        }
        transcript={modalTranscript}
      />
    </VoiceAdminLayout>
  );
};

export default Dashboard;
