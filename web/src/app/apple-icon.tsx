import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#050505",
          color: "#ffffff",
          borderRadius: "38px",
          border: "6px solid #ffffff",
          fontSize: 116,
          fontWeight: 900,
          letterSpacing: "-10px",
          paddingRight: "8px",
        }}
      >
        F
      </div>
    ),
    { ...size },
  );
}
