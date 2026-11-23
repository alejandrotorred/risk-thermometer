// [CODE] Home-screen icon for iPhones (180x180 PNG): the logo on its own ink colour, so the tile fills the icon (lib/logo.ts).
import { ImageResponse } from "next/og";
import { logoDataUri } from "@/lib/logo";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0d1424" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoDataUri()} width={180} height={180} alt="" />
      </div>
    ),
    size,
  );
}
