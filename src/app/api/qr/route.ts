import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url");
  const format = (req.nextUrl.searchParams.get("format") || "svg").toLowerCase();

  if (!url || (!url.startsWith("http://") && !url.startsWith("https://"))) {
    return NextResponse.json({ error: "Valid http/https url parameter is required" }, { status: 400 });
  }

  try {
    if (format === "png") {
      const buffer = await QRCode.toBuffer(url, {
        width: 512,
        margin: 2,
        color: { dark: "#0f172a", light: "#ffffff" },
      });
      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    const svg = await QRCode.toString(url, {
      type: "svg",
      width: 320,
      margin: 1,
      color: { dark: "#0f172a", light: "#ffffff" },
    });

    return new NextResponse(svg, {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to generate QR code" }, { status: 500 });
  }
}
