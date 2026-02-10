import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  MapPin,
  Hotel,
  Bus,
  FilePlus,
  Globe,
  Receipt,
  LogOut,
  Menu,
  Building2,
  UserCircle,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard" },
  { icon: FilePlus, label: "Create Invoice", path: "/create-invoice" },
  { icon: Receipt, label: "Receipt Book", path: "/receipt-book" },
  { icon: MapPin, label: "Attractions", path: "/attractions" },
  { icon: Hotel, label: "Hotels", path: "/hotels" },
  { icon: Bus, label: "Transportation", path: "/transportation" },
  // ADDED: SIC Transport to menu
  { icon: Bus, label: "SIC Transport", path: "/sic-transport" },
  { icon: Globe, label: "Visa Rates", path: "/visa-rates" },
];

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const userEmail =
    localStorage.getItem("burjInvoice_email") || "Not Logged In";
  const userBranch =
    localStorage.getItem("burjInvoice_branch") || "Main Branch";

  // --- RBAC: GET ROLE ---
  const userRole = localStorage.getItem("burjInvoice_role") || "viewer";

  useEffect(() => {
    const isLoggedIn = localStorage.getItem("burjInvoice_loggedIn") === "true";
    if (!isLoggedIn) {
      navigate("/login");
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const NavContent = () => {
    // --- EDIT: Viewers can now see "Create Invoice" ---
    const filteredMenu = menuItems.filter((item) => {
      // Logic removed: viewers are no longer filtered out from Create Invoice
      return true;
    });

    return (
      <div className="flex flex-col h-full bg-slate-900 text-slate-300">
        <div className="p-6 flex items-center gap-3 border-b border-slate-800">
          <div className="bg-blue-600 p-2 rounded-lg shadow-lg">
            <Building2 className="text-white w-6 h-6" />
          </div>
          <div className="overflow-hidden">
            <h1 className="font-bold text-white text-lg leading-tight truncate">
              Purchase order
            </h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <p className="text-[10px] text-blue-400 uppercase font-black tracking-wider">
                {userBranch}
              </p>
              <span
                className={`text-[8px] px-1 rounded-sm flex items-center gap-0.5 ${
                  userRole === "admin"
                    ? "bg-red-500 text-white"
                    : "bg-slate-700 text-slate-400"
                }`}
              >
                {userRole === "admin" ? (
                  <ShieldCheck className="w-2 h-2" />
                ) : (
                  <ShieldAlert className="w-2 h-2" />
                )}
                {userRole.toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1 px-4 py-6">
          <nav className="space-y-1.5">
            {filteredMenu.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <span
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                      isActive
                        ? "bg-blue-600 text-white shadow-lg"
                        : "hover:bg-slate-800/50 hover:text-white"
                    }`}
                  >
                    <item.icon
                      className={`w-5 h-5 ${isActive ? "text-white" : "text-slate-400 group-hover:text-white"}`}
                    />
                    <span className="font-medium">{item.label}</span>
                  </span>
                </Link>
              );
            })}
          </nav>
        </ScrollArea>

        <div className="p-4 border-t border-slate-800 bg-slate-900/50">
          <div className="flex items-center gap-3 px-4 py-3 mb-4 rounded-xl bg-slate-800/40 border border-slate-700/50">
            <UserCircle className="w-8 h-8 text-slate-500" />
            <div className="overflow-hidden">
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-tight">
                Logged in
              </p>
              <p className="text-xs font-medium text-slate-200 truncate">
                {userEmail}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-slate-400 hover:text-red-400 hover:bg-red-400/10"
            onClick={handleLogout}
          >
            <LogOut className="w-5 h-5" /> Logout
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden lg:flex w-72 flex-col fixed inset-y-0 z-50 shadow-2xl">
        <NavContent />
      </aside>
      <div className="flex-1 lg:ml-72 flex flex-col">
        <header className="lg:hidden flex items-center justify-between p-4 bg-white border-b sticky top-0 z-40">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-1.5 rounded-md">
              <Building2 className="text-white w-4 h-4" />
            </div>
            <span className="font-bold text-slate-900 text-sm">
              Purchase order{" "}
              <span className="text-blue-600 text-[10px] ml-1">
                {userRole.toUpperCase()}
              </span>
            </span>
          </div>
          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="w-6 h-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-72 border-none">
              <NavContent />
            </SheetContent>
          </Sheet>
        </header>
        <main className="flex-1 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
