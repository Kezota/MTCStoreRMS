import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { useLoginMutation } from "../hooks/mutations";
import { Shop, Sky } from "../components";
import { showToast } from "../lib/toast";
import { errorText } from "../lib/errorText";

const labelClass = "mb-1.5 block text-sm font-semibold text-slate-800";
const inputClass =
  "h-13 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/25";

export const LoginPage = () => {
  const navigate = useNavigate();
  const loginMutation = useLoginMutation();

  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginMutation.isPending) return;
    setError("");

    if (!username.trim()) {
      setError("Isi username dulu.");
      usernameRef.current?.focus();
      return;
    }
    if (!password.trim()) {
      setError("Isi password dulu.");
      passwordRef.current?.focus();
      return;
    }

    loginMutation.mutate(
      // Phone keyboards like to add a space after a suggested word
      { username: username.trim(), password },
      {
        onSuccess: (data) => {
          showToast.success(
            data.message || `Selamat datang, ${data.data.user.nama}!`,
          );
          // Redirect based on role
          navigate(
            data.data.user.role === "ADMIN"
              ? "/dashboard/penjualan"
              : "/staff/penjualan",
          );
        },
        onError: (error: unknown) => {
          setError(errorText(error, "Gagal masuk"));
          passwordRef.current?.select();
        },
      },
    );
  };

  return (
    <main className="flex min-h-dvh flex-col bg-white lg:flex-row">
      {/* A strip on top on a phone, the left half on a laptop */}
      <Sky className="flex shrink-0 flex-col justify-end pt-[calc(1rem+env(safe-area-inset-top))] lg:w-1/2">
        <Shop className="relative mx-auto block w-64 [@media(max-height:700px)]:w-44 [@media(max-height:500px)]:hidden lg:w-[86%] lg:max-w-2xl" />
        <div className="relative h-2.5 border-t-4 border-slate-300 bg-slate-400 lg:h-[12vh]" />
      </Sky>

      <div className="px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-6 sm:mx-auto sm:w-full sm:max-w-md lg:mx-0 lg:flex lg:w-1/2 lg:max-w-none lg:items-center lg:justify-center lg:py-10">
        <div className="w-full lg:max-w-sm">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Masuk
          </h1>
          <p className="mt-1 text-base text-slate-600">Pakai akun toko kamu.</p>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <label htmlFor="username" className={labelClass}>
                Username
              </label>
              <input
                ref={usernameRef}
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={(e) => {
                  // "Next" on the phone keyboard, not an early submit
                  if (e.key === "Enter" && !password) {
                    e.preventDefault();
                    passwordRef.current?.focus();
                  }
                }}
                readOnly={loginMutation.isPending}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="password" className={labelClass}>
                Password
              </label>
              <div className="relative">
                <input
                  ref={passwordRef}
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  readOnly={loginMutation.isPending}
                  className={`${inputClass} pr-14`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Lihat password"
                  }
                  className="absolute inset-y-0 right-0 flex w-13 items-center justify-center rounded-r-xl text-slate-500 hover:text-slate-800 focus:outline-none focus-visible:text-blue-700"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="flex gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
              >
                <AlertCircle className="mt-px h-4 w-4 shrink-0" />
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loginMutation.isPending}
              className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-blue-700 text-xl font-bold text-white shadow-[0_5px_0_#1e3a8a] transition-[transform,box-shadow] duration-100 hover:bg-blue-600 active:translate-y-1 active:shadow-[0_1px_0_#1e3a8a] focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-300 disabled:opacity-70"
            >
              {loginMutation.isPending && (
                <Loader2 className="h-5 w-5 animate-spin" />
              )}
              {loginMutation.isPending ? "Sebentar..." : "Masuk"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Lupa password? Tanya admin toko.
          </p>
        </div>
      </div>
    </main>
  );
};
