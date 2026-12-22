import { Link, useNavigate, useLocation, Outlet } from "react-router-dom";
import { LogOut } from "lucide-react";
import { showToast } from "../../lib/toast";
import { BottomNav } from "../../components/BottomNav";
import { useGetCurrentUser } from "../../hooks/queries";

export const DashboardLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { data: currentUser } = useGetCurrentUser(true);

  const handleLogout = () => {
    localStorage.removeItem("token");
    showToast.success("Logout berhasil");
    navigate("/login");
  };

  const navLinks = [
    // { name: "Dashboard", path: "/dashboard" },
    { name: "Inventory", path: "/dashboard/inventory" },
    { name: "Penjualan", path: "/dashboard/penjualan" },
    { name: "Laporan", path: "/dashboard/laporan" },
    { name: "Stock Opname", path: "/dashboard/stock-opname" },
    { name: "Customer", path: "/dashboard/customers" },
    { name: "Staff", path: "/dashboard/staff" },
    { name: "Riwayat", path: "/dashboard/riwayat" },
  ];

  const visibleNavLinks =
    currentUser?.role === "ADMIN"
      ? navLinks
      : navLinks.filter((link) => link.path !== "/dashboard/staff");

  return (
    <div className="min-h-screen bg-gray-50 [--bottom-nav:calc(3.5rem+env(safe-area-inset-bottom))] md:[--bottom-nav:0px]">
      {/* Navbar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="w-full mx-auto px-3 sm:px-6 lg:px-12">
          <div className="flex items-center justify-between h-12">
            {/* Logo */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <img
                src="/logo mtc.jpeg"
                alt="Logo"
                className="w-10 h-4 object-cover"
              />
              <span className="text-base sm:text-xl font-bold text-gray-900">
                Store
              </span>
            </div>

            {/* Navigation Links - Desktop */}
            <div className="hidden md:flex items-center gap-1">
              {visibleNavLinks.map((link) => {
                const isActive = location.pathname === link.path;
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`px-3 py-1 rounded-md text-sm transition font-medium ${
                      isActive
                        ? "bg-blue-50 text-blue-600 border border-blue-200"
                        : "text-gray-700 hover:bg-gray-100 hover:text-blue-600"
                    }`}
                  >
                    {link.name}
                  </Link>
                );
              })}
            </div>

            {/* Right Side - Logout & Mobile Menu Button */}
            <div className="flex items-center gap-2">
              {/* Logout Button */}
              <button
                onClick={handleLogout}
                aria-label="Logout"
                title="Logout"
                className="flex h-8 items-center justify-center gap-1.5 px-2 sm:px-2.5 rounded-lg border border-slate-200 text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600 active:bg-red-100 transition font-medium text-sm"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>

            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main
        // Colors the page by section (see index.css)
        data-page={location.pathname.split("/").pop()}
        className="w-full mx-auto px-2 pt-2 pb-[calc(0.5rem+var(--bottom-nav))] sm:px-6 sm:pt-3 sm:pb-[calc(0.75rem+var(--bottom-nav))] lg:px-12">
        <Outlet />
      </main>

      <BottomNav links={visibleNavLinks} />
    </div>
  );
};
