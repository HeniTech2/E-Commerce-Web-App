import { useStorefrontTheme } from "../context/StorefrontThemeContext";
import { cldBgUrl } from "../lib/cloudinary";

const StorefrontBackground = ({ children }) => {
  const { storefrontBgUrl, storefrontBgOverlay } = useStorefrontTheme();

  if (!storefrontBgUrl) {
    return <>{children}</>;
  }

  return (
    <div style={{ position: "relative", minHeight: "100vh" }}>
      {/* Fixed background image (served from Cloudinary, optimised) */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          backgroundImage: `url('${cldBgUrl(storefrontBgUrl, 1920)}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      {/* Blush overlay for readability */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 1,
          background: `rgba(253, 242, 244, ${storefrontBgOverlay ?? 0.35})`,
        }}
      />
      {/* Page content on top */}
      <div style={{ position: "relative", zIndex: 2 }}>{children}</div>
    </div>
  );
};

export default StorefrontBackground;