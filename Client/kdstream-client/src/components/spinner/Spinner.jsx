const Spinner = () => (
  <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3">
    <div className="h-11 w-11 animate-spin rounded-full border-4 border-slate-800 border-t-rose-500" />
    <p className="text-sm tracking-wide text-slate-400">Loading anime catalog...</p>
  </div>
);

export default Spinner;