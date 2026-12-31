import React, { useEffect, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { partnerHtml } from "./pages/partnerHtml";
import { partnerCustomerHtml } from "./pages/partnerCustomerHtml";
import { partnerAdminHtml } from "./pages/partnerAdminHtml";
import partnerHeroImg from "../assets/partner-hero.jpg";

export type PartnerPortalKind = "partner" | "customer" | "admin";

const PORTAL_META: Record<PartnerPortalKind, { html: string; title: string }> = {
  partner: { html: partnerHtml, title: "AskOxy Partner" },
  customer: { html: partnerCustomerHtml, title: "AskOxy Customer" },
  admin: { html: partnerAdminHtml, title: "AskOxy Partner Admin" },
};

interface PartnerHtmlPageProps {
  portal: PartnerPortalKind;
}

const PartnerHtmlPage: React.FC<PartnerHtmlPageProps> = ({ portal }) => {
  const location = useLocation();
  const meta = PORTAL_META[portal];

  useEffect(() => {
    document.title = meta.title;
  }, [meta.title]);

  const srcDoc = useMemo(() => {
    const isLocal =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    const siteOrigin = isLocal
      ? "https://www.askoxy.ai"
      : window.location.origin;
    const injected = `<script>window.__PARENT_ORIGIN__=${JSON.stringify(
      siteOrigin
    )};window.__PARENT_SEARCH__=${JSON.stringify(
      location.search
    )};window.__PARENT_PATHNAME__=${JSON.stringify(
      location.pathname
    )};</script>`;
    return meta.html
      .replace("<head>", `<head>\n${injected}`)
      .replaceAll("/partner-hero.jpg", partnerHeroImg);
  }, [meta.html, location.search, location.pathname]);

  return (
    <iframe
      title={meta.title}
      srcDoc={srcDoc}
      style={{
        width: "100%",
        height: "100vh",
        border: 0,
        display: "block",
      }}
    />
  );
};

export default PartnerHtmlPage;
