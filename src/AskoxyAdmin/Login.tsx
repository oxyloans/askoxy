import React, { useEffect, useMemo, useState } from "react";
import { Form, Input, Button, Alert, message, Typography } from "antd";
import { adminApi as axios } from "../utils/axiosInstances";
import { useNavigate } from "react-router-dom";
import { MailOutlined, LockOutlined, LoginOutlined } from "@ant-design/icons";
import BASE_URL from "../Config";
import {
  setAdminAccessToken,
  setAdminRefreshToken,
  getAdminAccessToken,
  getAdminRefreshToken,
} from "../utils/cookieUtils";

const { Title } = Typography;

interface LoginResponse {
  status: string;
  token: string;
  refreshToke: string;
  id: string;
  errorMessage?: string;
  primaryType: string;
  name: string;
}

/* Keyframes + antd overrides (Tailwind has no built-in 3D keyframes) */
const animationStyles = `
  @keyframes cubeSpin {
    0%   { transform: rotateX(-22deg) rotateY(0deg); }
    100% { transform: rotateX(-22deg) rotateY(360deg); }
  }
  @keyframes ringSpin {
    0%   { transform: rotateX(72deg) rotateZ(0deg); }
    100% { transform: rotateX(72deg) rotateZ(360deg); }
  }
  @keyframes ringSpinReverse {
    0%   { transform: rotateY(72deg) rotateZ(360deg); }
    100% { transform: rotateY(72deg) rotateZ(0deg); }
  }
  @keyframes floatY {
    0%, 100% { transform: translateY(0px); }
    50%      { transform: translateY(-20px); }
  }
  @keyframes floatSlow {
    0%, 100% { transform: translate(0, 0) scale(1); }
    50%      { transform: translate(40px, -30px) scale(1.12); }
  }
  @keyframes cardIn {
    0%   { opacity: 0; transform: rotateY(-35deg) translateZ(-200px); }
    100% { opacity: 1; transform: rotateY(0deg) translateZ(0); }
  }
  @keyframes borderSpin {
    0%   { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
  @keyframes gridMove {
    0%   { background-position: 0 0; }
    100% { background-position: 0 60px; }
  }
  @keyframes shine {
    0%   { transform: translateX(-150%) skewX(-20deg); }
    100% { transform: translateX(350%) skewX(-20deg); }
  }
  @keyframes twinkle {
    0%, 100% { opacity: .15; transform: scale(.8); }
    50%      { opacity: 1;   transform: scale(1.2); }
  }
  @keyframes rise {
    0%   { transform: translateY(0); opacity: 0; }
    15%  { opacity: .9; }
    100% { transform: translateY(-110vh); opacity: 0; }
  }

  /* Inputs - dark glass */
  .login-input.ant-input-affix-wrapper {
    background: rgba(15, 30, 45, 0.75) !important;
    border: 1px solid rgba(94, 234, 212, 0.18) !important;
    border-radius: 14px !important;
    padding-top: 10px !important;
    padding-bottom: 10px !important;
    transition: all .25s ease;
  }
  .login-input.ant-input-affix-wrapper input,
  .login-input.ant-input-affix-wrapper input.ant-input {
    background: transparent !important;
    color: #f1f5f9 !important;
  }
  .login-input.ant-input-affix-wrapper input::placeholder {
    color: rgba(203, 213, 225, .4) !important;
  }
  .login-input.ant-input-affix-wrapper:hover,
  .login-input.ant-input-affix-wrapper-focused {
    border-color: #5eead4 !important;
    background: rgba(20, 40, 58, 0.9) !important;
    box-shadow: 0 0 0 3px rgba(94,234,212,.15), 0 10px 28px -10px rgba(94,234,212,.55) !important;
  }
  .login-input .ant-input-password-icon,
  .login-input .ant-input-password-icon:hover { color: rgba(203,213,225,.7) !important; }

  /* Stop Chrome autofill from painting the inputs white */
  .login-input input:-webkit-autofill,
  .login-input input:-webkit-autofill:hover,
  .login-input input:-webkit-autofill:focus,
  .login-input input:-webkit-autofill:active {
    -webkit-box-shadow: 0 0 0 1000px #0f1e2d inset !important;
    box-shadow: 0 0 0 1000px #0f1e2d inset !important;
    -webkit-text-fill-color: #f1f5f9 !important;
    caret-color: #f1f5f9 !important;
    transition: background-color 9999s ease-in-out 0s;
  }

  .login-form .ant-form-item-label > label { height: auto !important; }
  .login-form .ant-form-item-explain-error { color: #f9a8d4; font-size: 13px; margin-top: 4px; }
  .login-form .ant-form-item-has-error .login-input.ant-input-affix-wrapper {
    border-color: rgba(249, 168, 212, .6) !important;
  }
`;

