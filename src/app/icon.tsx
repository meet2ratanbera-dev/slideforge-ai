import { ImageResponse } from "next/og";

export const size = {
  width: 64,
  height: 64,
};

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
          backgroundColor: "#111318",
          borderRadius: 14,
        }}
      >
        <svg width="40" height="40" viewBox="0 0 32 32" fill="none">
          {/* Layered architectural knowledge planes */}
          <path d="M5 10.5L17 5L27 10.5L15 16L5 10.5Z" fill="#536DFE" />
          <path d="M5 16.5L15 22L27 16.5" stroke="#79A99C" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8 22.5L15 26.5L24 21.5" stroke="#F8F8F5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
