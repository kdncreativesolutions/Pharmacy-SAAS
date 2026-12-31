export default function AdminLoading() {
  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Sidebar skeleton */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[#0A2240] p-5 space-y-4">
        <div className="h-10 w-40 rounded-xl bg-white/10 animate-pulse" />
        <div className="pt-4 space-y-2.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-10 rounded-xl bg-white/10 animate-pulse" />
          ))}
        </div>
      </aside>

      {/* Main area skeleton */}
      <div className="flex-1 p-6 space-y-6">
        <div className="h-12 w-72 rounded-xl bg-slate-200 animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
        <div className="h-80 rounded-2xl bg-white border border-slate-200 animate-pulse" />
      </div>
    </div>
  );
}
