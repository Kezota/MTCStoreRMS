import { Loader2 } from "lucide-react";
import { Logo } from "./Logo";

/** Full screen, while the app checks who is logged in. */
export const Splash = () => (
  <div
    role="status"
    className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-white"
  >
    <Logo className="w-32 text-[#1a1a1a]" />
    <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
    <span className="sr-only">Memuat...</span>
  </div>
);
