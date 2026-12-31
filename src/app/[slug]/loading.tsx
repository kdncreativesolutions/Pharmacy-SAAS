export default function ShopLoading() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between max-w-5xl mx-auto">
        <div className="h-6 w-44 rounded-lg bg-slate-200 animate-pulse" />
        <div className="h-8 w-28 rounded-lg bg-slate-200 animate-pulse" />
      </div>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        <div className="h-44 rounded-3xl bg-slate-200 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-52 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          <div className="h-52 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        </div>
        <div className="h-72 rounded-2xl bg-white border border-slate-200 animate-pulse" />
      </div>
    </div>
  );
}
