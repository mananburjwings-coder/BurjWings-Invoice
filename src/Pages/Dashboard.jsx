import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/Components/ui/card";
import { Button } from "@/Components/ui/button";
import { Input } from "@/Components/ui/input";
import { Label } from "@/Components/ui/label";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { FileText, TrendingUp, Plus, Trash2, Eye, DollarSign } from "lucide-react";
import { format, isWithinInterval, parseISO } from "date-fns";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/Components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/Components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/Components/ui/dialog";

export default function Dashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState({
    fromDate: "",
    toDate: ""
  });
  const [deleteId, setDeleteId] = useState(null);
  const [showBranchDialog, setShowBranchDialog] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState("");

  const { data: currentUser, isLoading: userLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: invoices = [], isLoading: loadingInvoices } = useQuery({
    queryKey: ['invoices'],
    queryFn: () => base44.entities.Invoice.list("-created_date"),
  });

  const { data: attractions = [] } = useQuery({
    queryKey: ['attractions'],
    queryFn: () => base44.entities.Attraction.list(),
  });

  const { data: hotels = [] } = useQuery({
    queryKey: ['hotels'],
    queryFn: () => base44.entities.Hotel.list(),
  });

  const updateUserBranchMutation = useMutation({
    mutationFn: (branch) => base44.auth.updateMe({ branch }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
      setShowBranchDialog(false);
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }) => base44.entities.Invoice.update(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
  });

  const deleteInvoiceMutation = useMutation({
    mutationFn: (id) => base44.entities.Invoice.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      setDeleteId(null);
    },
  });

  // Check if user needs to select a branch
  useEffect(() => {
    if (currentUser && !currentUser.branch) {
      setShowBranchDialog(true);
    }
  }, [currentUser]);

  const handleBranchSelection = () => {
    if (selectedBranch) {
      updateUserBranchMutation.mutate(selectedBranch);
    }
  };

  // Filter invoices by branch if user has a branch
  let branchFilteredInvoices = invoices;
  if (currentUser?.branch) {
    branchFilteredInvoices = invoices.filter(inv => inv.branch === currentUser.branch);
  }

  const totalCost = branchFilteredInvoices.reduce((sum, inv) => sum + (parseFloat(inv.total_amount) || 0), 0);
  const totalProfit = branchFilteredInvoices.reduce((sum, inv) => sum + (parseFloat(inv.profit_amount) || 0), 0);
  
  const getBranchProfitSharePercentage = () => {
    const branch = currentUser?.branch;
    switch(branch) {
      case "Surat Branch": return 0.49;
      case "UP Branch": return 0.80;
      case "Dubai Branch": return 1.00;
      default: return 0.50;
    }
  };

  const profitSharePercentage = getBranchProfitSharePercentage();
  const profitShareAmount = totalProfit * profitSharePercentage;
  
  let filteredInvoices = statusFilter === "all" 
    ? branchFilteredInvoices 
    : branchFilteredInvoices.filter(inv => inv.status === statusFilter);

  // Apply date filter
  if (dateFilter.fromDate && dateFilter.toDate) {
    filteredInvoices = filteredInvoices.filter(inv => {
      const createdDate = parseISO(inv.created_date);
      const fromDate = parseISO(dateFilter.fromDate);
      const toDate = parseISO(dateFilter.toDate);
      return isWithinInterval(createdDate, { start: fromDate, end: toDate });
    });
  }

  const getStatusColor = (status) => {
    switch(status) {
      case 'Confirmed': return 'bg-green-100 text-green-700 border-green-200';
      case 'Pending': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'Completed': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'Cancelled': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  if (userLoading) {
    return (
      <div className="p-6 md:p-8">
        <div className="text-center py-12 text-gray-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600 mt-2">
              {currentUser?.branch ? `${currentUser.branch} - ` : ''}Invoice Management
            </p>
          </div>
          <Link to={createPageUrl("CreateInvoice")}>
            <Button className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 shadow-lg">
              <Plus className="w-5 h-5 mr-2" />
              New Booking
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg hover:shadow-xl transition-shadow duration-300">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Total Cost</CardTitle>
                <div className="p-2 bg-white/20 rounded-lg">
                  <DollarSign className="w-5 h-5" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">AED {totalCost.toFixed(2)}</div>
              <p className="text-xs text-blue-100 mt-1">Total cost amount</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white shadow-lg hover:shadow-xl transition-shadow duration-300">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Total Profit</CardTitle>
                <div className="p-2 bg-white/20 rounded-lg">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">AED {totalProfit.toFixed(2)}</div>
              <p className="text-xs text-green-100 mt-1">Net profit</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white shadow-lg hover:shadow-xl transition-shadow duration-300">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Profit Share ({Math.round(profitSharePercentage * 100)}%)</CardTitle>
                <div className="p-2 bg-white/20 rounded-lg">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">AED {profitShareAmount.toFixed(2)}</div>
              <p className="text-xs text-purple-100 mt-1">{Math.round(profitSharePercentage * 100)}% of total profit</p>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg">
          <CardHeader>
            <div className="flex flex-col gap-4">
              <CardTitle className="text-xl">All Bookings</CardTitle>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex items-center gap-2">
                  <Label className="text-sm whitespace-nowrap">From Date:</Label>
                  <Input
                    type="date"
                    value={dateFilter.fromDate}
                    onChange={(e) => setDateFilter({...dateFilter, fromDate: e.target.value})}
                    className="w-40"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-sm whitespace-nowrap">To Date:</Label>
                  <Input
                    type="date"
                    value={dateFilter.toDate}
                    onChange={(e) => setDateFilter({...dateFilter, toDate: e.target.value})}
                    className="w-40"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Confirmed">Confirmed</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                    <SelectItem value="Cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
                {(dateFilter.fromDate || dateFilter.toDate) && (
                  <Button
                    variant="outline"
                    onClick={() => setDateFilter({ fromDate: "", toDate: "" })}
                  >
                    Clear Dates
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loadingInvoices ? (
              <div className="text-center py-8 text-gray-500">Loading...</div>
            ) : filteredInvoices.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500 mb-4">No bookings found</p>
                <Link to={createPageUrl("CreateInvoice")}>
                  <Button className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600">
                    Create First Invoice
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="text-left p-3 text-sm font-semibold text-gray-700">Invoice #</th>
                      <th className="text-left p-3 text-sm font-semibold text-gray-700">Customer</th>
                      <th className="text-left p-3 text-sm font-semibold text-gray-700">Created Date</th>
                      <th className="text-right p-3 text-sm font-semibold text-gray-700">Amount</th>
                      <th className="text-center p-3 text-sm font-semibold text-gray-700">Status</th>
                      <th className="text-center p-3 text-sm font-semibold text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInvoices.map((invoice) => (
                      <tr key={invoice.id} className="border-b hover:bg-gray-50 transition-colors">
                        <td className="p-3">
                          <span className="font-mono text-sm">{invoice.invoice_number || 'N/A'}</span>
                        </td>
                        <td className="p-3">
                          <div>
                            <p className="font-semibold text-gray-900">{invoice.customer_name || 'N/A'}</p>
                            {invoice.customer_phone && (
                              <p className="text-sm text-gray-600">{invoice.customer_phone}</p>
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-sm text-gray-600">
                          {invoice.created_date ? format(new Date(invoice.created_date), "MMM d, yyyy") : 'N/A'}
                        </td>
                        <td className="p-3 text-right">
                          <span className="font-bold text-lg text-gray-900">
                            AED {(parseFloat(invoice.total_amount) || 0).toFixed(2)}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex justify-center">
                            <Select
                              value={invoice.status || 'Pending'}
                              onValueChange={(value) => updateStatusMutation.mutate({ id: invoice.id, status: value })}
                            >
                              <SelectTrigger className={`w-32 border ${getStatusColor(invoice.status)}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Pending">Pending</SelectItem>
                                <SelectItem value="Confirmed">Confirmed</SelectItem>
                                <SelectItem value="Completed">Completed</SelectItem>
                                <SelectItem value="Cancelled">Cancelled</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="flex justify-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => navigate(createPageUrl("ViewInvoice") + `?id=${invoice.id}`)}
                              className="hover:bg-green-50 hover:text-green-600"
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              View
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setDeleteId(invoice.id)}
                              className="hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              Remove
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the invoice
                and remove it from the database.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteInvoiceMutation.mutate(deleteId)}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <Dialog open={showBranchDialog} onOpenChange={setShowBranchDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Select Your Branch</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <p className="text-sm text-gray-600">Please select your branch to continue:</p>
              <Select value={selectedBranch} onValueChange={setSelectedBranch}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose your branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Surat Branch">Surat Branch</SelectItem>
                  <SelectItem value="UP Branch">UP Branch</SelectItem>
                  <SelectItem value="Dubai Branch">Dubai Branch</SelectItem>
                </SelectContent>
              </Select>
              <Button
                onClick={handleBranchSelection}
                disabled={!selectedBranch || updateUserBranchMutation.isPending}
                className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
              >
                {updateUserBranchMutation.isPending ? "Saving..." : "Continue"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}