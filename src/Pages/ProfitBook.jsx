import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  TrendingUp,
  DollarSign,
  Percent,
  Search,
  Pencil,
  Trash2,
  Filter,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format } from "date-fns";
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

export default function ProfitBook() {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [formData, setFormData] = useState({
    type: "Invoice",
    invoice_number: "",
    customer_name: "",
    total_amount: "",
    cost_amount: "",
    profit_amount: "",
    profit_percentage: "",
    date: "",
    notes: "",
    status: "Pending",
  });
  const [costLocked, setCostLocked] = useState(false);

  const queryClient = useQueryClient();

  const { data: currentUser } = useQuery({
    queryKey: ["currentUser"],
    queryFn: () => base44.auth.me(),
  });

  const { data: profitRecords = [], isLoading } = useQuery({
    queryKey: ["profits"],
    queryFn: () => base44.entities.Profit.list("-created_date"),
  });

  const { data: invoices = [] } = useQuery({
    queryKey: ["invoices"],
    queryFn: () => base44.entities.Invoice.list(),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Profit.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profits"] });
      setShowForm(false);
      setEditingId(null);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Profit.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profits"] });
      setShowForm(false);
      setEditingId(null);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Profit.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profits"] });
      setDeleteId(null);
    },
  });

  const resetForm = () => {
    setFormData({
      type: "Invoice",
      invoice_number: "",
      customer_name: "",
      total_amount: "",
      cost_amount: "",
      profit_amount: "",
      profit_percentage: "",
      date: "",
      notes: "",
      status: "Pending",
    });
    setCostLocked(false);
  };

  const handleEdit = (record) => {
    setEditingId(record.id);
    setFormData({
      type: record.type || "Invoice",
      invoice_number: record.invoice_number || "",
      customer_name: record.customer_name || "",
      total_amount: record.total_amount?.toString() || "",
      cost_amount: record.cost_amount?.toString() || "",
      profit_amount: record.profit_amount?.toString() || "",
      profit_percentage: record.profit_percentage?.toString() || "",
      date: record.date || "",
      notes: record.notes || "",
      status: record.status || "Pending",
    });
    setCostLocked(record.type === "Invoice" && !!record.invoice_number);
    setShowForm(true);
  };

  const calculateProfit = (sellingPrice, cost) => {
    const sellingAmt = parseFloat(sellingPrice) || 0;
    const costAmt = parseFloat(cost) || 0;
    const profit = sellingAmt - costAmt;
    const percentage = sellingAmt > 0 ? (profit / sellingAmt) * 100 : 0;
    return { profit, percentage };
  };

  const handleAmountChange = (field, value) => {
    const newFormData = { ...formData, [field]: value };

    if (field === "total_amount" || field === "cost_amount") {
      const { profit, percentage } = calculateProfit(
        newFormData.total_amount,
        newFormData.cost_amount,
      );
      newFormData.profit_amount = profit.toFixed(2);
      newFormData.profit_percentage = percentage.toFixed(2);
    }

    setFormData(newFormData);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const data = {
      ...formData,
      total_amount: parseFloat(formData.total_amount) || 0,
      cost_amount: parseFloat(formData.cost_amount) || 0,
      profit_amount: parseFloat(formData.profit_amount) || 0,
      profit_percentage: parseFloat(formData.profit_percentage) || 0,
      branch: currentUser?.branch || "Unknown",
    };

    if (editingId) {
      updateMutation.mutate({ id: editingId, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingId(null);
    resetForm();
  };

  const loadInvoiceData = (invoiceNumber) => {
    const invoice = invoices.find(
      (inv) => inv.invoice_number === invoiceNumber,
    );
    if (invoice) {
      const costAmount = invoice.total_amount?.toString() || "";
      setFormData((prev) => ({
        ...prev,
        customer_name: invoice.customer_name || "",
        cost_amount: costAmount,
        total_amount: "",
        profit_amount: "",
        profit_percentage: "",
      }));
      setCostLocked(true); // Lock the cost field when loading from invoice
    }
  };

  // Filter records by branch
  let branchFilteredRecords = profitRecords;
  if (currentUser?.branch) {
    branchFilteredRecords = profitRecords.filter(
      (rec) => rec.branch === currentUser.branch,
    );
  }

  // Apply type filter
  let filteredRecords =
    typeFilter === "all"
      ? branchFilteredRecords
      : branchFilteredRecords.filter((rec) => rec.type === typeFilter);

  // Apply status filter
  if (statusFilter !== "all") {
    filteredRecords = filteredRecords.filter(
      (rec) => rec.status === statusFilter,
    );
  }

  // Apply search filter
  if (searchTerm) {
    filteredRecords = filteredRecords.filter(
      (rec) =>
        rec.invoice_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        rec.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  }

  // Calculate totals
  const totalRevenue = branchFilteredRecords.reduce(
    (sum, rec) => sum + (parseFloat(rec.total_amount) || 0),
    0,
  );
  const totalCost = branchFilteredRecords.reduce(
    (sum, rec) => sum + (parseFloat(rec.cost_amount) || 0),
    0,
  );
  const totalProfit = branchFilteredRecords.reduce(
    (sum, rec) => sum + (parseFloat(rec.profit_amount) || 0),
    0,
  );

  // Branch-specific profit share percentages
  const getBranchProfitSharePercentage = () => {
    const branch = currentUser?.branch;
    switch (branch) {
      case "Surat Branch":
        return 0.49; // 49%
      case "UP Branch":
        return 0.8; // 80%
      case "Dubai Branch":
        return 1.0; // 100%
      default:
        return 0.5; // Default 50%
    }
  };

  const profitSharePercentage = getBranchProfitSharePercentage();
  const profitShareAmount = totalProfit * profitSharePercentage;

  const getStatusColor = (status) => {
    switch (status) {
      case "Completed":
        return "bg-green-100 text-green-700 border-green-200";
      case "Received":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "Pending":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case "Invoice":
        return "bg-blue-100 text-blue-700";
      case "Flight Ticket":
        return "bg-purple-100 text-purple-700";
      case "Hotel Booking":
        return "bg-orange-100 text-orange-700";
      case "Visa Service":
        return "bg-pink-100 text-pink-700";
      case "Insurance":
        return "bg-cyan-100 text-cyan-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
              Profit Book
            </h1>
            <p className="text-gray-600 mt-2">
              Track and manage your business profits
            </p>
          </div>
          <Button
            onClick={() => {
              setShowForm(true);
              resetForm();
            }}
            className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 shadow-lg"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Profit Entry
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg hover:shadow-xl transition-shadow duration-300">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">
                  Total Revenue
                </CardTitle>
                <div className="p-2 bg-white/20 rounded-lg">
                  <DollarSign className="w-5 h-5" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                AED {totalRevenue.toFixed(2)}
              </div>
              <p className="text-xs text-blue-100 mt-1">Total sales</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white shadow-lg hover:shadow-xl transition-shadow duration-300">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">
                  Total Cost
                </CardTitle>
                <div className="p-2 bg-white/20 rounded-lg">
                  <DollarSign className="w-5 h-5" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                AED {totalCost.toFixed(2)}
              </div>
              <p className="text-xs text-red-100 mt-1">Total expenses</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white shadow-lg hover:shadow-xl transition-shadow duration-300">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">
                  Total Profit
                </CardTitle>
                <div className="p-2 bg-white/20 rounded-lg">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                AED {totalProfit.toFixed(2)}
              </div>
              <p className="text-xs text-green-100 mt-1">Net profit</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white shadow-lg hover:shadow-xl transition-shadow duration-300">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">
                  Profit Share ({Math.round(profitSharePercentage * 100)}%)
                </CardTitle>
                <div className="p-2 bg-white/20 rounded-lg">
                  <Percent className="w-5 h-5" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                AED {profitShareAmount.toFixed(2)}
              </div>
              <p className="text-xs text-purple-100 mt-1">
                {Math.round(profitSharePercentage * 100)}% of total profit
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg">
          <CardHeader>
            <div className="flex flex-col gap-4">
              <CardTitle className="text-xl">All Profit Entries</CardTitle>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex items-center gap-2 flex-1">
                  <Search className="w-4 h-4 text-gray-500" />
                  <Input
                    placeholder="Search by reference number or customer name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="flex-1"
                  />
                </div>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Filter by type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="Invoice">Invoice</SelectItem>
                    <SelectItem value="Flight Ticket">Flight Ticket</SelectItem>
                    <SelectItem value="Hotel Booking">Hotel Booking</SelectItem>
                    <SelectItem value="Visa Service">Visa Service</SelectItem>
                    <SelectItem value="Insurance">Insurance</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Received">Received</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-gray-500">
                Loading profit records...
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <TrendingUp className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                <p className="mb-4">No profit records found</p>
                <Button
                  onClick={() => {
                    setShowForm(true);
                    resetForm();
                  }}
                  className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
                >
                  Add First Entry
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="text-left p-3 text-sm font-semibold text-gray-700">
                        Type
                      </th>
                      <th className="text-left p-3 text-sm font-semibold text-gray-700">
                        Reference
                      </th>
                      <th className="text-left p-3 text-sm font-semibold text-gray-700">
                        Customer
                      </th>
                      <th className="text-left p-3 text-sm font-semibold text-gray-700">
                        Date
                      </th>
                      <th className="text-right p-3 text-sm font-semibold text-gray-700">
                        Selling Price
                      </th>
                      <th className="text-right p-3 text-sm font-semibold text-gray-700">
                        Cost
                      </th>
                      <th className="text-right p-3 text-sm font-semibold text-gray-700">
                        Profit
                      </th>
                      <th className="text-center p-3 text-sm font-semibold text-gray-700">
                        %
                      </th>
                      <th className="text-center p-3 text-sm font-semibold text-gray-700">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRecords.map((record) => (
                      <tr
                        key={record.id}
                        className="border-b hover:bg-gray-50 transition-colors"
                      >
                        <td className="p-3">
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-semibold ${getTypeColor(record.type)}`}
                          >
                            {record.type}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="font-mono text-sm">
                            {record.invoice_number || "-"}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="font-semibold text-gray-900">
                            {record.customer_name}
                          </span>
                        </td>
                        <td className="p-3 text-sm text-gray-600">
                          {record.date
                            ? format(new Date(record.date), "MMM d, yyyy")
                            : "-"}
                        </td>
                        <td className="p-3 text-right font-semibold text-blue-600">
                          AED{" "}
                          {(parseFloat(record.total_amount) || 0).toFixed(2)}
                        </td>
                        <td className="p-3 text-right font-semibold text-red-600">
                          AED {(parseFloat(record.cost_amount) || 0).toFixed(2)}
                        </td>
                        <td className="p-3 text-right font-bold text-green-600">
                          AED{" "}
                          {(parseFloat(record.profit_amount) || 0).toFixed(2)}
                        </td>
                        <td className="p-3 text-center">
                          <span className="font-bold text-purple-600">
                            {(
                              parseFloat(record.profit_percentage) || 0
                            ).toFixed(1)}
                            %
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex justify-center">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(record.status)}`}
                            >
                              {record.status}
                            </span>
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

        <Dialog open={showForm} onOpenChange={handleCloseForm}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl">
                {editingId ? "Edit Profit Entry" : "Add New Profit Entry"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="type">Type *</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value) => {
                      setFormData({ ...formData, type: value });
                      if (value !== "Invoice") {
                        setCostLocked(false);
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Invoice">Invoice</SelectItem>
                      <SelectItem value="Flight Ticket">
                        Flight Ticket
                      </SelectItem>
                      <SelectItem value="Hotel Booking">
                        Hotel Booking
                      </SelectItem>
                      <SelectItem value="Visa Service">Visa Service</SelectItem>
                      <SelectItem value="Insurance">Insurance</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="invoice_number">Reference Number</Label>
                  {formData.type === "Invoice" ? (
                    <Select
                      value={formData.invoice_number}
                      onValueChange={(value) => {
                        setFormData({ ...formData, invoice_number: value });
                        loadInvoiceData(value);
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select invoice" />
                      </SelectTrigger>
                      <SelectContent>
                        {invoices.map((inv) => (
                          <SelectItem key={inv.id} value={inv.invoice_number}>
                            {inv.invoice_number} - {inv.customer_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      id="invoice_number"
                      value={formData.invoice_number}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          invoice_number: e.target.value,
                        })
                      }
                      placeholder="e.g., FLT-001, VISA-001"
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="customer_name">Customer Name *</Label>
                  <Input
                    id="customer_name"
                    value={formData.customer_name}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        customer_name: e.target.value,
                      })
                    }
                    placeholder="Customer name"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) =>
                      setFormData({ ...formData, date: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="cost_amount">
                    Total Cost (AED) *
                    {costLocked && (
                      <span className="ml-2 text-xs text-blue-600">
                        (From Invoice - Fixed)
                      </span>
                    )}
                  </Label>
                  <Input
                    id="cost_amount"
                    type="number"
                    step="0.01"
                    value={formData.cost_amount}
                    onChange={(e) =>
                      handleAmountChange("cost_amount", e.target.value)
                    }
                    placeholder="0.00"
                    required
                    className={`${costLocked ? "bg-blue-100 cursor-not-allowed" : "bg-blue-50"}`}
                    disabled={costLocked}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {costLocked
                      ? "Pre-populated from invoice (uneditable)"
                      : "Amount it costs you (e.g., invoice total)"}
                  </p>
                </div>
                <div>
                  <Label htmlFor="total_amount">
                    Total Selling Price (AED) *
                  </Label>
                  <Input
                    id="total_amount"
                    type="number"
                    step="0.01"
                    value={formData.total_amount}
                    onChange={(e) =>
                      handleAmountChange("total_amount", e.target.value)
                    }
                    placeholder="0.00"
                    required
                    className="bg-red-50"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Amount you're selling for
                  </p>
                </div>
              </div>

              <div>
                <Label htmlFor="profit_amount">Net Profit (AED)</Label>
                <Input
                  id="profit_amount"
                  type="number"
                  step="0.01"
                  value={formData.profit_amount}
                  readOnly
                  className="bg-green-50 font-bold text-green-600"
                />
              </div>

              <div>
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) =>
                    setFormData({ ...formData, status: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Received">Received</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  placeholder="Additional notes..."
                  rows={3}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCloseForm}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
                  disabled={
                    createMutation.isPending || updateMutation.isPending
                  }
                >
                  {createMutation.isPending || updateMutation.isPending
                    ? "Saving..."
                    : editingId
                      ? "Update Entry"
                      : "Add Entry"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the
                profit record.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteMutation.mutate(deleteId)}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
