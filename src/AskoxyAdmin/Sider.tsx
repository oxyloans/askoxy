import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Link, useLocation, useNavigate, Outlet } from "react-router-dom";
import {
  FaTachometerAlt,
  FaUser,
  FaSignOutAlt,
  FaDatabase,
  FaPlusCircle,
  FaBars,
  FaTimes,
  FaUserCircle,
  FaClipboardList,
  FaBriefcase,
  FaBuilding,
  FaHeadset,
  FaUsers,
  FaComments,
  FaConciergeBell,
  FaPhone,
  FaRegAddressCard,
  FaChevronDown,
  FaChevronRight,
  FaServer,
  FaChartBar,
  FaQuestionCircle,
  FaStore,
  FaBlog,
  FaBoxes,
  FaRobot,
  FaHandshake,
  FaGift,
  FaTrophy,
  FaUserTie,
  FaLaptopCode,
  FaGraduationCap,
  FaUserPlus,
} from "react-icons/fa";
import { RiFileUserLine } from "react-icons/ri";
import {
  RiAdminLine,
  RiListUnordered,
  RiMapPin2Line,
  RiFileCheckLine,
} from "react-icons/ri";
import {
  MenuUnfoldOutlined,
  MenuFoldOutlined,
  SolutionOutlined,
  BookOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
  EnvironmentOutlined,
  FileTextOutlined,
  LinkedinOutlined,
  IdcardOutlined,
  TeamOutlined,
  CalendarOutlined,
  BankOutlined,
} from "@ant-design/icons";
import { message } from "antd";
import { MdWork } from "react-icons/md";
import { ApartmentOutlined } from "@ant-design/icons";
import { startTokenRefresh, stopTokenRefresh } from "./RefreshToken";
import { useSessionManager } from "./useSessionManage";
import SessionModal from "./SessionModal";
import {
  removeAdminAccessToken,
  removeAdminRefreshToken,
  getAdminAccessToken,
} from "../utils/cookieUtils";

interface SidebarSubItem {
  title: string;
  icon: React.ReactNode;
  link: string;
  roles: string[];
  onClick?: () => void;
}

interface SidebarCategory {
  title: string;
  icon: React.ReactNode;
  items: SidebarSubItem[];
  roles: string[];
}

interface SidebarItem {
  title: string;
  icon: React.ReactNode;
  link: string;
  roles: string[];
  onClick?: () => void;
}

