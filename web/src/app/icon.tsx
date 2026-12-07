import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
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
          borderRadius: "112px",
          border: "14px solid #ffffff",
          fontSize: 330,
          fontWeight: 900,
          letterSpacing: "-26px",
          paddingRight: "24px",
        }}
      >
        F
      </div>
    ),
    { ...size },
  );
}
