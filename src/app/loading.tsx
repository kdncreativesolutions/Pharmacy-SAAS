export default function RootLoading() {
  return (
    <div className="min-h-screen bg-white">
      <div className="h-16 border-b border-slate-200 px-6 flex items-center justify-between max-w-7xl mx-auto">
        <div className="h-8 w-40 rounded-xl bg-slate-200 animate-pulse" />
        <div className="h-8 w-56 rounded-xl bg-slate-200 animate-pulse" />
      </div>
      <div className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-4">
          <div className="h-6 w-64 rounded-full bg-emerald-100 animate-pulse" />
          <div className="h-14 w-full rounded-2xl bg-slate-200 animate-pulse" />
          <div className="h-14 w-3/4 rounded-2xl bg-slate-200 animate-pulse" />
          <div className="h-20 w-full rounded-2xl bg-slate-100 animate-pulse" />
        </div>
        <div className="lg:col-span-5">
          <div className="h-80 rounded-3xl bg-slate-100 border border-slate-200 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