const Sidebar: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const location = useLocation();
  const navigate = useNavigate();
  const primaryType = localStorage.getItem("admin_primaryType");

  const handleLogout = useCallback(() => {
    stopTokenRefresh();
    localStorage.removeItem("admin_primaryType");
    localStorage.removeItem("admin_uniquId");
    localStorage.removeItem("admin_userName");
    removeAdminAccessToken();
    removeAdminRefreshToken();
    localStorage.removeItem("admin_acToken");
    sessionStorage.removeItem("refreshToken");
    navigate("/admin");
  }, [navigate]);

  const {
    showSessionModal,
    refreshing,
    handleContinueSession,
    handleSessionLogout,
  } = useSessionManager(handleLogout);

  useEffect(() => {
    const tokenString = getAdminAccessToken();

    if (!tokenString) {
      navigate("/admin", { replace: true });
      return;
    }

    const primaryType = localStorage.getItem("admin_primaryType");
    if (
      !primaryType ||
      (primaryType !== "HELPDESKSUPERADMIN" && primaryType !== "HELPDESKADMIN")
    ) {
      navigate("/admin", { replace: true });
      startTokenRefresh();
      return () => stopTokenRefresh();
    }
  }, [navigate]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const title =
    primaryType === "HELPDESKSUPERADMIN" ? "Interested Users" : "Dashboard";

  const sidebarCategories = useMemo<SidebarCategory[]>(
    () => [
      {
        title: "Helpdesk Dashboard",
        icon: <FaHeadset className="text-green-400" />,
        roles: ["HELPDESKSUPERADMIN"],
        items: [
          {
            title: "HelpDesk Dashboard",
            icon: <FaTachometerAlt className="text-blue-400" />,
            link: "/admin/helpdashboard",
            roles: ["HELPDESKSUPERADMIN"],
          },
          {
            title: "HelpDesk Team",
            icon: <FaConciergeBell className="text-pink-400" />,
            link: "/admin/helpDeskUsers",
            roles: ["HELPDESKSUPERADMIN"],
          },
          // {
          //   title: "Assistants Dashboard",
          //   icon: <FaRobot className="text-blue-400" />,
          //   link: "/admin/assistants",
          //   roles: ["HELPDESKSUPERADMIN"],
          // },
          {
            title: "Vector Store Dashboard",
            icon: <FaDatabase className="text-teal-400" />,
            link: "/admin/vectorstore",
            roles: ["HELPDESKSUPERADMIN"],
          },
        ],
      },
      {
        title: "AskOxy Users",
        icon: <FaUsers className="text-purple-400" />,
        roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
        items: [
          {
            title: title,
            icon: <FaTachometerAlt className="text-blue-400" />,
            link: "/admin/dashboard",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Registered Users",
            icon: <FaUser className="text-purple-400" />,
            link: "/admin/registeredUsers",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Instagram Leads",
            icon: <FaChartBar className="text-pink-500" />,
            link: "/admin/instagram-leads",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Instagram Campaigns",
            icon: <FaComments className="text-fuchsia-500" />,
            link: "/admin/instagram-campaigns",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Student Registrations",
            icon: <FaGraduationCap className="text-cyan-400" />,
            link: "/admin/student-registrations",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "FD Bucket Data",
            icon: <FaDatabase className="text-emerald-500" />,
            link: "/admin/fd-bucket-data",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Askoxy Assigned Data",
            icon: <FaClipboardList className="text-yellow-400" />,
            link: "/admin/assignedData",
            roles: ["HELPDESKADMIN"],
          },
          {
            title: "Users Recent Orders ",
            icon: <FaClipboardList className="text-yellow-400" />,
            link: "/admin/userOrdersIntegration",
            roles: ["HELPDESKADMIN"],
          },

          {
            title: "Ram Mohan Darisa",
            icon: <FaUserTie className="text-green-500" />,
            link: "/admin/rammohandarisa",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Sudheer Vakkalagadda",
            icon: <FaLaptopCode className="text-purple-500" />,
            link: "/admin/sudheervakkalagadda",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Rotary Data",
            icon: <FaUsers className="text-blue-500" />,
            link: "/admin/rotarydata",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "All AskOxy Users",
            icon: <FaRegAddressCard className="text-green-400" />,
            link: "/admin/dataAssigned",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "All Kukatpally Data",
            icon: <EnvironmentOutlined className="text-green-400" />,
            link: "/admin/kukatpally",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Kukatpally Assign Data",
            icon: <RiFileUserLine className="text-yellow-400" />,
            link: "/admin/kukatpallyassignedData",
            roles: ["HELPDESKADMIN"],
          },
          {
            title: "Advocate Data",
            icon: <BookOutlined className="text-green-400" />,
            link: "/admin/advocates",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "All Talwar Data",
            icon: <SafetyCertificateOutlined className="text-red-500" />,
            link: "/admin/talwardata",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Radha LinkedIn",
            icon: <LinkedinOutlined className="text-blue-600" />,
            link: "/admin/radha-linkedin",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "AMFI Reports",
            icon: <FileTextOutlined className="text-blue-500" />,
            link: "/admin/amfireports",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Naukri Records",
            icon: <SolutionOutlined className="text-blue-500" />,
            link: "/admin/naukri-records",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Tahsildar Records",
            icon: <EnvironmentOutlined className="text-blue-500" />,
            link: "/admin/tahsildar-records",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Active Membership",
            icon: <IdcardOutlined className="text-emerald-500" />,
            link: "/admin/active-membership",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "AMS Lost Customer Data",
            icon: <UserOutlined className="text-orange-500" />,
            link: "/admin/ams-lost-customer-data",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Saksham Data",
            icon: <TeamOutlined className="text-blue-500" />,
            link: "/admin/saksham-data",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "TiE Data",
            icon: <TeamOutlined className="text-emerald-500" />,
            link: "/admin/tie-data",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Two Years Service Data",
            icon: <TeamOutlined className="text-purple-500" />,
            link: "/admin/two-years-service-data",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Unknown Data",
            icon: <TeamOutlined className="text-gray-500" />,
            link: "/admin/unknown-data",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Naukri RAS",
            icon: <TeamOutlined className="text-blue-500" />,
            link: "/admin/naukri-ras",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "K2K Fintech",
            icon: <TeamOutlined className="text-emerald-500" />,
            link: "/admin/k2k-fintech",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "NBFC Data",
            icon: <BankOutlined className="text-cyan-600" />,
            link: "/admin/nbfc-data",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "WAM Data",
            icon: <TeamOutlined className="text-teal-500" />,
            link: "/admin/wam-data",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "All Mumbai Data",
            icon: <ApartmentOutlined className="text-blue-500" />,
            link: "/admin/mumbaidata",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Freelancers Partners",
            icon: <FaHandshake className="text-orange-400" />,
            link: "/admin/partners-dashboard",
            roles: ["HELPDESKSUPERADMIN"],
          },
          {
            title: "Freelance Requirements",
            icon: <RiListUnordered className="text-blue-400" />,
            link: "/admin/freelance-requirements",
            roles: ["HELPDESKSUPERADMIN"],
          },
          {
            title: "Assigned Talwar Data",
            icon: <RiFileCheckLine className="text-red-500" />,
            link: "/admin/assignedtalwarData",
            roles: ["HELPDESKADMIN"],
          },
          {
            title: "Referred Data",
            icon: <FaUsers className="text-blue-500" />,
            link: "/admin/referredData",
            roles: ["HELPDESKADMIN"],
          },
        ],
      },
      {
        title: "Company Related",
        icon: <FaBuilding className="text-cyan-400" />,
        roles: ["HELPDESKSUPERADMIN"],
        items: [
          {
            title: "Add Company Employee",
            icon: <FaUserPlus className="text-cyan-400" />,
            link: "/admin/addcompanyemployeenew",
            roles: ["HELPDESKSUPERADMIN"],
          },
          // {
          //   title: "Employees List",
          //   icon: <FaUsers className="text-emerald-400" />,
          //   link: "/admin/employeeslist",
          //   roles: ["HELPDESKSUPERADMIN"],
          // },
        ],
      },
      {
        title: "League Journey",
        icon: <FaGraduationCap className="text-cyan-400" />,
        roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
        items: [
          {
            title: "Journey Scorecard",
            icon: <FaChartBar className="text-emerald-400" />,
            link: "/admin/journeyscorecard",
            roles: ["HELPDESKSUPERADMIN"],
          },
          {
            title: "League Journey Users",
            icon: <FaUsers className="text-cyan-400" />,
            link: "/admin/leaguejourneyusers",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Add League Journey",
            icon: <FaPlusCircle className="text-yellow-400" />,
            link: "/admin/addleaguejourney",
            roles: ["HELPDESKSUPERADMIN"],
          },

          {
            title: "Journey vs Campaigns vs Interested Users",
            icon: <FaUsers className="text-sky-400" />,
            link: "/admin/journeyvscampaignsvsinteresteusers",
            roles: ["HELPDESKSUPERADMIN"],
          },
        ],
      },
      {
        title: "Services/Blogs & Jobs",
        icon: <FaServer className="text-orange-400" />,
        roles: ["HELPDESKSUPERADMIN"],
        items: [
          {
            title: "Add Service / Product",
            icon: <FaStore className="text-green-400" />,
            link: "/admin/campaignsadd",
            roles: ["HELPDESKSUPERADMIN"],
          },
          {
            title: "Company Products & Services",
            icon: <FaBoxes className="text-cyan-400" />,
            link: "/admin/company-product-services",
            roles: ["HELPDESKSUPERADMIN"],
          },
          {
            title: "Add We are hiring",
            icon: <FaBriefcase className="text-green-400" />,
            link: "/admin/wearehiringadd",
            roles: ["HELPDESKSUPERADMIN"],
          },

          {
            title: "All Role Based Blogs",
            icon: <RiListUnordered className="text-purple-400" />,
            link: "/admin/allroleblogs",
            roles: ["HELPDESKSUPERADMIN"],
          },
          {
            title: "Send Poll Based Rewards",
            icon: <FaGift className="text-amber-400" />,
            link: "/admin/sendpollbasedrewards",
            roles: ["HELPDESKSUPERADMIN"],
          },
          {
            title: "View Poll Based Rewards",
            icon: <FaTrophy className="text-yellow-400" />,
            link: "/admin/viewpollbasedrewards",
            roles: ["HELPDESKSUPERADMIN"],
          },
          {
            title: "Add Blog",
            icon: <FaBlog className="text-green-400" />,
            link: "/admin/addblogs",
            roles: ["HELPDESKSUPERADMIN"],
          },
          {
            title: "Add Jobs",
            icon: <MdWork className="text-green-400" />,
            link: "/admin/addjobs",
            roles: ["HELPDESKSUPERADMIN"],
          },
          {
            title: "All Job Details",
            icon: <SolutionOutlined style={{ color: "#ffff" }} />,
            link: "/admin/alljobdetails",
            roles: ["HELPDESKSUPERADMIN"],
          },
          {
            title: "Applied Jobs by Users",
            icon: <UserOutlined style={{ color: "#ffff" }} />,
            link: "/admin/userAppliedJobs",
            roles: ["HELPDESKSUPERADMIN"],
          },
          {
            title: "Interested Candidates",
            icon: <FaUsers className="text-cyan-400" />,
            link: "/admin/interested-candidates",
            roles: ["HELPDESKSUPERADMIN"],
          },
          {
            title: "Agent Automation",
            icon: <FaRobot className="text-blue-400" />,
            link: "/admin/agent-automation",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "All Service & Blogs Details",
            icon: <RiListUnordered className="text-purple-400" />,
            link: "/admin/allcampaignsdetails",
            roles: ["HELPDESKSUPERADMIN"],
          },
        ],
      },
      {
        title: "Business Card Events",
        icon: <IdcardOutlined  className="text-blue-400" />,
        roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
        items: [
          {
            title: "Event Details",
            icon: <CalendarOutlined  className="text-blue-400" />,
            link: "/admin/event-details",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
        ]
      },
      {
        title: "Stats & Stock",
        icon: <FaChartBar className="text-indigo-400" />,
        roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
        items: [
          {
            title: "Orders stats",
            icon: <FaChartBar className="text-blue-400" />,
            link: "/admin/orderstats",
            roles: ["HELPDESKSUPERADMIN"],
          },
          {
            title: "Orders Report",
            icon: <FaClipboardList className="text-blue-400" />,
            link: "/admin/orderReport",
            roles: ["HELPDESKSUPERADMIN"],
          },
          {
            title: "Stock update",
            icon: <FaBoxes className="text-blue-400" />,
            link: "/admin/updatestock",
            roles: ["HELPDESKSUPERADMIN"],
          },
          {
            title: "Orders by Pincode",
            icon: <RiMapPin2Line className="text-purple-400" />,
            link: "/admin/pincodeorders",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
        ],
      },
      {
        title: "CBS Data",
        icon: <FaGraduationCap className="text-teal-400" />,
        roles: ["HELPDESKSUPERADMIN"],
        items: [
          {
            title: "CBS Data",
            icon: <FaGraduationCap className="text-teal-400" />,
            link: "/admin/cbsdata",
            roles: ["HELPDESKSUPERADMIN"],
          },
        ],
      },
      {
        title: "Queries & Feedback",
        icon: <FaQuestionCircle className="text-cyan-400" />,
        roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
        items: [
          {
            title: "All Queries",
            icon: <FaDatabase className="text-yellow-400" />,
            link: "/admin/allqueries",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
        ],
      },
      {
        title: "Lender Callbacks",
        icon: <FaComments className="text-pink-400" />,
        roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
        items: [
          {
            title: "Lender Calling Follow-ups",
            icon: <FaHeadset className="text-emerald-400" />,
            link: "/admin/lender-calling-followups",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "Super Admin Comments",
            icon: <RiAdminLine className="text-purple-400" />,
            link: "/admin/superAdminComments",
            roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
          },
          {
            title: "My Calls",
            icon: <FaPhone className="text-blue-400" />,
            link: "/admin/todaycalls",
            roles: ["HELPDESKADMIN"],
          },
        ],
      },
    ],
    [title],
  );

  const standaloneItems: SidebarItem[] = [
    {
      title: "Logout",
      icon: <FaSignOutAlt className="text-white" />,
      link: "/admin",
      roles: ["HELPDESKSUPERADMIN", "HELPDESKADMIN"],
      onClick: handleLogout,
    },
  ];

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  const isCategoryActive = (category: SidebarCategory) => {
    return category.items.some(
      (item) => item.roles.includes(userRole!) && isActive(item.link),
    );
  };

  const isCategoryExpanded = (categoryTitle: string) => {
    return expandedCategories.includes(categoryTitle);
  };

  useEffect(() => {
    if (
      !primaryType ||
      primaryType === undefined ||
      (primaryType !== "HELPDESKSUPERADMIN" && primaryType !== "HELPDESKADMIN")
    ) {
      message.info("Your not Supposed to Login to the SuperAdmin");
      navigate("/admin");
      return;
    }

    setUserRole(primaryType);
  }, [navigate, primaryType]);

  useEffect(() => {
    if (!userRole) return;

    const activeCategory = sidebarCategories.find((category) =>
      category.items.some(
        (item) => item.roles.includes(userRole) && isActive(item.link),
      ),
    );

    if (!activeCategory) return;

    setExpandedCategories([activeCategory.title]);
  }, [location.pathname, userRole, sidebarCategories]);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;

      setIsMobile(mobile);

      if (!mobile) {
        setIsMobileOpen(false);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const toggleCollapse = () => {
    setCollapsed((prev) => !prev);
  };

  const toggleMobileMenu = () => {
    setIsMobileOpen((prev) => !prev);
    if (isMobile) {
      setCollapsed(false);
    }
  };

  const toggleCategory = (categoryTitle: string) => {
    setExpandedCategories((prev) => {
      if (prev.includes(categoryTitle)) {
        return [];
      }

      return [categoryTitle];
    });
  };

  const handleCategoryClick = (categoryTitle: string) => {
    if (collapsed && !isMobile) {
      setCollapsed(false);
      setExpandedCategories([categoryTitle]);
      return;
    }

    toggleCategory(categoryTitle);
  };

  if (!userRole) {
    return null;
  }

  const visibleCategories = sidebarCategories.filter(
    (category) =>
      category.roles.includes(userRole) &&
      category.items.some((item) => item.roles.includes(userRole)),
  );

  const visibleStandaloneItems = standaloneItems.filter((item) =>
    item.roles.includes(userRole),
  );

  return (
    <>
      <style>{`
        .sidebar-scroll {
          scrollbar-width: thin;
          scrollbar-color: rgba(148, 163, 184, 0.4) transparent;
        }
        .sidebar-scroll::-webkit-scrollbar {
          width: 6px;
        }
        .sidebar-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .sidebar-scroll::-webkit-scrollbar-thumb {
          background-color: rgba(148, 163, 184, 0.4);
          border-radius: 9999px;
        }
        .sidebar-scroll::-webkit-scrollbar-thumb:hover {
          background-color: rgba(148, 163, 184, 0.65);
        }
      `}</style>

      {showSessionModal && (
        <div style={{ zIndex: 9999, position: "fixed" }}>
          <SessionModal
            visible={showSessionModal}
            loading={refreshing}
            onContinue={handleContinueSession}
            onLogout={handleSessionLogout}
          />
        </div>
      )}

      <div className="min-h-screen bg-white">
        {isMobileOpen && isMobile && (
          <div
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px] transition-opacity duration-300"
            onClick={() => setIsMobileOpen(false)}
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-50 h-dvh transform overflow-hidden bg-gray-800 transition-all duration-300 ease-in-out
            ${
              isMobile
                ? isMobileOpen
                  ? "translate-x-0"
                  : "-translate-x-full"
                : "translate-x-0"
            }
            ${
              isMobile
                ? "w-[86vw] max-w-72"
                : collapsed && !isMobileOpen
                  ? "w-20"
                  : "w-64"
            }
          `}
          style={{
            boxShadow: "2px 0 15px rgba(0,0,0,0.15)",
          }}
        >
          <div className="relative flex h-16 flex-col items-center justify-center border-b border-gray-700 bg-gray-900">
            {isMobile && isMobileOpen && (
              <button
                type="button"
                onClick={() => setIsMobileOpen(false)}
                className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl border border-gray-700 bg-gray-800 text-white transition hover:bg-gray-700 focus:outline-none focus:ring-4 focus:ring-blue-500/30"
                aria-label="Close sidebar"
              >
                <FaTimes className="h-4 w-4" />
              </button>
            )}

            <div className="text-center font-bold">
              <span className="text-xl text-gray-50">
                {collapsed && !isMobileOpen ? "OXY" : "ASKOXY.AI"}
              </span>
            </div>
            <div className="mt-1 text-center font-bold">
              {userRole === "HELPDESKADMIN" ? (
                <>
                  <span className="text-green-400">
                    {collapsed && !isMobileOpen ? "H" : "HELPDESK"}
                  </span>{" "}
                  <span className="text-yellow-400">
                    {collapsed && !isMobileOpen ? "" : "PANEL"}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-green-400">
                    {collapsed && !isMobileOpen ? "A" : "ADMIN"}
                  </span>{" "}
                  <span className="text-yellow-400">
                    {collapsed && !isMobileOpen ? "" : "PANEL"}
                  </span>
                </>
              )}
            </div>
          </div>

          <nav className="mt-2 px-2">
            <ul
              className="sidebar-scroll max-h-[calc(100dvh-150px)] space-y-1 overflow-x-hidden overflow-y-auto overscroll-contain pr-1 pb-24
              sm:max-h-[calc(100dvh-150px)]"
            >
              {visibleCategories.map((category, categoryIndex) => {
                const categoryItems = category.items.filter((item) =>
                  item.roles.includes(userRole!),
                );

                if (categoryItems.length === 0) return null;

                const isExpanded = isCategoryExpanded(category.title);
                const isActiveCat = isCategoryActive(category);

                return (
                  <li key={categoryIndex} className="mb-1">
                    <div
                      className={`group relative flex cursor-pointer items-center overflow-hidden rounded-lg px-3 py-2 text-sm transition-all duration-300 hover:shadow-md
                        ${
                          isActiveCat
                            ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg"
                            : "text-white hover:bg-white hover:text-gray-800 hover:shadow-md"
                        }`}
                      onClick={() => handleCategoryClick(category.title)}
                    >
                      <span
                        className={`z-10 text-lg transition-all duration-300 ${
                          collapsed ? "ml-1" : "ml-0"
                        }`}
                      >
                        {React.cloneElement(
                          category.icon as React.ReactElement,
                          {
                            className: isActiveCat
                              ? "text-white"
                              : "text-white group-hover:text-gray-800 transition-colors duration-300",
                          },
                        )}
                      </span>

                      {collapsed && !isMobileOpen ? (
                        <span className="pointer-events-none absolute left-full z-50 ml-2 whitespace-nowrap rounded-md border border-gray-600 bg-gray-900 px-3 py-2 text-xs text-white opacity-0 shadow-lg transition-all duration-300 group-hover:opacity-100">
                          {category.title}
                        </span>
                      ) : (
                        <>
                          <span
                            className={`z-10 ml-2 flex-1 truncate transition-colors duration-300 ${
                              isActiveCat
                                ? "text-white"
                                : "text-white group-hover:text-gray-800"
                            }`}
                          >
                            {category.title}
                          </span>
                          <span className="z-10 ml-2 transition-all duration-300">
                            {isExpanded ? (
                              <FaChevronDown
                                className={`text-sm transition-all duration-300 ${
                                  isActiveCat
                                    ? "text-white"
                                    : "text-white group-hover:text-gray-800"
                                }`}
                              />
                            ) : (
                              <FaChevronRight
                                className={`text-sm transition-all duration-300 ${
                                  isActiveCat
                                    ? "text-white"
                                    : "text-white group-hover:text-gray-800"
                                }`}
                              />
                            )}
                          </span>
                        </>
                      )}

                      {!isActiveCat && (
                        <div className="absolute inset-0 rounded-lg bg-white opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                      )}
                    </div>

                                        <div
                      className={`grid transition-all duration-300 ease-in-out ${
                        isExpanded && !collapsed
                          ? "mt-1 grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <ul className="ml-4 space-y-1 border-l-2 border-gray-600 pl-3">
                          {categoryItems.map((item, itemIndex) => (
                            <li key={itemIndex}>
                              <Link
                                to={item.link}
                                className={`group relative flex items-center overflow-hidden rounded-lg px-3 py-2 text-sm transition-all duration-300 hover:shadow-md
                                  ${
                                    isActive(item.link)
                                      ? "bg-gradient-to-r from-blue-700 to-blue-800 text-white shadow-lg"
                                      : "text-white hover:bg-white hover:text-gray-800 hover:shadow-md"
                                  }`}
                                onClick={(e) => {
                                  if (item.onClick) {
                                    e.preventDefault();
                                    item.onClick();
                                  } else if (isMobile && isMobileOpen) {
                                    setIsMobileOpen(false);
                                  }
                                }}
                              >
                                <span className="z-10 mr-3 text-sm transition-all duration-300">
                                  {React.cloneElement(
                                    item.icon as React.ReactElement,
                                    {
                                      className: isActive(item.link)
                                        ? "text-white"
                                        : "text-white group-hover:text-gray-800 transition-colors duration-300",
                                    },
                                  )}
                                </span>
                                <span
                                  className={`z-10 truncate text-sm font-medium transition-colors duration-300 ${
                                    isActive(item.link)
                                      ? "text-white"
                                      : "text-white group-hover:text-gray-800"
                                  }`}
                                >
                                  {item.title}
                                </span>
                                {isActive(item.link) && (
                                  <div className="absolute right-2 z-10 h-6 w-1 rounded-full bg-blue-300" />
                                )}

                                {!isActive(item.link) && (
                                  <div className="absolute inset-0 rounded-lg bg-white opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                                )}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </li>
                );
              })}

              {visibleStandaloneItems.map((item, index) => (
                <li key={`standalone-${index}`} className="mt-4">
                  <Link
                    to={item.link}
                    className={`group relative flex items-center overflow-hidden rounded-lg px-3 py-2 text-sm transition-all duration-300 hover:shadow-md
                      ${
                        isActive(item.link)
                          ? "bg-gradient-to-r from-blue-700 to-blue-800 text-white shadow-lg"
                          : "text-white hover:bg-white hover:text-gray-800 hover:shadow-md"
                      }`}
                    onClick={(e) => {
                      if (item.onClick) {
                        e.preventDefault();
                        item.onClick();
                      } else if (isMobile && isMobileOpen) {
                        setIsMobileOpen(false);
                      }
                    }}
                  >
                    <span
                      className={`z-10 text-lg transition-all duration-300 ${
                        collapsed ? "ml-1" : "ml-0"
                      }`}
                    >
                      {React.cloneElement(item.icon as React.ReactElement, {
                        className: isActive(item.link)
                          ? "text-white"
                          : "text-white group-hover:text-gray-800 transition-colors duration-300",
                      })}
                    </span>
                    {collapsed && !isMobileOpen ? (
                      <span className="pointer-events-none absolute left-full z-50 ml-2 whitespace-nowrap rounded-md border border-gray-600 bg-gray-900 px-3 py-2 text-xs text-white opacity-0 shadow-lg transition-all duration-300 group-hover:opacity-100">
                        {item.title}
                      </span>
                    ) : (
                      <span
                        className={`z-10 ml-3 truncate text-base font-medium transition-colors duration-300 ${
                          isActive(item.link)
                            ? "text-white"
                            : "text-white group-hover:text-gray-800"
                        }`}
                      >
                        {item.title}
                      </span>
                    )}
                    {isActive(item.link) && !collapsed && (
                      <div className="absolute right-3 z-10 h-6 w-1 rounded-full bg-blue-300" />
                    )}

                    {!isActive(item.link) && (
                      <div className="absolute inset-0 rounded-lg bg-white opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {(!collapsed || isMobileOpen) && (
            <div className="absolute bottom-0 left-0 right-0 border-t border-gray-600 bg-gray-800 p-4">
              <div className="flex items-center rounded-lg bg-gray-700 px-3 py-3 text-sm text-white">
                <FaUserCircle className="mr-3 text-lg text-blue-400" />
                <span className="font-semibold">
                  {localStorage.getItem("admin_userName")?.toUpperCase()}
                </span>
              </div>
            </div>
          )}
        </aside>

        <header
          className="fixed right-0 top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-3 shadow-lg sm:px-6"
          style={{
            width: isMobile
              ? "100%"
              : `calc(100% - ${collapsed && !isMobileOpen ? "80px" : "256px"})`,
            marginLeft: isMobile
              ? "0"
              : collapsed && !isMobileOpen
                ? "80px"
                : "256px",
            transition: "margin-left 0.3s ease-in-out, width 0.3s ease-in-out",
          }}
        >
          <div className="flex items-center">
            <button
              type="button"
              onClick={isMobile ? toggleMobileMenu : toggleCollapse}
              className="rounded-xl p-3 text-gray-600 transition-all duration-300 hover:bg-gray-100 hover:text-gray-900 hover:shadow-md hover:scale-105"
              aria-label={isMobile ? "Toggle mobile menu" : "Toggle sidebar"}
            >
              {isMobile ? (
                isMobileOpen ? (
                  <FaTimes className="h-5 w-5" />
                ) : (
                  <FaBars className="h-5 w-5" />
                )
              ) : collapsed ? (
                <MenuUnfoldOutlined style={{ fontSize: "20px" }} />
              ) : (
                <MenuFoldOutlined style={{ fontSize: "20px" }} />
              )}
            </button>
          </div>

          <div className="flex items-center space-x-4">
            <div
              onClick={handleLogout}
              className="flex cursor-pointer items-center rounded-lg px-4 py-2 text-gray-600 transition-all duration-300 hover:bg-gray-100 hover:text-gray-900 hover:shadow-md hover:scale-105"
            >
              <FaSignOutAlt className="mr-2" />
              <span className="hidden text-sm font-medium sm:inline">
                Log out
              </span>
            </div>
          </div>
        </header>

        <div className="h-16 w-full" />

        <div
          className={`bg-white transition-all duration-300 ease-in-out ${
            isMobile ? "ml-0" : collapsed ? "md:ml-20" : "md:ml-64"
          }`}
          style={{
            minHeight: "calc(100vh - 64px)",
            paddingBottom: "2rem",
          }}
        >
          <main className="bg-white p-3 sm:p-4 lg:p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
