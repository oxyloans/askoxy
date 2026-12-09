import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { message } from "antd";
import {
  VoiceAdminSidebar,
  VoiceAdminMobileNav,
  VoiceAdminNavKey,
} from "./VoiceAdminSidebar";
import {
  getAdminAccessToken,
  getAdminRefreshToken,
} from "../../utils/cookieUtils";
import "../voiceAdmin.css";

const VALID_PRIMARY_TYPE = "HELPDESKSUPERADMIN";

interface VoiceAdminLayoutProps {
  activeKey: VoiceAdminNavKey;
  children: React.ReactNode;
}

const VoiceAdminLayout: React.FC<VoiceAdminLayoutProps> = ({
  activeKey,
  children,
}) => {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem("voice_admin_sidebar_collapsed") === "true",
  );

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("voice_admin_sidebar_collapsed", String(next));
      return next;
    });
  };

  useEffect(() => {
    const primaryType = localStorage.getItem("voice_admin_primaryType");
    const acToken = getAdminAccessToken();
    const refreshToken = getAdminRefreshToken();

    if (primaryType !== VALID_PRIMARY_TYPE || !acToken || !refreshToken) {
      message.error({
        content: "You are not authorised to use this application",
        className: "custom-message-error",
      });
      navigate("/voiceadmin");
    }
  }, [navigate]);

  return (
    <div className="h-screen supports-[height:100dvh]:h-[100dvh] flex bg-[#eef2f7] overflow-hidden">
      {/* Fixed Sidebar */}
      <div className="hidden lg:flex h-full shrink-0">
        <VoiceAdminSidebar
          activeKey={activeKey}
          collapsed={collapsed}
          onToggleCollapse={toggleCollapsed}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <VoiceAdminMobileNav activeKey={activeKey} />

        <main className="flex-1 overflow-y-auto overflow-x-hidden voice-scroll-light">
          <div className="max-w-[1200px] min-w-0 mx-auto px-3 py-4 sm:p-5 md:p-6 lg:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default VoiceAdminLayout;
