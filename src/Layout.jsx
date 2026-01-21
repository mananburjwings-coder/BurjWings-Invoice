import React from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  LayoutDashboard,
  MapPin,
  Bus,
  FileText,
  Hotel,
  DollarSign,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
} from "@/Components/ui/sidebar";

const navigationItems = [
  {
    title: "Dashboard",
    url: createPageUrl("Dashboard"),
    icon: LayoutDashboard,
  },
  { title: "Attractions", url: createPageUrl("Attractions"), icon: MapPin },
  { title: "Hotels", url: createPageUrl("Hotels"), icon: Hotel },
  { title: "Transportation", url: createPageUrl("Transportation"), icon: Bus },
  {
    title: "Create Invoice",
    url: createPageUrl("CreateInvoice"),
    icon: FileText,
  },
  {
    title: "Receipt Book",
    url: createPageUrl("ReceiptBook"),
    icon: DollarSign,
  },
  { title: "Visa Rates", url: createPageUrl("VisaRates"), icon: MapPin },
];

export default function Layout({ children }) {
  const location = useLocation();

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex min-h-screen w-full bg-slate-50">
        {/* SIDEBAR COMPONENT */}
        <Sidebar className="fixed left-0 top-0 h-screen w-64 shrink-0 border-r border-blue-100 bg-white shadow-sm z-40">
          <SidebarHeader className="border-b border-blue-100 p-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg overflow-hidden bg-blue-50 flex items-center justify-center">
                <img
                  src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68fc9498749965b6d9de5a72/877fb554b_WhatsAppImage2025-10-25at44624PM.jpg"
                  alt="Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h2 className="font-bold text-lg text-gray-900 leading-tight">
                  InvoiceBook
                </h2>
                <p className="text-[10px] text-gray-500 uppercase tracking-wider">
                  Management
                </p>
              </div>
            </div>
          </SidebarHeader>

          <SidebarContent className="p-3">
            <SidebarGroup>
              <SidebarGroupLabel className="text-xs font-semibold text-gray-400 uppercase px-3 py-4">
                Menu
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navigationItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={location.pathname === item.url}
                        className={`transition-all duration-200 rounded-lg mb-1 h-11 ${
                          location.pathname === item.url
                            ? "bg-blue-600 text-white shadow-md hover:bg-blue-700"
                            : "hover:bg-blue-50 text-gray-600"
                        }`}
                      >
                        <Link
                          to={item.url}
                          className="flex items-center gap-3 px-3"
                        >
                          <item.icon
                            className={`w-5 h-5 ${location.pathname === item.url ? "text-white" : "text-gray-400"}`}
                          />
                          <span className="font-medium">{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>

        {/* MAIN CONTENT AREA */}
        <SidebarInset className="flex flex-col flex-1 min-w-0 md:pl-64">
          {/* Mobile Header */}
          <header className="flex h-16 items-center gap-4 border-b bg-white px-6 md:hidden">
            <SidebarTrigger />
            <h1 className="font-bold text-xl text-gray-900">InvoiceBook</h1>
          </header>

          {/* Page Content Holder */}
          <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-8">
            <div className="mx-auto max-w-7xl">{children}</div>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
