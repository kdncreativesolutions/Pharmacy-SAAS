"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Trash2 } from "lucide-react";
import { adminFetch } from "@/lib/adminFetch";
import { PLAN_META } from "@/lib/defaults";
import type { OnboardingRequest } from "@/lib/types";
import { AdminShell } from "./AdminShell";

interface AdminLeadsClientProps {
  initialRequests: OnboardingRequest[];
  backend: "supabase" | "local";
}

export function AdminLeadsClient({
  initialRequests,
  backend,
}: AdminLeadsClientProps) {
  const router = useRouter();
  const [requests, setRequests] = useState<OnboardingRequest[]>(initialRequests);

  useEffect(() => {
    setRequests(initialRequests);
  }, [initialRequests]);
  const [toast, setToast] = useState<{ msg: string; kind: "ok" | "err" } | null>(null);

  function showToast(msg: string, kind: "ok" | "err" = "ok") {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 3500);
  }

  const pendingCount = requests.filter((r) => r.status === "pending").length;

  async function handleStatus(
    id: string,
    storeName: string,
    status: "approved" | "archived"
  ) {
    const snapshot = requests;
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));

    const res = await adminFetch(`/api/onboarding/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.status === 401) return;
    const data = await res.json();
    if (!res.ok) {
      setRequests(snapshot);
      showToast(data.error || "Update failed.", "err");
      return;
    }
    showToast(
      status === "approved"
        ? data.emailSent
          ? `"${storeName}" approved LIVE & email sent to client!`
          : data.emailSkipped
            ? data.emailError
              ? `"${storeName}" approved LIVE! (Email skipped: ${data.emailError})`
              : `"${storeName}" approved LIVE!`
            : `"${storeName}" approved LIVE! (Email failed to send)`
        : `"${storeName}" archived & unpublished.`
    );
    router.refresh();
  }

  async function handleDelete(id: string, storeName: string) {
    if (!window.confirm(`Delete onboarding lead "${storeName}"?`)) return;
    const snapshot = requests;
    setRequests((prev) => prev.filter((r) => r.id !== id));

    const res = await adminFetch(`/api/onboarding/${id}`, { method: "DELETE" });
    if (res.status === 401) return;
    if (!res.ok) {
      setRequests(snapshot);
      const data = await res.json().catch(() => ({}));
      showToast(data.error || "Delete failed.", "err");
      return;
    }
    showToast(`Lead "${storeName}" deleted.`);
    router.refresh();
  }

  return (
    <AdminShell
      backend={backend}
      pendingLeadsCount={pendingCount}
      pageTitle="Onboarding Leads"
      pageSubtitle="Approve submissions to publish pharmacy websites live"
      backHref="/admin"
      backLabel="Back"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-[#0A2240]">
              Submissions ({requests.length})
            </h2>
            <p className="text-xs text-slate-500">
              Websites remain offline (Pending Approval) until you click Approve.
            </p>
          </div>
        </div>

        {requests.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No onboarding submissions yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase bg-slate-50/50">
                  <th className="py-3 px-5">Store &amp; Contact</th>
                  <th className="py-3 px-3">Licence / Pharmacist</th>
                  <th className="py-3 px-3">Type / Plan</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-slate-900 text-sm">
                        {r.store_name}
                      </div>
                      <div className="text-slate-500">
                        {r.owner_name} • {r.phone}
                      </div>
                      {r.email && (
                        <div className="text-[11px] font-medium text-sky-700 mt-0.5">
                          {r.email}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-mono font-semibold">{r.form_20}</div>
                      <div className="text-slate-500">
                        {r.pharmacist_name} ({r.uppc_reg_no})
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-semibold capitalize">{r.shop_type}</div>
                      <div className="text-slate-500">
                        {PLAN_META[r.plan_tier]?.label || r.plan_tier}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`px-2.5 py-1 rounded-full font-bold capitalize inline-flex items-center gap-1 ${
                          r.status === "approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : r.status === "archived"
                              ? "bg-slate-200 text-slate-600"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {r.status === "approved" && (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {r.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-1.5 whitespace-nowrap">
                      {r.status !== "approved" && (
                        <button
                          type="button"
                          onClick={() => void handleStatus(r.id, r.store_name, "approved")}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                        >
                          Approve &amp; Go Live
                        </button>
                      )}
                      {r.status !== "archived" && (
                        <button
                          type="button"
                          onClick={() => void handleStatus(r.id, r.store_name, "archived")}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 font-bold"
                        >
                          Archive
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDelete(r.id, r.store_name)}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 font-bold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold text-white ${
            toast.kind === "err" ? "bg-rose-700" : "bg-[#0A2240]"
          }`}
        >
          {toast.msg}
        </div>
      )}
    </AdminShell>
  );
}
