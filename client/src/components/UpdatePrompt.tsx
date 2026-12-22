/// <reference types="vite-plugin-pwa/react" />
import { useRegisterSW } from "virtual:pwa-register/react";

// An installed app can stay open all day, so also look for new versions
const CHECK_EVERY_MS = 60 * 60 * 1000;

export const UpdatePrompt = () => {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      const check = () => {
        if (navigator.onLine) registration.update().catch(() => {});
      };
      setInterval(check, CHECK_EVERY_MS);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") check();
      });
    },
  });

  if (!needRefresh) return null;

  const handleReload = () => {
    updateServiceWorker(true);
    // The plugin reloads once the new version takes over. If it already had
    // (first visit), that signal never comes, so reload ourselves.
    setTimeout(() => window.location.reload(), 2000);
  };

  return (
    <div
      role="status"
      className="pointer-events-auto fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] md:bottom-3 z-[100] mx-auto flex max-w-sm items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-lg"
    >
      <p className="flex-1 text-sm font-medium text-slate-800">
        Ada versi baru aplikasi.
      </p>
      <button
        type="button"
        onClick={() => setNeedRefresh(false)}
        className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-100"
      >
        Nanti
      </button>
      <button
        type="button"
        onClick={handleReload}
        className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700 active:bg-blue-800"
      >
        Muat ulang
      </button>
    </div>
  );
};
