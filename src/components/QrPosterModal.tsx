"use client";

import React, { useMemo, useState } from "react";
import { Download, Loader2, Printer, X } from "lucide-react";
import { getShopTheme } from "@/lib/themes";
import type { ShopTemplate } from "@/lib/types";

interface QrPosterModalProps {
  open: boolean;
  onClose: () => void;
  shopName: string;
  shopSlug?: string;
  form20: string;
  form21: string;
  liveUrl: string;
  displayUrl?: string;
  template?: ShopTemplate;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function QrPosterModal({
  open,
  onClose,
  shopName,
  shopSlug,
  form20,
  form21,
  liveUrl,
  displayUrl,
  template = "emerald",
}: QrPosterModalProps) {
  const [imgError, setImgError] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [tagline, setTagline] = useState("Scan to Verify Licence & Medicine Stock");
  const [hindiLine, setHindiLine] = useState("लाइसेंस और दवा स्टॉक देखने के लिए स्कैन करें");
  const theme = getShopTheme(template);

  // Guarantee the QR encodes a real reachable URL (never localhost when deployed)
  const resolvedUrl = useMemo(() => {
    if (typeof window !== "undefined") {
      if (
        liveUrl &&
        !liveUrl.includes("localhost") &&
        !liveUrl.includes("127.0.0.1") &&
        (liveUrl.startsWith("http://") || liveUrl.startsWith("https://"))
      ) {
        return liveUrl;
      }
      if (shopSlug) {
        return `${window.location.origin}/${shopSlug}`;
      }
      if (liveUrl && (liveUrl.startsWith("http://") || liveUrl.startsWith("https://"))) {
        return liveUrl;
      }
      return window.location.href;
    }
    return liveUrl;
  }, [liveUrl, shopSlug]);

  if (!open) return null;

  const qrPngSrc = `/api/qr?url=${encodeURIComponent(resolvedUrl)}&format=png`;
  const qrSvgSrc = `/api/qr?url=${encodeURIComponent(resolvedUrl)}&format=svg`;
  const shownUrl = (displayUrl || resolvedUrl).replace(/^https?:\/\//, "");
  const primaryColor = theme.minimalHeader ? "#0f172a" : theme.swatchPrimary;

  async function handleDownloadDesignedPoster() {
    setDownloading(true);
    try {
      const W = 1000;
      const H = 1360;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Soft outer background
      ctx.fillStyle = theme.minimalHeader ? "#f8fafc" : theme.swatchBg;
      ctx.fillRect(0, 0, W, H);

      // Main white poster card
      roundRect(ctx, 48, 48, W - 96, H - 96, 40);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = primaryColor;
      ctx.stroke();

      // Colored top banner clipped inside card
      ctx.save();
      roundRect(ctx, 52, 52, W - 104, 290, 36);
      ctx.clip();
      ctx.fillStyle = primaryColor;
      ctx.fillRect(48, 48, W - 96, 300);

      // Subtle decorative circles in banner
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.beginPath();
      ctx.arc(140, 120, 130, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(880, 290, 150, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Badge pill in header
      const badgeText = "UP FSDA PUBLIC DISCLOSURE PORTAL";
      ctx.font = "bold 22px Inter, Arial, sans-serif";
      const bw = ctx.measureText(badgeText).width + 56;
      roundRect(ctx, (W - bw) / 2, 96, bw, 48, 24);
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.fillText(badgeText, W / 2, 128);

      // Store Name (auto-sized to fit cleanly)
      let nameSize = 54;
      ctx.font = `800 ${nameSize}px Inter, Arial, sans-serif`;
      while (ctx.measureText(shopName).width > W - 180 && nameSize > 32) {
        nameSize -= 2;
        ctx.font = `800 ${nameSize}px Inter, Arial, sans-serif`;
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillText(shopName, W / 2, 224);

      // Drug Licence line
      ctx.font = "600 24px Inter, Arial, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      const licText = `Drug Licence: ${form20}  |  ${form21}`;
      ctx.fillText(
        licText.length > 56 ? `Licence: ${form20}` : licText,
        W / 2,
        282
      );
      if (licText.length > 56) {
        ctx.font = "500 22px Inter, Arial, sans-serif";
        ctx.fillText(form21, W / 2, 314);
      }

      // Load real scannable QR image
      const qrImg = new Image();
      qrImg.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => reject(new Error("QR load failed"));
        qrImg.src = qrPngSrc;
      });

      // QR outer crisp box
      const qrBoxSize = 560;
      const qrBoxX = (W - qrBoxSize) / 2;
      const qrBoxY = 408;
      roundRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 36);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#0f172a";
      ctx.stroke();

      ctx.drawImage(qrImg, qrBoxX + 32, qrBoxY + 32, qrBoxSize - 64, qrBoxSize - 64);

      // English Tagline
      ctx.textAlign = "center";
      ctx.fillStyle = "#0f172a";
      ctx.font = "800 32px Inter, Arial, sans-serif";
      ctx.fillText(tagline.trim() || "Scan to Verify Licence & Medicine Stock", W / 2, 1044);

      // Hindi Tagline
      ctx.fillStyle = primaryColor;
      ctx.font = "700 28px 'Noto Sans Devanagari', Arial, sans-serif";
      ctx.fillText(hindiLine.trim() || "लाइसेंस और दवा स्टॉक देखने के लिए स्कैन करें", W / 2, 1098);

      // URL Pill at bottom
      ctx.font = "700 24px monospace";
      const urlWidth = Math.min(W - 180, ctx.measureText(shownUrl).width + 64);
      roundRect(ctx, (W - urlWidth) / 2, 1148, urlWidth, 58, 16);
      ctx.fillStyle = "#f1f5f9";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#cbd5e1";
      ctx.stroke();
      ctx.fillStyle = "#0f172a";
      ctx.fillText(shownUrl, W / 2, 1185, W - 210);

      // Bottom footer note
      ctx.fillStyle = "#64748b";
      ctx.font = "600 18px Inter, Arial, sans-serif";
      ctx.fillText("Public Information Disclosure Portal • No Online Selling", W / 2, 1262);

      // Download PNG
      const dataUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${shopName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-counter-qr-poster.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Printable Counter QR Standee"
    >
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200 my-auto">
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 border-b border-slate-200">
          <span className="text-sm font-extrabold text-slate-800">
            Designed Counter QR Standee
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 transition"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Poster Preview */}
        <div id="qr-print-area" className="p-5 bg-slate-100">
          <div
            className="rounded-3xl overflow-hidden bg-white shadow-lg border-[3px]"
            style={{ borderColor: primaryColor }}
          >
            {/* Designed Colored Banner */}
            <div
              className="px-5 py-5 text-center text-white"
              style={{ background: theme.headerBgStyle, color: theme.headerTextStyle }}
            >
              <div
                className="inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border mb-2"
                style={
                  theme.minimalHeader
                    ? { backgroundColor: "#f1f5f9", color: "#0f172a", borderColor: "#cbd5e1" }
                    : { backgroundColor: "rgba(255,255,255,0.16)", color: "#ffffff", borderColor: "rgba(255,255,255,0.35)" }
                }
              >
                UP FSDA Public Disclosure Portal
              </div>
              <h3 className="text-xl font-extrabold leading-tight">
                {shopName}
              </h3>
              <p
                className="text-[11px] font-semibold mt-1 opacity-90 break-all"
                style={{ color: theme.headerMutedStyle }}
              >
                Licence: {form20} / {form21}
              </p>
            </div>

            {/* Body */}
            <div className="p-5 text-center">
              <div className="inline-flex p-2.5 bg-white rounded-2xl border-[3px] border-slate-900 shadow-sm">
                {!imgError ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrPngSrc}
                    alt={`Scannable QR code for ${shopName}`}
                    width={210}
                    height={210}
                    className="w-44 h-44 block bg-white"
                    onError={() => setImgError(true)}
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrSvgSrc}
                    alt={`QR code for ${shopName}`}
                    width={210}
                    height={210}
                    className="w-44 h-44 block bg-white"
                  />
                )}
              </div>

              <p className="mt-4 text-sm font-extrabold text-slate-900">
                {tagline}
              </p>
              <p
                className="mt-1 text-sm font-bold"
                style={{ color: primaryColor }}
              >
                {hindiLine}
              </p>

              <div className="mt-3 text-[11px] font-mono font-bold text-slate-700 bg-slate-100 border border-slate-200 py-1.5 px-3 rounded-lg inline-block break-all max-w-full">
                {shownUrl}
              </div>
              <div className="mt-2.5 text-[10px] font-semibold text-slate-400">
                Public Information Portal • No Online Selling
              </div>
            </div>
          </div>
        </div>

        {/* Editable Text Fields for Customizing Poster */}
        <div className="px-5 py-3 bg-white border-t border-slate-200 space-y-2">
          <div className="text-[10px] font-bold uppercase text-slate-500">
            Customize Poster Text (Optional)
          </div>
          <input
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="English tagline..."
            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
          />
          <input
            type="text"
            value={hindiLine}
            onChange={(e) => setHindiLine(e.target.value)}
            placeholder="Hindi tagline..."
            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
          />
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadDesignedPoster()}
            style={{ backgroundColor: primaryColor, color: "#ffffff" }}
            className="flex-1 py-2.5 px-4 rounded-xl text-white text-xs font-bold shadow inline-flex items-center justify-center gap-1.5 hover:opacity-90 transition disabled:opacity-60"
          >
            {downloading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            Download Poster (PNG)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:bg-slate-100 transition inline-flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
        </div>
      </div>
    </div>
  );
}
