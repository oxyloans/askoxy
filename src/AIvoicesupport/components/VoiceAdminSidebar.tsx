import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Tooltip, Drawer } from "antd";
import {
  RiDashboardLine,
  RiPhoneLine,
  RiPhoneFindLine,
  RiHistoryLine,
  RiSettings4Line,
  RiRobot2Line,
  RiAddCircleLine,
  RiLogoutBoxRLine,
  RiCalendarScheduleLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiMenuLine,
  RiCloseLine,
} from "react-icons/ri";

export const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", icon: RiDashboardLine },
  { key: "inbound", label: "Inbound Calls", icon: RiPhoneLine },
  { key: "outbound", label: "Outbound Calls", icon: RiPhoneFindLine },
  { key: "scheduled", label: "Scheduled Calls", icon: RiCalendarScheduleLine },
  { key: "history", label: "Call History", icon: RiHistoryLine },
  { key: "instructions", label: "Agent Instructions", icon: RiSettings4Line },
  { key: "selflearning", label: "Self-Learning Knowledge", icon: RiRobot2Line },
  { key: "makeacall", label: "Make a Call", icon: RiAddCircleLine },
] as const;

export type VoiceAdminNavKey = (typeof NAV_ITEMS)[number]["key"];

interface VoiceAdminSidebarProps {
  activeKey: VoiceAdminNavKey;
  /** Whether the desktop sidebar is shown in its icon-only, collapsed state. */
  collapsed?: boolean;
  /** Toggles the collapsed state; only relevant to the desktop sidebar. */
  onToggleCollapse?: () => void;
}

/** Clears only the localStorage keys set during voice admin login. */
export const voiceAdminLogout = () => {
  localStorage.removeItem("voice_admin_uniquId");
  localStorage.removeItem("voice_admin_primaryType");
  localStorage.removeItem("voice_admin_userName");
};

/** Full-label nav list + logout, shared by the expanded desktop sidebar and the mobile drawer. */
const SidebarNavList: React.FC<{
  activeKey: VoiceAdminNavKey;
  onNavigate?: () => void;
  onLogout: () => void;
}> = ({ activeKey, onNavigate, onLogout }) => (
  <>
    <nav className="flex flex-col gap-0.5 p-2.5 flex-1 min-h-0 overflow-y-auto voice-scroll-dark">
      <div className="px-3 pb-1 pt-0.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
        Navigation
      </div>
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeKey === item.key;
        return (
          <Link
            key={item.key}
            to={`/voiceadmin/${item.key}`}
            onClick={onNavigate}
            className={`group flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 border-l-[3px] ${
              active
                ? "bg-gradient-to-r from-blue-600/25 via-blue-500/10 to-transparent text-white border-blue-400 shadow-xs"
                : "text-slate-400 border-transparent hover:text-slate-100 hover:bg-slate-800/60"
            }`}
          >
            <span
              className={`p-1.5 rounded-md transition-colors ${
                active
                  ? "bg-blue-500/25 text-blue-300"
                  : "bg-slate-800/80 text-slate-400 group-hover:bg-slate-800 group-hover:text-slate-200"
              }`}
            >
              <Icon className="text-base" />
            </span>
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
    <div className="p-2.5 border-t border-slate-800/80 shrink-0">
      <button
        type="button"
        onClick={onLogout}
        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-400 border-l-[3px] border-transparent hover:text-rose-300 hover:bg-rose-500/10 transition-colors duration-150 group"
      >
        <span className="p-1.5 rounded-md bg-slate-800/80 text-slate-400 group-hover:bg-rose-500/20 group-hover:text-rose-300 transition-colors">
          <RiLogoutBoxRLine className="text-base" />
        </span>
        Logout
      </button>
    </div>
  </>
);

/** Desktop-width fixed sidebar nav for every /voiceadmin/* page. */
export const VoiceAdminSidebar: React.FC<VoiceAdminSidebarProps> = ({
  activeKey,
  collapsed = false,
  onToggleCollapse,
}) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    voiceAdminLogout();
    navigate("/voiceadmin");
  };

  return (
    <div
      className={`relative h-full ${
        collapsed ? "w-[76px]" : "w-60"
      } shrink-0 bg-[#0f172a] hidden lg:flex lg:flex-col border-r border-slate-800 shadow-sm transition-[width] duration-200 ease-in-out`}
    >
      {/* Collapse / expand toggle — floats on the sidebar's right edge */}
      <Tooltip
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        placement="right"
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute -right-3.5 top-6 z-10 w-7 h-7 flex items-center justify-center rounded-full bg-slate-900 border border-slate-700 text-slate-300 shadow-sm hover:bg-blue-600 hover:text-white hover:border-blue-500 transition-all duration-150"
        >
          {collapsed ? (
            <RiArrowRightSLine className="text-base" />
          ) : (
            <RiArrowLeftSLine className="text-base" />
          )}
        </button>
      </Tooltip>

      <div
        className={`flex items-center gap-3 py-4 border-b border-slate-800 shrink-0 ${
          collapsed ? "justify-center px-3" : "px-5"
        }`}
      >
        <div className="p-2.5 bg-blue-600/15 border border-blue-500/30 rounded-lg shrink-0">
          <RiRobot2Line className="text-blue-400 text-xl" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <h1 className="text-white text-sm font-semibold leading-tight tracking-tight truncate">
              AI Voice Agent
            </h1>
            <p className="text-slate-400 text-[11px] mt-0.5 truncate flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block shrink-0" />
              <span>
                Control center —{" "}
                <span className="text-blue-400 text-xs font-semibold">Priya</span>
              </span>
            </p>
          </div>
        )}
      </div>

      {collapsed ? (
        <>
          <nav className="flex flex-col gap-0.5 p-2.5 flex-1 min-h-0 overflow-y-auto voice-scroll-dark">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeKey === item.key;
              return (
                <Tooltip key={item.key} title={item.label} placement="right">
                  <Link
                    to={`/voiceadmin/${item.key}`}
                    className={`flex items-center justify-center px-0 py-2 rounded-lg text-sm font-medium transition-all duration-150 border-l-2 ${
                      active
                        ? "bg-slate-800/90 text-white border-blue-500 shadow-xs"
                        : "text-slate-400 border-transparent hover:text-white hover:bg-slate-800/50"
                    }`}
                  >
                    <span
                      className={`p-1.5 rounded-md ${
                        active
                          ? "bg-blue-600/20 text-blue-400"
                          : "bg-slate-800/70 text-slate-400"
                      }`}
                    >
                      <Icon className="text-base" />
                    </span>
                  </Link>
                </Tooltip>
              );
            })}
          </nav>
          <div className="p-2.5 border-t border-slate-800/80 shrink-0">
            <Tooltip title="Logout" placement="right">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center py-2 rounded-lg text-sm font-medium text-slate-400 border-l-2 border-transparent hover:text-rose-300 hover:bg-rose-500/10 transition-colors duration-150 group"
              >
                <span className="p-1.5 rounded-md bg-slate-800/80 text-slate-400 group-hover:bg-rose-500/20 group-hover:text-rose-300 transition-colors">
                  <RiLogoutBoxRLine className="text-base" />
                </span>
              </button>
            </Tooltip>
          </div>
        </>
      ) : (
        <SidebarNavList activeKey={activeKey} onLogout={handleLogout} />
      )}
    </div>
  );
};

