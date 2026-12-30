"use client";

import React from "react";
import { Download, Printer, X } from "lucide-react";

interface QrPosterModalProps {
  open: boolean;
  onClose: () => void;
  shopName: string;
  form20: string;
  form21: string;
  liveUrl: string;
  displayUrl?: string;
}

export function QrPosterModal({
  open,
  onClose,
  shopName,
  form20,
  form21,
  liveUrl,
  displayUrl,
}: QrPosterModalProps) {
  if (!open) return null;

  const qrSvgSrc = `/api/qr?url=${encodeURIComponent(liveUrl)}&format=svg`;
  const qrPngHref = `/api/qr?url=${encodeURIComponent(liveUrl)}&format=png`;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Printable Counter QR Standee"
    >
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200 my-auto">
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 border-b border-slate-200">
          <span className="text-sm font-bold text-slate-800">
            Printable Counter QR Standee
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

        <div id="qr-print-area" className="p-6 text-center bg-white">
          <div className="border-2 border-emerald-700 rounded-2xl p-5">
            <div className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-bold uppercase tracking-wider border border-emerald-200 mb-2">
              UP FSDA Public Disclosure Portal
            </div>
            <h3 className="text-xl font-extrabold text-slate-900 leading-tight">
              {shopName}
            </h3>
            <p className="text-xs font-semibold text-slate-600 mt-1">
              Drug Licence: {form20} / {form21}
            </p>

            {/* Real Scannable QR Code */}
            <div className="my-5 inline-flex p-3 bg-white rounded-2xl border-2 border-slate-900 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrSvgSrc}
                alt={`Scannable QR code for ${shopName}`}
                className="w-48 h-48 block"
              />
            </div>

            <p className="text-sm font-bold text-slate-900">
              Scan to Verify Licence &amp; Medicine Stock
            </p>
            <p className="text-sm font-semibold text-emerald-800 mt-1">
              लाइसेंस और दवा स्टॉक देखने के लिए स्कैन करें
            </p>
            <div className="mt-3 text-xs font-mono font-semibold text-slate-700 bg-slate-100 py-1.5 px-3 rounded-lg inline-block break-all max-w-full">
              {displayUrl || liveUrl}
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
          <a
            href={qrPngHref}
            download={`${shopName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-qr.png`}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 transition inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            PNG
          </a>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shadow transition inline-flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              Print Poster
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
