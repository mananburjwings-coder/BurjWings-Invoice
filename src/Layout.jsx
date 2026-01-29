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
  Wallet, 
  TrendingUp, 
  LogOut, 
  Menu, 
  Building2 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/dashboard" },
  { icon: FilePlus, label: "Create Invoice", path: "/create-invoice" },
  { icon: Receipt, label: "Receipt Book", path: "/receipt-book" },
  { icon: Wallet, label: "Cash Book", path: "/cash-book" },
  { icon: TrendingUp, label: "Profit Book", path: "/profit-book" },
  { icon: MapPin, label: "Attractions", path: "/attractions" },
  { icon: Hotel, label: "Hotels", path: "/hotels" },
  { icon: Bus, label: "Transportation", path: "/transportation" },
  { icon: Globe, label: "Visa Rates", path: "/visa-rates" },
];

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [userBranch, setUserBranch] = useState("");

  // --- AUTH GUARD LOGIC ---
  useEffect(() => {
    const isLoggedIn = localStorage.getItem("burjInvoice_loggedIn") === "true";
    if (!isLoggedIn) {
      navigate("/login");
    } else {
      setUserEmail(localStorage.getItem("burjInvoice_email") || "");
      setUserBranch(localStorage.getItem("burjInvoice_branch") || "");
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  // Helper component for the Sidebar content
  const NavContent = () => (
    <div className="flex flex-col h-full bg-slate-900 text-slate-300">
      <div className="p-6 flex items-center gap-3 border-b border-slate-800">
        <div className="bg-blue-600 p-2 rounded-lg">
          <Building2 className="text-white w-6 h-6" />
        </div>
        <div>
          <h1 className="font-bold text-white text-lg leading-tight">Burj Invoice</h1>
          <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
            {userBranch || "Main Branch"}
          </p>
        </div>
      </div>

      <ScrollArea className="flex-1 px-4 py-6">
        <nav className="space-y-1">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link key={item.path} to={item.path} onClick={() => setIsMobileMenuOpen(false)}>
                <span
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                    isActive
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-900/20"
                      : "hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <item.icon className={`w-5 h-5 ${isActive ? "text-white" : "text-slate-400 group-hover:text-white"}`} />
                  <span className="font-medium">{item.label}</span>
                </span>
              </Link>
            );
          })}
        </nav>
      </ScrollArea>

      <div className="p-4 border-t border-slate-800">
        <div className="px-4 py-3 mb-4 rounded-lg bg-slate-800/50">
          <p className="text-xs text-slate-500 truncate">Logged in as</p>
          <p className="text-sm font-medium text-slate-200 truncate">{userEmail}</p>
        </div>
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-slate-400 hover:text-red-400 hover:bg-red-400/10"
          onClick={handleLogout}
        >
          <LogOut className="w-5 h-5" />
          Logout
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-72 flex-col fixed inset-y-0 z-50">
        <NavContent />
      </aside>

      {/* Main Viewport */}
      <div className="flex-1 lg:ml-72 flex flex-col">
        {/* Top Mobile Header */}
        <header className="lg:hidden flex items-center justify-between p-4 bg-white border-b sticky top-0 z-40">
          <div className="flex items-center gap-2">
            <Building2 className="text-blue-600 w-6 h-6" />
            <span className="font-bold text-slate-900">Burj Invoice</span>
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

        {/* Content Area */}
        <main className="flex-1">
          {/* Dashboard, Attractions, etc. pages render here */}
          <Outlet />
        </main>
      </div>
    </div>
  );
}