/** Slim top bar shown below the lg breakpoint, with a hamburger toggle that opens the full nav in a drawer. */
export const VoiceAdminMobileNav: React.FC<VoiceAdminSidebarProps> = ({
  activeKey,
}) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    voiceAdminLogout();
    setOpen(false);
    navigate("/voiceadmin");
  };

  return (
    <div className="lg:hidden shrink-0 sticky top-0 z-30 bg-[#0f172a] px-3 sm:px-4 py-3 border-b border-slate-800 shadow-sm flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="p-2 bg-blue-600/15 border border-blue-500/30 rounded-lg shrink-0">
          <RiRobot2Line className="text-blue-400 text-lg" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h1 className="text-white text-sm sm:text-base font-semibold leading-tight truncate">
              AI Voice Agent
            </h1>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          </div>
          <p className="text-slate-400 text-[11px] truncate">
            Control center —{" "}
            <span className="text-blue-400 font-semibold">Priya</span>
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        className="p-2 rounded-md text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors duration-150 shrink-0"
      >
        <RiMenuLine className="text-xl" />
      </button>

      <Drawer
        placement="left"
        open={open}
        onClose={() => setOpen(false)}
        closable={false}
        width={260}
        styles={{
          body: {
            padding: 0,
            background: "#0f172a",
          },
          content: {
            background: "transparent",
            maxWidth: "85vw",
          },
        }}
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between gap-3 px-5 pt-6 pb-5 border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2.5 bg-blue-600/15 border border-blue-500/30 rounded-lg shrink-0">
                <RiRobot2Line className="text-blue-400 text-xl" />
              </div>
              <div className="min-w-0">
                <h1 className="text-white text-sm font-semibold leading-tight tracking-tight truncate">
                  AI Voice Agent
                </h1>
                <p className="text-slate-400 text-[11px] mt-0.5 truncate">
                  Control center —{" "}
                  <span className="text-blue-400 text-xs font-semibold">
                    Priya
                  </span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors duration-150 shrink-0"
            >
              <RiCloseLine className="text-lg" />
            </button>
          </div>
          <div className="flex flex-col flex-1 min-h-0">
            <SidebarNavList
              activeKey={activeKey}
              onNavigate={() => setOpen(false)}
              onLogout={handleLogout}
            />
          </div>
        </div>
      </Drawer>
    </div>
  );
};

export default VoiceAdminSidebar;
