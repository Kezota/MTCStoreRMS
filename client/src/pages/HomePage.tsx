import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useGetCurrentUser } from "../hooks/queries";
import { LoadError, Shop, Sky, Splash } from "../components";
import { timeOfDay } from "../lib/timeOfDay";
import { cn } from "../lib/utils";

const EnterButton = ({ className }: { className: string }) => (
  <Link
    to="/login"
    className={cn(
      "flex min-h-14 items-center justify-center gap-2.5 rounded-2xl text-xl font-bold transition-[transform,box-shadow] duration-100 active:translate-y-1 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-300",
      className,
    )}
  >
    Masuk
    <ArrowRight className="h-5 w-5" />
  </Link>
);

const NO_ACCOUNT = "Belum punya akun? Minta ke admin toko.";
// The solid edge underneath makes it look like a real button; pressing sinks it
const BLUE_BUTTON =
  "bg-blue-700 text-white shadow-[0_5px_0_#1e3a8a] hover:bg-blue-600 active:shadow-[0_1px_0_#1e3a8a]";
const YELLOW_BUTTON =
  "bg-amber-300 text-slate-900 shadow-[0_5px_0_#b45309] hover:bg-amber-200 active:shadow-[0_1px_0_#b45309]";

function HomePage() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const query = useGetCurrentUser(!!token);
  const user = query.data;

  useEffect(() => {
    if (user) {
      // Redirect based on role
      if (user.role === "ADMIN") {
        navigate("/dashboard/penjualan");
      } else if (user.role === "STAFF") {
        navigate("/staff/penjualan");
      }
    }
  }, [user, navigate]);

  if (token && query.error && !user) {
    return <LoadError queries={[query]} fullScreen />;
  }

  // Show loading while checking auth
  if (token) return <Splash />;

  const { time, night } = timeOfDay();

  return (
    <main className="flex min-h-dvh flex-col bg-white">
      <Sky className="flex flex-1 flex-col">
        <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 pt-[calc(2.5rem+env(safe-area-inset-top))] sm:px-10 lg:flex-row lg:items-end lg:gap-8">
          <div
            className={cn(
              "pb-8 lg:flex-1 lg:self-center",
              night ? "text-white" : "text-slate-900",
            )}
          >
            <p className="text-sm font-semibold lg:text-base">
              {new Date().toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
            <h1 className="mt-1 max-w-60 text-5xl font-bold leading-none tracking-tight lg:mt-2 lg:max-w-md lg:text-[5.25rem] lg:leading-[0.95]">
              Selamat{" "}
              <span className={night ? "text-amber-300" : "text-blue-800"}>
                {time}!
              </span>
            </h1>
            <p className="mt-3 max-w-72 text-base font-medium lg:mt-5 lg:max-w-sm lg:text-xl lg:leading-snug">
              Catat penjualan, cek stok, dan lihat laporan toko dari sini.
            </p>
            <div className="mt-7 max-lg:hidden">
              <EnterButton
                className={cn(
                  "min-h-16 w-80",
                  // Blue would sink into the night sky
                  night ? YELLOW_BUTTON : BLUE_BUTTON,
                )}
              />
              <p className="mt-4 text-sm">{NO_ACCOUNT}</p>
            </div>
          </div>

          <Shop className="-mx-4 mt-auto block w-[calc(100%+2rem)] max-lg:[@media(max-height:500px)]:hidden sm:mx-auto sm:w-full sm:max-w-xl lg:mx-0 lg:mt-0 lg:w-[56%] lg:max-w-none" />
        </div>
        <div className="relative h-3 border-t-4 border-slate-300 bg-slate-400 lg:h-[12vh]" />
      </Sky>

      {/* On a phone the button sits at the bottom, within reach of a thumb */}
      <div className="mx-auto w-full max-w-6xl px-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-5 sm:px-10 lg:hidden">
        <EnterButton className={BLUE_BUTTON} />
        <p className="mt-4 text-center text-sm text-slate-600">{NO_ACCOUNT}</p>
      </div>
    </main>
  );
}

export default HomePage;