const Login: React.FC = () => {
  const [emailState, setEmail] = useState<string>("");
  const [passwordState, setPassword] = useState<string>("");
  const [overCard, setOverCard] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const navigate = useNavigate();

  // Random stars and rising particles (made once)
  const stars = useMemo(
    () =>
      Array.from({ length: 45 }).map(() => ({
        top: Math.random() * 100,
        left: Math.random() * 100,
        size: Math.random() * 2 + 1,
        delay: Math.random() * 4,
        duration: Math.random() * 3 + 2,
      })),
    [],
  );
  const particles = useMemo(
    () =>
      Array.from({ length: 14 }).map((_, i) => ({
        left: Math.random() * 100,
        size: Math.random() * 6 + 3,
        delay: Math.random() * 10,
        duration: Math.random() * 10 + 12,
        pink: i % 3 === 0,
      })),
    [],
  );

  useEffect(() => {
    const handleAutoLoginforAdmin = () => {
      const id = localStorage.getItem("admin_uniquId");
      const primaryType = localStorage.getItem("admin_primaryType");
      const acToken = getAdminAccessToken();
      const refreshToken = getAdminRefreshToken();
      // Note: admin_uniquId and admin_primaryType kept in localStorage (non-sensitive metadata)

      if (id && primaryType && acToken && refreshToken) {
        if (primaryType === "HELPDESKSUPERADMIN") {
          navigate("/admin/helpdashboard");
        } else if (primaryType === "HELPDESKADMIN") {
          navigate("/admin/dashboard");
        } else {
          navigate("/admin/dashboard");
        }
      } else {
        navigate("/admin");
      }
    };
    handleAutoLoginforAdmin();
  }, []);

  // Mouse-based 3D parallax (desktop only)
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    // Stop tilting while the mouse is on the card, so clicks land correctly
    if (window.innerWidth < 1024 || overCard) return;
    const px = e.clientX / window.innerWidth - 0.5;
    const py = e.clientY / window.innerHeight - 0.5;
    setTilt({ x: -py * 10, y: px * 10 });
  };
  const handleMouseLeave = () => setTilt({ x: 0, y: 0 });

  const handleLogin = async (values?: {
    email?: string;
    password?: string;
  }): Promise<void> => {
    setLoading(true);
    setError(null);

    // Read values from the form (works with browser autofill too)
    const email = (values?.email ?? emailState).trim();
    const password = values?.password ?? passwordState;

    // Validation
    if (!email) {
      setError("Please enter your email");
      setLoading(false);
      return;
    }
    if (!password) {
      setError("Please enter your password");
      setLoading(false);
      return;
    }

    const payload = {
      email,
      password,
    };

    try {
      const response = await axios.post<LoginResponse>(
        `${BASE_URL}/user-service/userEmailPassword`,
        payload,
        {
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      if (response.data.status === "Login Successful") {
        const { token, id, primaryType, name } = response.data;
        if (
          primaryType === "HELPDESKSUPERADMIN" ||
          primaryType === "HELPDESKADMIN"
        ) {
          setAdminAccessToken(token);
          if (response.data.refreshToke)
            setAdminRefreshToken(response.data.refreshToke);
          localStorage.setItem("admin_uniquId", id);
          localStorage.setItem("admin_primaryType", primaryType);
          localStorage.setItem("admin_userName", name);

          message.success({
            content: "Login successful! Redirecting to dashboard...",
            icon: <LoginOutlined />,
            className: "custom-message-success",
          });
          if (primaryType === "HELPDESKSUPERADMIN") {
            navigate("/admin/helpdashboard");
          } else if (primaryType === "HELPDESKADMIN") {
            navigate("/admin/dashboard");
          } else {
            navigate("/admin/dashboard");
          }
        } else {
          message.error({
            content: "Your not Supposed to Login to the SuperAdmin",
            icon: <LoginOutlined />,
            className: "custom-message-error",
          });
        }
      } else {
        setError(response.data.errorMessage || "Invalid email or password");
      }
    } catch (error: any) {
      setError(
        error.response?.data?.message ||
          "Failed to login. Please check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const cubeFace =
    "absolute inset-0 rounded-2xl border border-teal-200/50 bg-gradient-to-br from-teal-300/30 via-cyan-400/10 to-pink-400/20 backdrop-blur-sm shadow-[inset_0_0_35px_rgba(94,234,212,0.3)]";

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="fixed inset-0 overflow-hidden flex items-center justify-center bg-[radial-gradient(ellipse_at_top_left,#0f3a40_0%,#0a1624_45%,#060a14_100%)]"
    >
      <style>{animationStyles}</style>

      {/* Twinkling stars */}
      {stars.map((s, i) => (
        <span
          key={`s${i}`}
          className="pointer-events-none absolute rounded-full bg-white"
          style={{
            top: `${s.top}%`,
            left: `${s.left}%`,
            width: s.size,
            height: s.size,
            animation: `twinkle ${s.duration}s ease-in-out ${s.delay}s infinite`,
          }}
        />
      ))}

      {/* Rising glow particles */}
      {particles.map((p, i) => (
        <span
          key={`p${i}`}
          className={`pointer-events-none absolute -bottom-4 rounded-full blur-[1px] ${
            p.pink
              ? "bg-pink-300 shadow-[0_0_12px_4px_rgba(249,168,212,0.5)]"
              : "bg-teal-200 shadow-[0_0_12px_4px_rgba(94,234,212,0.5)]"
          }`}
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            animation: `rise ${p.duration}s linear ${p.delay}s infinite`,
          }}
        />
      ))}

      {/* Moving 3D perspective grid floor */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 opacity-50"
        style={{ perspective: "500px" }}
      >
        <div
          className="absolute inset-0 origin-bottom"
          style={{
            transform: "rotateX(60deg) scale(2.2)",
            backgroundImage:
              "linear-gradient(rgba(94,234,212,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(249,168,212,0.18) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
            animation: "gridMove 3s linear infinite",
            maskImage: "linear-gradient(to top, black 15%, transparent 85%)",
            WebkitMaskImage:
              "linear-gradient(to top, black 15%, transparent 85%)",
          }}
        />
      </div>

      {/* Glowing background orbs */}
      <div
        className="pointer-events-none absolute -top-40 -left-40 h-[32rem] w-[32rem] rounded-full bg-teal-400/25 blur-[120px]"
        style={{ animation: "floatSlow 12s ease-in-out infinite" }}
      />
      <div
        className="pointer-events-none absolute -bottom-48 -right-40 h-[34rem] w-[34rem] rounded-full bg-pink-500/20 blur-[130px]"
        style={{ animation: "floatSlow 15s ease-in-out infinite reverse" }}
      />
      <div
        className="pointer-events-none absolute top-1/3 left-[45%] h-72 w-72 rounded-full bg-cyan-300/15 blur-[100px]"
        style={{ animation: "floatSlow 10s ease-in-out infinite" }}
      />

      {/* Main 3D scene */}
      <div
        className="relative z-10 flex w-full max-w-6xl items-center justify-center lg:justify-between gap-10 px-4 sm:px-8"
        style={{ perspective: "1400px" }}
      >
        {/* LEFT: animated 3D objects (desktop) */}
        <div
          className="hidden lg:flex relative h-[460px] w-[460px] items-center justify-center"
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateX(${tilt.x * 0.6}deg) rotateY(${tilt.y * 0.6}deg)`,
            transition: "transform 0.3s ease-out",
          }}
        >
          {/* Glow under cube */}
          <div className="absolute bottom-10 h-10 w-64 rounded-full bg-teal-300/30 blur-2xl" />

          {/* Orbit rings */}
          <div
            className="absolute h-[400px] w-[400px] rounded-full border-2 border-teal-200/40 shadow-[0_0_45px_rgba(94,234,212,0.35)]"
            style={{ animation: "ringSpin 14s linear infinite" }}
          >
            <span className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full bg-teal-200 shadow-[0_0_22px_7px_rgba(94,234,212,0.8)]" />
          </div>
          <div
            className="absolute h-[320px] w-[320px] rounded-full border border-pink-200/35 shadow-[0_0_35px_rgba(249,168,212,0.2)]"
            style={{ animation: "ringSpinReverse 18s linear infinite" }}
          >
            <span className="absolute top-1/2 -right-1.5 h-3.5 w-3.5 -translate-y-1/2 rounded-full bg-pink-300 shadow-[0_0_18px_6px_rgba(249,168,212,0.7)]" />
          </div>

          {/* Spinning glass cube */}
          <div style={{ animation: "floatY 6s ease-in-out infinite" }}>
            <div
              className="relative h-40 w-40"
              style={{
                transformStyle: "preserve-3d",
                animation: "cubeSpin 16s linear infinite",
              }}
            >
              <div className={cubeFace} style={{ transform: "translateZ(80px)" }} />
              <div className={cubeFace} style={{ transform: "rotateY(180deg) translateZ(80px)" }} />
              <div className={cubeFace} style={{ transform: "rotateY(90deg) translateZ(80px)" }} />
              <div className={cubeFace} style={{ transform: "rotateY(-90deg) translateZ(80px)" }} />
              <div className={cubeFace} style={{ transform: "rotateX(90deg) translateZ(80px)" }} />
              <div className={cubeFace} style={{ transform: "rotateX(-90deg) translateZ(80px)" }} />
              {/* Inner glowing core */}
              <div className="absolute inset-9 rounded-full bg-gradient-to-br from-teal-200 to-pink-300 opacity-70 blur-xl" />
            </div>
          </div>

          {/* Floating small shapes */}
          <div
            className="absolute top-6 right-12 h-11 w-11 rotate-45 rounded-xl border border-teal-200/50 bg-gradient-to-br from-teal-300/25 to-transparent backdrop-blur shadow-[0_0_20px_rgba(94,234,212,0.3)]"
            style={{ animation: "floatY 5s ease-in-out infinite" }}
          />
          <div
            className="absolute bottom-10 left-4 h-16 w-16 rounded-full border border-cyan-200/40 bg-gradient-to-br from-cyan-200/25 via-transparent to-pink-300/20 shadow-[0_0_25px_rgba(165,243,252,0.25)]"
            style={{ animation: "floatY 7s ease-in-out infinite 1s" }}
          />
          <div
            className="absolute bottom-24 right-6 h-7 w-7 rotate-12 rounded-lg bg-gradient-to-br from-pink-300/70 to-pink-500/40 shadow-[0_0_22px_rgba(249,168,212,0.6)]"
            style={{ animation: "floatY 4s ease-in-out infinite 0.5s" }}
          />
          <div
            className="absolute top-20 left-10 h-5 w-5 rounded-full bg-teal-200/70 shadow-[0_0_18px_rgba(94,234,212,0.7)]"
            style={{ animation: "floatY 4.5s ease-in-out infinite 0.8s" }}
          />
        </div>

        {/* RIGHT: 3D login card */}
        <div
          className="relative z-20 w-full max-w-md"
          style={{
            animation: "cardIn 1s cubic-bezier(.2,.8,.2,1) backwards",
          }}
        >
          <div
            onMouseEnter={() => {
              setOverCard(true);
              setTilt({ x: 0, y: 0 });
            }}
            onMouseLeave={() => setOverCard(false)}
            style={{
              transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
              transition: "transform 0.4s ease-out",
            }}
          >
            {/* Rotating gradient border */}
            <div className="relative rounded-[28px] p-[2px] overflow-hidden shadow-[0_40px_90px_-20px_rgba(94,234,212,0.45),0_20px_60px_-25px_rgba(249,168,212,0.4)]">
              <div
                className="pointer-events-none absolute -inset-[150%]"
                style={{
                  background:
                    "conic-gradient(from 0deg, transparent 0%, #5eead4 12%, #a5f3fc 20%, transparent 32%, transparent 50%, #f9a8d4 62%, #fbcfe8 70%, transparent 82%)",
                  animation: "borderSpin 6s linear infinite",
                }}
              />

              {/* Glass card */}
              <div className="relative rounded-[26px] bg-gradient-to-b from-[#0d1b2a]/95 to-[#0a1320]/95 backdrop-blur-2xl overflow-hidden">
                {/* Shine sweep */}
                <div
                  className="pointer-events-none absolute inset-y-0 z-20 w-1/4 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                  style={{ animation: "shine 6s ease-in-out infinite 1.5s" }}
                />

                {/* Header - light mint, fully filled */}
                <div className="relative overflow-hidden bg-gradient-to-br from-teal-100 via-cyan-50 to-teal-200 px-6 pt-6 pb-5 text-center">
                  {/* soft decorative curves */}
                  <div className="pointer-events-none absolute -top-10 -left-10 h-28 w-28 rounded-full bg-white/50" />
                  <div className="pointer-events-none absolute -bottom-12 -right-8 h-32 w-32 rounded-full bg-teal-300/40" />
                  <div className="pointer-events-none absolute bottom-0 left-0 h-6 w-full bg-gradient-to-t from-teal-300/30 to-transparent" />

                  <div
                    className="relative mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-teal-800 shadow-[0_12px_28px_-6px_rgba(15,118,110,0.65)] ring-4 ring-white/70"
                    style={{ animation: "floatY 4s ease-in-out infinite" }}
                  >
                    <LockOutlined className="text-2xl text-white" />
                  </div>
                  <Title
                    level={3}
                    className="relative !m-0 !font-extrabold !tracking-[0.35em] !text-teal-900"
                  >
                    LOGIN
                  </Title>
                </div>

                {/* Form */}
                <div className="relative z-30 px-6 py-6 sm:px-8 sm:py-7">
                  <Form
                    layout="vertical"
                    size="large"
                    onFinish={handleLogin}
                    className="login-form"
                    requiredMark={false}
                  >
                    <Form.Item
                      label={
                        <span className="text-teal-100 font-semibold tracking-wide">
                          Email Address
                        </span>
                      }
                      name="email"
                      rules={[
                        { required: true, message: "Please enter your email" },
                        {
                          type: "email",
                          message: "Please enter a valid email address",
                        },
                      ]}
                      className="mb-5"
                    >
                      <Input
                        prefix={<MailOutlined className="text-teal-300 mr-2" />}
                        type="email"
                        value={emailState}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email"
                        className="login-input"
                      />
                    </Form.Item>

                    <Form.Item
                      label={
                        <span className="text-teal-100 font-semibold tracking-wide">
                          Password
                        </span>
                      }
                      name="password"
                      rules={[
                        { required: true, message: "Please enter your password" },
                        // {
                        //   pattern:
                        //     /^(?=.[a-z])(?=.[A-Z])(?=.\d)(?=.[@$!%?&])[A-Za-z\d@$!%?&]{6,}$/,
                        //   message:
                        //     "Password must contain at least 8 characters, including uppercase, lowercase, number, and special character",
                        // },
                      ]}
                      className="mb-7"
                    >
                      <Input.Password
                        prefix={<LockOutlined className="text-pink-300 mr-2" />}
                        value={passwordState}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="login-input"
                      />
                    </Form.Item>

                    <Form.Item className="mb-0">
                      <Button
                        type="primary"
                        htmlType="submit"
                        loading={loading}
                        icon={<LoginOutlined />}
                        className="w-full !h-12 !rounded-2xl !border-0 !font-bold !tracking-wider !text-white !bg-gradient-to-r !from-teal-500 !via-teal-600 !to-cyan-600 shadow-[0_14px_32px_-8px_rgba(20,184,166,0.75)] transition-all duration-300 hover:-translate-y-1 hover:!from-teal-400 hover:!to-cyan-500 hover:shadow-[0_20px_40px_-8px_rgba(20,184,166,0.9)] active:translate-y-0"
                      >
                        Login
                      </Button>
                    </Form.Item>

                    {error && (
                      <Alert
                        message={error}
                        type="error"
                        showIcon
                        className="mt-5 rounded-xl"
                      />
                    )}

                    {/* Register option hidden - only login is visible */}
                    {/* <Divider className="my-6">
                      <Text className="text-gray-400">OR</Text>
                    </Divider>

                    <div className="text-center">
                      <Text className="text-gray-600">Don't have an account?</Text>
                      <Link to="/adminRegister">
                        <Button
                          type="link"
                          className="font-medium text-blue-600 hover:text-blue-500"
                        >
                          Create Account
                        </Button>
                      </Link>
                    </div> */}
                  </Form>
                </div>
              </div>
            </div>

            {/* Card floor reflection */}
            <div className="pointer-events-none mx-auto mt-6 h-5 w-3/4 rounded-full bg-gradient-to-r from-teal-400/30 via-cyan-300/20 to-pink-400/30 blur-xl" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;