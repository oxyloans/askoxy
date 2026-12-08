import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "../store";
import {
  ArrowUp,
  Facebook,
  Instagram,
  Linkedin,
  MapPin,
  Mail,
  Phone,
  Youtube,
} from "lucide-react";
import { FaXTwitter } from "react-icons/fa6"; // Updated Twitter (X) logo
import { SiThreads } from "react-icons/si"; // Threads icon
import Logo from "../assets/img/askoxylogonew.webp";

const Footer: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();

  const reduxUserId = useSelector(
    (state: RootState) => state.auth?.userId || state.auth?.accessToken
  );
  const isLoggedIn = Boolean(
    reduxUserId ||
      (typeof window !== "undefined" &&
        (localStorage.getItem("userId") || localStorage.getItem("accessToken")))
  );

  const LOGIN_URL = "/whatsapplogin";

  // ✅ Login-check navigation
  const handleProtectedNavigation = (redirectPath: string) => {
    try {
      setIsLoading(true);
      const userId = localStorage.getItem("userId");

      if (userId) {
        // already logged in → go directly
        navigate(redirectPath);
      } else {
        // not logged in → save redirect path then go to login
        sessionStorage.setItem("redirectPath", redirectPath);
        window.location.href = LOGIN_URL;
      }
    } catch (error) {
      console.error("Navigation error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const socialLinks = [
    {
      icon: <Facebook className="h-4 w-4" aria-hidden="true" />,
      href: "https://www.facebook.com/profile.php?id=61572388385568",
      label: "Facebook",
      iconColor: "#1877F2",
    },
    {
      icon: <Instagram className="h-4 w-4" aria-hidden="true" />,
      href: "https://www.instagram.com/askoxy.ai/",
      label: "Instagram",
      iconColor: "#E4405F",
    },
    {
      icon: <Linkedin className="h-4 w-4" aria-hidden="true" />,
      href: "https://www.linkedin.com/company/askoxy/posts/?viewAsMember=true",
      label: "LinkedIn",
      iconColor: "#0A66C2",
    },
    {
      icon: <FaXTwitter className="h-4 w-4" role="presentation" aria-hidden="true" />,
      href: "https://x.com/RadhakrishnaIND/status/1951525686373421101",
      label: "FaXTwitter",
      iconColor: "#000000",
    },
    {
      icon: <Youtube className="h-4 w-4" aria-hidden="true" />,
      href: "https://www.youtube.com/@tvradhakrishna",
      label: "YouTube",
      iconColor: "#FF0000",
    },
    {
      icon: <SiThreads className="h-4 w-4" role="presentation" aria-hidden="true" />,
      href: "https://www.threads.com/settings/privacy?xmt=AQF02yNlcF0wi_nY3YiPVrIwoiDNSbMz5GuUGncZYLVu87A",
      label: "Threads",
      iconColor: "#000000",
    },
  ];

  const services = [
    {
      name: "AI & GEN AI Training",
      redirectPath: "/main/services/freeai-genai",
    },
    { name: "Legal Knowledge", redirectPath: "/main/services/legalservice" },
    { name: "Study Abroad", path: "/studyabroad" }, // direct link
    { name: "My Rotary", redirectPath: "/main/services/myrotary" },
    { name: "90 Days Plan", redirectPath: "/90dayjobplan" },
    { name: "Bharat AI Store", redirectPath: "/bharath-aistore" },
    { name: "We Are Hiring", redirectPath: "/wearehiring" },
  ];

  const contactInfo = [
    {
      icon: <MapPin className="h-4 w-4" />,
      content:
        "OXYKART TECHNOLOGIES PVT LTD, CC-02, Indu Fortune Fields, KPHB, Hyderabad, Telangana - 500085",

      type: "map",
    },
    {
      icon: <MapPin className="h-4 w-4" />,
      content:
        "AI Research Center, Entrance D, SE02 Concourse, Miyapur Metro Station, Hyderabad, Telangana 500049",

      type: "map",
    },
    {
      icon: <Mail className="h-4 w-4" />,
      content: "support@askoxy.ai",
      type: "email",
    },
    {
      icon: <Phone className="h-4 w-4 mb-1" />,
      content: "040 4189 7778",
      type: "phone",
    },
    {
      icon: <Phone className="h-4 w-4 mb-1" />,
      content: "+91 81432 71103",
      type: "phone",
    },
    {
      icon: <Phone className="h-4 w-4 mb-1" />,
      content: "+91 89196 36330",
      type: "phone",
    },
  ];

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const footerEcosystemLinks = [
    { label: "TVRADHAKRISHNA.COM", href: "https://tvradhakrishna.com/" },
    { label: "BLOGS", href: "https://www.askoxy.ai/myblogs" },
    { label: "JOBS", href: "https://www.askoxy.ai/viewjobdetails/default/ALL" },
    { label: "RADHAI", href: "https://www.askoxy.ai/radhAI" },
    { label: "OXYNEWS", href: "https://www.askoxy.ai/oxynews" },
    { label: "OXYJOURNEYS", href: "https://www.oxyjourneys.com/" },
    { label: "BUY GOLD & SILVER", href: "https://www.oxygold.ai/" },
    { label: "LENDER", href: "https://www.user.oxyloans.com/register" },
    {
      label: "BORROWER",
      href: "https://www.user.oxyloans.com/borrower_register",
    },
    {
      label: "OXYBRICKS",
      href: "https://www.oxybricks.world/interact/register/",
    },
    { label: "STUDY ABROAD", href: "https://www.askoxy.ai/studyabroad" },
    { label: "BHARATH AI STORE", href: "https://www.askoxy.ai/bharath-aistore" },
    { label: "OXYGLOBAL.TECH", href: "https://www.oxyglobal.tech/" },
    { label: "OXYCHAIN", href: "http://bmv.money:2750/" },
    { label: "OXYFINSERV", href: "https://www.oxyfinserv.com/" },
    { label: "OXYLOANS", href: "https://oxyloans.com/" },
    { label: "DRAMA.MONEY", href: "https://drama.money/" },
    { label: "OXYTALENT", href: "https://www.oxytalent.com" },
    { label: "GCCMATE", href: "https://www.askoxy.ai/gccmate" },
    { label: "OXYJET.CLUB", href: "https://www.oxyjet.club/" },
  ];

  return (
    <footer className="bg-white">
      <div className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <div className="space-y-3">
            <img
              src={Logo}
              alt="ASKOXY.AI Logo"
              width={128}
              height={48}
              className="h-12 w-auto object-contain"
            />
            <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">
              ASKOXY.AI offers unlimited ChatGPT prompts, empowering innovation
              without cost barriers.
            </p>
            <div className="flex space-x-3 mt-2">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="inline-flex items-center justify-center rounded-full w-8 h-8 transition-transform hover:scale-110 bg-gray-100"
                  style={{
                    color: social.iconColor,
                  }}
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Services */}
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-gray-900">
              Our Services
            </h3>
            <nav className="space-y-1">
              {services.map((service) =>
                service.path ? (
                  // ✅ Study Abroad → direct
                  <Link
                    key={service.name}
                    to={service.path}
                    className="block py-1 min-h-[28px] text-xs sm:text-sm text-gray-900 hover:text-purple-600 transition-colors duration-200"
                  >
                    {service.name}
                  </Link>
                ) : (
                  // ✅ Protected services
                  <button
                    key={service.name}
                    onClick={() =>
                      handleProtectedNavigation(service.redirectPath!)
                    }
                    className="block py-1 min-h-[28px] text-left text-xs sm:text-sm text-gray-900 hover:text-purple-600 transition-colors duration-200 w-full"
                    disabled={isLoading}
                  >
                    {service.name}
                  </button>
                ),
              )}
            </nav>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-semibold text-gray-900">
              Contact Us
            </h3>

            <div className="space-y-3 pt-1">
              {contactInfo
                .filter((info) => info.type !== "phone")
                .map((info, index) => (
                  <div key={index} className="flex items-start gap-2">
                    <div
                      className="inline-flex items-center justify-center rounded-full w-8 h-8 bg-gray-100 flex-shrink-0 mt-0.5"
                      style={{
                        color:
                          info.type === "map"
                            ? "#10B981"
                            : info.type === "email"
                              ? "#F59E0B"
                              : "#6B7280",
                      }}
                    >
                      {info.icon}
                    </div>

                    {info.type === "map" ? (
                      <a
                        href={info.content}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs sm:text-sm text-gray-600 leading-tight"
                      >
                        {info.content}
                      </a>
                    ) : (
                      <a
                        href={`mailto:${info.content}`}
                        className="text-xs sm:text-sm pt-2 text-gray-600 hover:text-purple-600 transition-colors duration-200"
                      >
                        {info.content}
                      </a>
                    )}
                  </div>
                ))}

              {/* ✅ Phones (side-by-side + single icon, comma-separated with Toll Free highlighted) */}
              {contactInfo.some((info) => info.type === "phone") && (
                <div className="flex items-start gap-2">
                  <div
                    className="inline-flex items-center justify-center rounded-full w-8 h-8 bg-gray-100 flex-shrink-0 mt-0.5"
                    style={{ color: "#3B82F6" }}
                  >
                    <Phone className="h-4 w-4 mb-1" />
                  </div>

                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1.5 pt-1">
                    {contactInfo
                      .filter((info) => info.type === "phone")
                      .map((phone, index, arr) => {
                        const isTollFree =
                          phone.content.includes("040 4189 7778");
                        return (
                          <span
                            key={index}
                            className="inline-flex items-center"
                          >
                            {isTollFree ? (
                              <a
                                href={`tel:${phone.content.replace(/\s+/g, "")}`}
                                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0d2e63] hover:text-purple-600 transition-colors duration-200 whitespace-nowrap"
                                title="Call Toll Free: 040 4189 7778 (24/7)"
                              >
                                <span className="relative flex h-2 w-2 shrink-0">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                </span>
                                <span>Toll Free: {phone.content}</span>
                                <span className="text-[11px] font-bold text-[#15803d]">
                                  (24/7)
                                </span>
                              </a>
                            ) : (
                              <a
                                href={`tel:${phone.content.replace(/\s+/g, "")}`}
                                className="text-xs sm:text-sm text-gray-600 hover:text-purple-600 transition-colors duration-200 whitespace-nowrap"
                              >
                                {phone.content}
                              </a>
                            )}
                            {index < arr.length - 1 && (
                              <span className="text-gray-500 text-xs sm:text-sm ml-1 mr-0.5">
                                ,
                              </span>
                            )}
                          </span>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mobile App */}
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-gray-900">
              Get Our App
            </h3>
            <p className="text-xs sm:text-sm text-gray-600">
              Download ASKOXY.AI for a seamless experience.
            </p>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 mt-1">
              <a
                href="https://apps.apple.com/in/app/oxyrice-rice-grocery-delivery/id6738732000"
                target="_blank"
                rel="noopener noreferrer"
              >
                <img
                  src="https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg"
                  alt="Download on the App Store"
                  width={128}
                  height={40}
                  className="w-28 sm:w-32 h-auto"
                />
              </a>
              <a
                href="https://play.google.com/store/apps/details?id=com.oxyrice.oxyrice_customer"
                target="_blank"
                rel="noopener noreferrer"
              >
                <img
                  src="https://s2.rdbuz.com/web/images/homeV2/appinstall/playStore.svg"
                  alt="Get it on Google Play"
                  width={128}
                  height={40}
                  className="w-28 sm:w-32 h-auto"
                />
              </a>
            </div>
          </div>
        </div>

        {/* Ecosystem Links - Only displayed without login */}
        {!isLoggedIn && (
          <div className="border-t border-gray-200 mt-8 pt-8">
            <div className="flex flex-wrap items-center justify-center gap-x-5 sm:gap-x-7 md:gap-x-8 gap-y-2.5 sm:gap-y-3 max-w-6xl mx-auto text-center px-4">
              {footerEcosystemLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs sm:text-[13px] font-semibold text-gray-700 hover:text-purple-600 transition-colors uppercase tracking-wider whitespace-nowrap"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Footer Bottom */}
        <div className="border-t border-gray-200 mt-8 pt-6 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs sm:text-sm text-gray-600">
          <span>
            © 2024-{currentYear} <span className="font-medium">ASKOXY.AI</span>.
            All rights reserved.
          </span>
          <span>CIN: U72900TG2020PTC142391</span>
          <div className="flex flex-wrap justify-center sm:justify-start gap-2">
            <Link
              to="/termsandconditions"
              className="hover:text-purple-600 transition-colors duration-200"
            >
              Terms & Conditions
            </Link>
            <Link
              to="/privacypolicy"
              className="hover:text-purple-600 transition-colors duration-200"
            >
              Privacy Policy
            </Link>
            <Link
              to="/contactus"
              className="hover:text-purple-600 transition-colors duration-200"
            >
              Contact Us
            </Link>
          </div>
          <button
            onClick={scrollToTop}
            className="flex items-center hover:text-purple-600 transition-colors mt-2 sm:mt-0 group cursor-pointer"
            aria-label="Scroll to top"
          >
            <span className="mr-1.5">Back to top</span>
            <ArrowUp className="w-3.5 h-3.5 transform group-hover:-translate-y-0.5 transition-transform" />
          </button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
