import React, { useEffect, useState } from "react";
import {
  Form,
  Input,
  Button,
  Alert,
  message,
  Card,
  Typography,
  Divider,
} from "antd";
import { adminApi as axios } from "../utils/axiosInstances";
import { useNavigate, Link } from "react-router-dom";
import { MailOutlined, LockOutlined, LoginOutlined } from "@ant-design/icons";
import { RiRobot2Line } from "react-icons/ri";
import BASE_URL from "../Config";
import {
  setAdminAccessToken,
  setAdminRefreshToken,
  getAdminAccessToken,
  getAdminRefreshToken,
} from "../utils/cookieUtils";

const { Title, Text } = Typography;

const VALID_PRIMARY_TYPE = "HELPDESKSUPERADMIN";

interface LoginResponse {
  status: string;
  accessToken: string;
  refreshToke: string;
  id: string;
  errorMessage?: string;
  primaryType: string;
  name: string;
}

const Login: React.FC = () => {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleAutoLoginforAdmin = () => {
      const id = localStorage.getItem("voice_admin_uniquId");
      const primaryType = localStorage.getItem("voice_admin_primaryType");
      const accessToken = getAdminAccessToken();
      const refreshToke = getAdminRefreshToken();

      if (
        id &&
        primaryType === VALID_PRIMARY_TYPE &&
        accessToken &&
        refreshToke
      ) {
        navigate("/voiceadmin/dashboard");
      }
    };
    handleAutoLoginforAdmin();
  }, []);

  const handleLogin = async (): Promise<void> => {
    setLoading(true);
    setError(null);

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
        const { accessToken, id, primaryType, name } = response.data;

        if (primaryType === VALID_PRIMARY_TYPE) {
          setAdminAccessToken(accessToken);
          if (response.data.refreshToke)
            setAdminRefreshToken(response.data.refreshToke);
          localStorage.setItem("voice_admin_uniquId", id);
          localStorage.setItem("voice_admin_primaryType", primaryType);
          localStorage.setItem("voice_admin_userName", name);
          localStorage.setItem("voice_admin_accessToken", accessToken);

          message.success({
            content: "Login successful! Redirecting to dashboard...",
            icon: <LoginOutlined />,
            className: "custom-message-success",
          });

          navigate("/voiceadmin/dashboard");
        } else {
          message.error({
            content: "You are not authorised to use this application",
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

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen supports-[height:100dvh]:min-h-[100dvh] bg-[#0f172a] px-3 py-6 sm:p-6 overflow-hidden">
      <div className="pointer-events-none absolute -top-32 -right-32 w-96 h-96 rounded-full bg-blue-600/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-slate-700/20 blur-3xl" />

      <Card
        className="relative w-full max-w-md shadow-2xl rounded-2xl overflow-hidden border border-slate-200 bg-white [&_.ant-card-body]:!p-0"
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-500" />
        <div className="p-5 sm:p-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-[#0f172a] to-[#1e3a8a] border border-blue-900/50 shadow-sm mb-3">
            <RiRobot2Line className="text-sky-300 text-2xl" />
          </div>
          <Title level={3} className="!font-semibold !text-slate-900 !m-0 !text-xl sm:!text-2xl tracking-tight">
            AI Voice Control Center
          </Title>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 mb-0">
            Enterprise Voice Operations · <span className="font-semibold text-blue-600">Priya AI</span>
          </p>
        </div>

        <Form layout="vertical" size="large" onFinish={handleLogin}>
          <Form.Item
            label={
              <span className="text-slate-700 font-medium text-sm">Email Address</span>
            }
            name="email"
            rules={[
              { required: true, message: "Please enter your email" },
              {
                type: "email",
                message: "Please enter a valid email address",
              },
            ]}
            className="mb-4"
          >
            <Input
              prefix={<MailOutlined className="text-slate-400 mr-1.5" />}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="rounded-lg"
            />
          </Form.Item>

          <Form.Item
            label={<span className="text-slate-700 font-medium text-sm">Password</span>}
            name="password"
            rules={[{ required: true, message: "Please enter your password" }]}
            className="mb-6"
          >
            <Input.Password
              prefix={<LockOutlined className="text-slate-400 mr-1.5" />}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="rounded-lg"
            />
          </Form.Item>

          <Form.Item className="mb-2">
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              icon={<LoginOutlined />}
              className="w-full h-11 rounded-lg font-semibold shadow-sm !border-none text-white !bg-gradient-to-r !from-blue-600 !to-indigo-600 hover:!from-blue-700 hover:!to-indigo-700"
            >
              Sign In
            </Button>
          </Form.Item>

          {error && (
            <Alert
              message={error}
              type="error"
              showIcon
              className="mt-4 rounded-lg"
            />
          )}

          <Divider className="my-5">
            <Text className="text-slate-400 text-xs">OR</Text>
          </Divider>

          <div className="text-center flex flex-wrap items-center justify-center gap-1">
            <Text className="text-slate-600 text-sm">Don't have an account?</Text>
            <Link to="/adminRegister">
              <Button
                type="link"
                className="font-semibold text-blue-600 hover:text-blue-700 !px-1"
              >
                Create Account
              </Button>
            </Link>
          </div>
        </Form>
        </div>
      </Card>
    </div>
  );
};

export default Login;
