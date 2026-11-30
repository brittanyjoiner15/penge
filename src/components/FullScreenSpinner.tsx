export function FullScreenSpinner() {
  return (
    <div
      className="flex min-h-dvh items-center justify-center bg-slate-950"
      role="status"
      aria-label="Loading"
    >
      <div className="size-8 animate-spin rounded-full border-2 border-slate-700 border-t-emerald-400" />
    </div>
  );
}
