import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  TrendingUp,
  Plus,
  Trash2,
  Eye,
  Pencil,
  DollarSign,
  Building2,
  User,
  Wallet,
} from "lucide-react";
import { isWithinInterval, parseISO, startOfDay, endOfDay } from "date-fns";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function Dashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [dateFilter, setDateFilter] = useState({ fromDate: "", toDate: "" });
  const [deleteId, setDeleteId] = useState(null);

  const storedBranch =
    localStorage.getItem("burjInvoice_branch") || "Main Branch";
  const userEmail = localStorage.getItem("burjInvoice_email") || "User";
  const userRole = localStorage.getItem("burjInvoice_role") || "viewer";

  const { data: currentUser, isLoading: userLoading } = useQuery({
    queryKey: ["currentUser"],
    queryFn: () => base44.auth.me(),
  });

  const { data: invoices = [] } = useQuery({
    queryKey: ["invoices"],
    queryFn: () => base44.entities.Invoice.list("-created_date"),
  });

  const deleteInvoiceMutation = useMutation({
    mutationFn: (id) => {
      if (userRole !== "admin") return;
      return base44.entities.Invoice.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      setDeleteId(null);
    },
  });

  const getBranchProfitSharePercentage = (branchName) => {
    const b = branchName?.toLowerCase() || "";
    if (b.includes("surat")) return 0.49;
    if (b.includes("up")) return 0.8;
    if (b.includes("dubai")) return 1.0;
    return 0.5;
  };

  const activeBranch = storedBranch || currentUser?.branch || "Main Branch";

  const branchFilteredInvoices = invoices.filter((inv) => {
    const invBranch = (inv.branch || "").toLowerCase();
    const selected = activeBranch.toLowerCase();
    return invBranch.includes(selected) || selected.includes(invBranch);
  });

  let filteredInvoices = branchFilteredInvoices;

  if (dateFilter.fromDate && dateFilter.toDate) {
    const start = startOfDay(parseISO(dateFilter.fromDate));
    const end = endOfDay(parseISO(dateFilter.toDate));

    filteredInvoices = branchFilteredInvoices.filter((inv) => {
      if (!inv.created_date) return false;
      try {
        const createdDate = parseISO(inv.created_date);
        if (isNaN(createdDate.getTime())) return false;
        return isWithinInterval(createdDate, { start, end });
      } catch (e) {
        return false;
      }
    });
  }

  const totalCost = filteredInvoices.reduce(
    (sum, inv) => sum + (parseFloat(inv.total_amount) || 0),
    0,
  );
  const totalProfit = filteredInvoices.reduce(
    (sum, inv) => sum + (parseFloat(inv.profit_amount) || 0),
    0,
  );
  const totalRevenue = totalCost + totalProfit;
  const profitSharePercentage = getBranchProfitSharePercentage(activeBranch);
  const profitShareAmount = totalProfit * profitSharePercentage;

  if (userLoading)
    return (
      <div className="p-12 text-center text-gray-500 font-medium">
        Loading Dashboard...
      </div>
    );

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
              Dashboard
            </h1>
            <div className="flex flex-col gap-1 mt-2">
              <p className="flex items-center gap-2 text-blue-600 font-bold uppercase tracking-widest">
                <Building2 className="w-4 h-4" /> {activeBranch}
              </p>
              <p className="flex items-center gap-2 text-gray-500 text-sm">
                <User className="w-4 h-4" /> {userEmail} ({userRole})
              </p>
            </div>
          </div>
          <Link to={createPageUrl("CreateInvoice")}>
            <Button className="bg-blue-600 hover:bg-blue-700 shadow-lg px-6">
              <Plus className="w-5 h-5 mr-2" /> New Booking
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-orange-500 text-white border-none shadow-xl">
            <CardContent className="pt-6">
              <div className="flex justify-between items-center opacity-80 mb-2 font-medium">
                Total Revenue <Wallet className="w-4 h-4" />
              </div>
              <div className="text-2xl font-bold">
                AED {totalRevenue.toFixed(2)}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-blue-600 text-white border-none shadow-xl">
            <CardContent className="pt-6">
              <div className="flex justify-between items-center opacity-80 mb-2 font-medium">
                Total Cost <DollarSign className="w-4 h-4" />
              </div>
              <div className="text-2xl font-bold">
                AED {totalCost.toFixed(2)}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-emerald-600 text-white border-none shadow-xl">
            <CardContent className="pt-6">
              <div className="flex justify-between items-center opacity-80 mb-2 font-medium">
                Total Profit <TrendingUp className="w-4 h-4" />
              </div>
              <div className="text-2xl font-bold">
                AED {totalProfit.toFixed(2)}
              </div>
            </CardContent>
          </Card>
          <Card className="bg-purple-600 text-white border-none shadow-xl">
            <CardContent className="pt-6">
              <div className="flex justify-between items-center opacity-80 mb-2 font-medium">
                Your Share ({Math.round(profitSharePercentage * 100)}%){" "}
                <TrendingUp className="w-4 h-4" />
              </div>
              <div className="text-2xl font-bold">
                AED {profitShareAmount.toFixed(2)}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-xl border-slate-200 overflow-hidden">
          <CardHeader className="flex flex-col md:flex-row justify-between items-center gap-4 border-b bg-slate-50/50 p-6">
            <CardTitle className="text-lg font-bold text-slate-800">
              All Bookings
            </CardTitle>
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="fromDate"
                  className="text-xs font-bold text-slate-500 uppercase"
                >
                  From:
                </label>
                <Input
                  id="fromDate"
                  type="date"
                  className="w-40 h-10 border-slate-300 bg-white"
                  value={dateFilter.fromDate}
                  onChange={(e) =>
                    setDateFilter({ ...dateFilter, fromDate: e.target.value })
                  }
                />
              </div>
              <div className="flex items-center gap-2">
                <label
                  htmlFor="toDate"
                  className="text-xs font-bold text-slate-500 uppercase"
                >
                  To:
                </label>
                <Input
                  id="toDate"
                  type="date"
                  className="w-40 h-10 border-slate-300 bg-white"
                  value={dateFilter.toDate}
                  onChange={(e) =>
                    setDateFilter({ ...dateFilter, toDate: e.target.value })
                  }
                />
              </div>
              {(dateFilter.fromDate || dateFilter.toDate) && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-blue-600 h-10"
                  onClick={() => setDateFilter({ fromDate: "", toDate: "" })}
                >
                  Clear
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-100 text-slate-500 font-bold uppercase text-[11px] tracking-wider">
                  <tr>
                    <th className="p-4 text-left">Invoice #</th>
                    <th className="p-4 text-left">Customer</th>
                    <th className="p-4 text-right">Amount</th>
                    <th className="p-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredInvoices.map((inv) => (
                    <tr
                      key={inv.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="p-4 font-mono font-medium text-slate-600">
                        {inv.invoice_number || "---"}
                      </td>
                      <td className="p-4">
                        <div className="font-bold text-slate-900">
                          {inv.customer_name}
                        </div>
                        <div className="text-xs text-slate-500 font-medium">
                          {inv.customer_phone}
                        </div>
                      </td>
                      <td className="p-4 text-right font-bold text-slate-900">
                        AED {parseFloat(inv.total_amount || 0).toFixed(2)}
                      </td>
                      <td className="p-4">
                        <div className="flex justify-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-9 w-9 p-0 border-slate-200"
                            onClick={() =>
                              navigate(
                                createPageUrl("ViewInvoice") + `?id=${inv.id}`,
                              )
                            }
                          >
                            <Eye className="w-4 h-4" />
                          </Button>

                          {/* વ્યુઅર માટે એડિટ બટન હાઈડ કર્યું */}
                          {userRole === "admin" && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-9 w-9 p-0 text-blue-600 border-blue-100 hover:bg-blue-50"
                              onClick={() =>
                                navigate(
                                  createPageUrl("EditInvoice") +
                                    `?id=${inv.id}`,
                                )
                              }
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                          )}

                          {userRole === "admin" && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-9 w-9 p-0 text-red-500 border-red-100 hover:bg-red-50"
                              onClick={() => setDeleteId(inv.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredInvoices.length === 0 && (
                <div className="p-16 text-center text-slate-400 font-medium">
                  No bookings found.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl">
              Delete Invoice?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-500">
              This will permanently delete invoice data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteInvoiceMutation.mutate(deleteId)}
              className="bg-red-600"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
