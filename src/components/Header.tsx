import React, { Suspense, lazy, useEffect, useState } from "react";
import "./Header.css";
import Logo from "../assets/img/askoxylogonew.webp";
import SignInIcon from "../assets/img/signin.webp";
import { useNavigate } from "react-router-dom";
import { LayoutDashboard } from "lucide-react";

const VoiceLoginPage = lazy(() => import("./VoiceLoginPage"));

const Header: React.FC = () => {
  const navigate = useNavigate();
  const [showVoiceAssistant, setShowVoiceAssistant] = useState(false);
  const checkAuth = () => {
    const userId =
      localStorage.getItem("userId") || sessionStorage.getItem("userId");
    const token =
      localStorage.getItem("accessToken") ||
      localStorage.getItem("token") ||
      sessionStorage.getItem("accessToken") ||
      sessionStorage.getItem("token");
    return Boolean(userId && token);
  };

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => checkAuth());

  useEffect(() => {
    sessionStorage.removeItem("primaryType");
    sessionStorage.removeItem("fromAISTore");

    const updateAuth = () => {
      setIsLoggedIn(checkAuth());
    };

    updateAuth();
    window.addEventListener("storage", updateAuth);
    return () => {
      window.removeEventListener("storage", updateAuth);
    };
  }, []);

  const getPostAuthPath = () => {
    const { pathname, search, hash } = window.location;
    const currentPath = `${pathname}${search}${hash}`;

    if (pathname === "/myblogs") {
      return "/main/dashboard/myblogs";
    }

    if (pathname === "/partner") {
      return `/main/partner/journeys${search}${hash}`;
    }

    if (pathname.startsWith("/services/")) {
      return `/main${currentPath}`;
    }

    return pathname === "/" ? "/main/dashboard/home" : currentPath;
  };

  const handleSignIn1 = async () => {
    const isAuthed = checkAuth();

    if (isAuthed) {
      try {
        const [{ toast }] = await Promise.all([
          import("react-toastify"),
          import("react-toastify/dist/ReactToastify.css"),
        ]);
        toast.success("Welcome back!");
      } catch {
        // ignore toast load errors
      }
      navigate("/main/dashboard/home");
      return;
    }

    const redirectPath = getPostAuthPath();
    sessionStorage.setItem("redirectPath", redirectPath);
    navigate("/whatsapplogin");
  };

  return (
    <>
      <header className="header">
        <div className="header-inner max-w-8xl mx-auto">
          <button
            type="button"
            className="logo border-0 bg-transparent p-0"
            aria-label="ASKOXY.AI Home"
            onClick={() => navigate("/")}
          >
            <img
              src={Logo}
              alt="ASKOXY.AI"
              draggable={false}
              fetchPriority="high"
              decoding="async"
              width="180"
              height="50"
            />
          </button>

          <div className="header-actions">
            {/* <button
              className="voice-assistant-btn"
              type="button"
              onClick={() => setShowVoiceAssistant(true)}
            >
              Voice Assistant
            </button> */}

            {isLoggedIn ? (
              <button
                className="sign-in-btn dashboard-btn"
                aria-label="Dashboard"
                onClick={handleSignIn1}
                type="button"
              >
                <LayoutDashboard
                  className="sign-in-icon dashboard-icon"
                  size={20}
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <span>Dashboard</span>
              </button>
            ) : (
              <button
                className="sign-in-btn"
                aria-label="Sign In"
                onClick={handleSignIn1}
                type="button"
              >
                <img
                  src={SignInIcon}
                  alt=""
                  aria-hidden="true"
                  className="sign-in-icon"
                  width="20"
                  height="20"
                  decoding="async"
                  draggable={false}
                />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {showVoiceAssistant && (
        <Suspense fallback={null}>
          <VoiceLoginPage onClose={() => setShowVoiceAssistant(false)} />
        </Suspense>
      )}
    </>
  );
};

export default Header;
