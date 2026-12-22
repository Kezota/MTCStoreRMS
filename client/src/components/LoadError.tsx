import { RotateCw, WifiOff } from "lucide-react";
import { errorText } from "@/lib/errorText";

interface LoadErrorProps {
  queries: {
    data: unknown;
    error: unknown;
    isFetching: boolean;
    refetch: () => unknown;
  }[];
  fullScreen?: boolean;
}

/**
 * Shown when data could not be loaded, with a button to try again. If older
 * data is still on screen it is only a thin bar above it.
 */
export const LoadError = ({ queries, fullScreen }: LoadErrorProps) => {
  const failed = queries.filter((query) => query.error);
  if (failed.length === 0) return null;

  const retrying = failed.some((query) => query.isFetching);
  const button = (
    <button
      type="button"
      onClick={() => failed.forEach((query) => query.refetch())}
      disabled={retrying}
      className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white hover:bg-blue-700 active:bg-blue-800 disabled:opacity-60 transition"
    >
      <RotateCw className={`h-4 w-4 ${retrying ? "animate-spin" : ""}`} />
      Coba lagi
    </button>
  );

  if (failed.every((query) => query.data)) {
    return (
      <div
        role="alert"
        className="mb-2 flex shrink-0 items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 py-1 pl-3 pr-1 text-xs sm:text-sm text-amber-900"
      >
        Data ini mungkin belum yang terbaru.
        {button}
      </div>
    );
  }

  const missing = failed.find((query) => !query.data);
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center gap-3 px-4 text-center ${fullScreen ? "min-h-dvh" : "py-16"}`}
    >
      <WifiOff className="h-8 w-8 text-slate-400" />
      <p className="text-sm text-slate-700">
        {errorText(missing?.error, "Data gagal dimuat")}
      </p>
      {button}
    </div>
  );
};
