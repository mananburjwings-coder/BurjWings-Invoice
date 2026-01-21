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
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  Search,
  Pencil,
  Trash2,
  X,
  Upload,
  Image as ImageIcon,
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

export default function CashBook() {
  const [showForm, setShowForm] = useState(false);
  const [editingInvoiceNumber, setEditingInvoiceNumber] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [uploadingFile, setUploadingFile] = useState(false);
  const [showImageDialog, setShowImageDialog] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [formData, setFormData] = useState({
    invoice_number: "",
    customer_name: "",
    total_cost_amount: "", // Changed from total_bill_amount
    selling_price: "", // Added new field
    notes: "",
    payment_entries: [
      {
        id: null,
        amount_received: "",
        payment_date: "",
        payment_method: "Cash",
        attachment_url: "",
      },
    ],
  });

  const queryClient = useQueryClient();

  const { data: currentUser } = useQuery({
    queryKey: ["currentUser"],
    queryFn: () => base44.auth.me(),
  });

  const { data: cashRecords = [], isLoading } = useQuery({
    queryKey: ["cashbook"],
    queryFn: () => base44.entities.CashBook.list("-created_date"),
  });

  const { data: invoices = [] } = useQuery({
    queryKey: ["invoices"],
    queryFn: () => base44.entities.Invoice.list(),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.CashBook.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cashbook"] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.CashBook.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cashbook"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.CashBook.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cashbook"] });
      setDeleteId(null);
    },
  });

  const resetForm = () => {
    setFormData({
      invoice_number: "",
      customer_name: "",
      total_cost_amount: "", // Changed from total_bill_amount
      selling_price: "", // Added new field
      notes: "",
      payment_entries: [
        {
          id: null,
          amount_received: "",
          payment_date: "",
          payment_method: "Cash",
          attachment_url: "",
        },
      ],
    });
  };

  const addPaymentEntry = () => {
    setFormData({
      ...formData,
      payment_entries: [
        ...formData.payment_entries,
        {
          id: null,
          amount_received: "",
          payment_date: "",
          payment_method: "Cash",
          attachment_url: "",
        },
      ],
    });
  };

  const removePaymentEntry = (index) => {
    if (formData.payment_entries.length <= 1) return;
    setFormData({
      ...formData,
      payment_entries: formData.payment_entries.filter((_, i) => i !== index),
    });
  };

  const updatePaymentEntry = (index, field, value) => {
    const newEntries = [...formData.payment_entries];
    // Only allow editing if this entry doesn't have an ID (i.e., it's a new entry)
    if (!newEntries[index].id) {
      newEntries[index][field] = value;
      setFormData({
        ...formData,
        payment_entries: newEntries,
      });
    }
  };

  const handleFileUpload = async (index, file) => {
    if (!file) return;

    // Check if file is an image
    if (!file.type.startsWith("image/")) {
      alert("Please upload only image files (JPG, PNG, etc.)");
      return;
    }

    setUploadingFile(true);
    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      if (result.file_url) {
        updatePaymentEntry(index, "attachment_url", result.file_url);
      }
    } catch (error) {
      console.error("Error uploading file:", error);
      alert("Failed to upload file. Please try again.");
    }
    setUploadingFile(false);
  };

  const handleEdit = (invoiceNumber) => {
    // Get all payment records for this invoice
    const invoiceRecords = cashRecords.filter(
      (rec) => rec.invoice_number === invoiceNumber,
    );

    if (invoiceRecords.length > 0) {
      const firstRecord = invoiceRecords[0];
      setEditingInvoiceNumber(invoiceNumber);

      setFormData({
        invoice_number: invoiceNumber,
        customer_name: firstRecord.customer_name || "",
        total_cost_amount: firstRecord.total_cost_amount?.toString() || "", // Changed field
        selling_price: firstRecord.selling_price?.toString() || "", // Added field
        notes: firstRecord.notes || "",
        payment_entries: invoiceRecords.map((rec) => ({
          id: rec.id,
          amount_received: rec.amount_received?.toString() || "",
          payment_date: rec.payment_date || "",
          payment_method: rec.payment_method || "Cash",
          attachment_url: rec.attachment_url || "",
        })),
      });
      setShowForm(true);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const costAmount = parseFloat(formData.total_cost_amount) || 0; // Changed from totalBill
    const sellingPrice = parseFloat(formData.selling_price) || 0; // Added sellingPrice
    const totalReceived = formData.payment_entries.reduce(
      (sum, entry) => sum + (parseFloat(entry.amount_received) || 0),
      0,
    );
    const due = sellingPrice - totalReceived; // Due calculated from selling price
    const status =
      due === 0
        ? "Fully Paid"
        : totalReceived > 0
          ? "Partially Paid"
          : "Pending";

    if (editingInvoiceNumber) {
      // Update existing entries and create new ones
      for (const entry of formData.payment_entries) {
        const entryData = {
          invoice_number: formData.invoice_number,
          customer_name: formData.customer_name,
          total_cost_amount: costAmount, // Changed field
          selling_price: sellingPrice, // Added field
          amount_received: parseFloat(entry.amount_received) || 0,
          amount_due: due,
          payment_date: entry.payment_date || "",
          payment_method: entry.payment_method || "Cash",
          attachment_url: entry.attachment_url || "",
          notes: formData.notes,
          branch: currentUser?.branch || "Unknown",
          status: status,
        };

        if (!entry.id) {
          // Create new entry
          await createMutation.mutateAsync(entryData);
        }
      }
    } else {
      // Create new transaction (single entry only)
      const firstEntry = formData.payment_entries[0];
      const data = {
        invoice_number: formData.invoice_number,
        customer_name: formData.customer_name,
        total_cost_amount: costAmount, // Changed field
        selling_price: sellingPrice, // Added field
        amount_received: parseFloat(firstEntry.amount_received) || 0,
        amount_due: due,
        payment_date: firstEntry.payment_date || "",
        payment_method: firstEntry.payment_method || "Cash",
        attachment_url: firstEntry.attachment_url || "",
        notes: formData.notes,
        branch: currentUser?.branch || "Unknown",
        status: status,
      };
      await createMutation.mutateAsync(data);
    }

    setShowForm(false);
    setEditingInvoiceNumber(null);
    resetForm();
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingInvoiceNumber(null);
    resetForm();
  };

  const loadInvoiceData = (invoiceNumber) => {
    const invoice = invoices.find(
      (inv) => inv.invoice_number === invoiceNumber,
    );
    if (invoice) {
      setFormData((prev) => ({
        ...prev,
        customer_name: invoice.customer_name || "",
        total_cost_amount: invoice.total_amount?.toString() || "", // Using total_amount for total_cost_amount
        selling_price: "", // Selling price will be entered manually or fetched from elsewhere if available
      }));
    }
  };

  // Filter records by branch
  let branchFilteredRecords = cashRecords;
  if (currentUser?.branch) {
    branchFilteredRecords = cashRecords.filter(
      (rec) => rec.branch === currentUser.branch,
    );
  }

  // Group records by invoice_number for display
  const groupedRecords = branchFilteredRecords.reduce((acc, rec) => {
    if (!acc[rec.invoice_number]) {
      acc[rec.invoice_number] = {
        invoice_number: rec.invoice_number,
        customer_name: rec.customer_name,
        total_cost_amount: rec.total_cost_amount, // Changed field
        selling_price: rec.selling_price, // Added field
        payment_date: rec.payment_date,
        status: rec.status,
        branch: rec.branch,
        records: [],
      };
    }
    acc[rec.invoice_number].records.push(rec);
    return acc;
  }, {});

  // Calculate totals for each grouped invoice
  const invoicesList = Object.values(groupedRecords).map((group) => {
    const totalReceived = group.records.reduce(
      (sum, r) => sum + (parseFloat(r.amount_received) || 0),
      0,
    );
    const sellingPrice = parseFloat(group.selling_price) || 0; // Changed from billAmount
    const amountDue = sellingPrice - totalReceived; // Calculated from sellingPrice

    return {
      ...group,
      total_received: totalReceived,
      amount_due: amountDue,
      payment_count: group.records.length,
    };
  });

  // Apply status filter
  let filteredRecords =
    statusFilter === "all"
      ? invoicesList
      : invoicesList.filter((rec) => rec.status === statusFilter);

  // Apply search filter
  if (searchTerm) {
    filteredRecords = filteredRecords.filter(
      (rec) =>
        rec.invoice_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        rec.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  }

  // Calculate totals from unique invoices (not all records to avoid double counting)
  const totalCostAmount = invoicesList.reduce(
    (sum, inv) => sum + (parseFloat(inv.total_cost_amount) || 0),
    0,
  ); // Changed field
  const totalSellingPrice = invoicesList.reduce(
    (sum, inv) => sum + (parseFloat(inv.selling_price) || 0),
    0,
  ); // Added field
  const totalReceived = invoicesList.reduce(
    (sum, inv) => sum + inv.total_received,
    0,
  );
  const totalDue = invoicesList.reduce((sum, inv) => sum + inv.amount_due, 0);

  const getStatusColor = (status) => {
    switch (status) {
      case "Fully Paid":
        return "bg-green-100 text-green-700 border-green-200";
      case "Partially Paid":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "Pending":
        return "bg-red-100 text-red-700 border-red-200";
      case "Sent to Branch":
        return "bg-blue-100 text-blue-700 border-blue-200"; // Keep this status if still relevant for CashBook entity
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  };

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
              Slipt Book
            </h1>
            <p className="text-gray-600 mt-2">
              Track payments and cash transactions
            </p>
          </div>
          <Button
            onClick={() => {
              resetForm(); // Reset form for new transaction
              setShowForm(true);
            }}
            className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 shadow-lg"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Transaction
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg hover:shadow-xl transition-shadow duration-300">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Total Cost Amount
                </CardTitle>{" "}
                {/* Changed title */}
                <div className="p-2 bg-blue-100 rounded-lg">
                  <DollarSign className="w-5 h-5 text-blue-600" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-gray-900">
                AED {totalCostAmount.toFixed(2)}
              </div>{" "}
              {/* Changed value */}
              <p className="text-xs text-gray-500 mt-1">Total cost</p>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-purple-100 shadow-lg hover:shadow-xl transition-shadow duration-300">
            {" "}
            {/* New card for Selling Price */}
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Total Selling Price
                </CardTitle>
                <div className="p-2 bg-purple-100 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-purple-600" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-600">
                AED {totalSellingPrice.toFixed(2)}
              </div>
              <p className="text-xs text-gray-500 mt-1">Total selling price</p>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-green-100 shadow-lg hover:shadow-xl transition-shadow duration-300">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Total Received
                </CardTitle>
                <div className="p-2 bg-green-100 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                AED {totalReceived.toFixed(2)}
              </div>
              <p className="text-xs text-gray-500 mt-1">Payments received</p>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-red-100 shadow-lg hover:shadow-xl transition-shadow duration-300">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Total Due
                </CardTitle>
                <div className="p-2 bg-red-100 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-red-600" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">
                AED {totalDue.toFixed(2)}
              </div>
              <p className="text-xs text-gray-500 mt-1">Outstanding amount</p>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg">
          <CardHeader>
            <div className="flex flex-col gap-4">
              <CardTitle className="text-xl">All Transactions</CardTitle>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex items-center gap-2 flex-1">
                  <Search className="w-4 h-4 text-gray-500" />
                  <Input
                    placeholder="Search by invoice number or customer name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="flex-1"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Partially Paid">
                      Partially Paid
                    </SelectItem>
                    <SelectItem value="Fully Paid">Fully Paid</SelectItem>
                    {/* <SelectItem value="Sent to Branch">Sent to Branch</SelectItem> // Removed this filter option */}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-gray-500">
                Loading transactions...
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <DollarSign className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                <p className="mb-4">No transactions found</p>
                <Button
                  onClick={() => setShowForm(true)}
                  className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
                >
                  Add First Transaction
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="text-left p-3 text-sm font-semibold text-gray-700">
                        Invoice #
                      </th>
                      <th className="text-left p-3 text-sm font-semibold text-gray-700">
                        Customer
                      </th>
                      <th className="text-left p-3 text-sm font-semibold text-gray-700">
                        Date
                      </th>
                      <th className="text-right p-3 text-sm font-semibold text-gray-700">
                        Cost Amount
                      </th>{" "}
                      {/* Changed header */}
                      <th className="text-right p-3 text-sm font-semibold text-gray-700">
                        Selling Price
                      </th>{" "}
                      {/* Added header */}
                      <th className="text-right p-3 text-sm font-semibold text-gray-700">
                        Received
                      </th>{" "}
                      {/* Changed header */}
                      <th className="text-right p-3 text-sm font-semibold text-gray-700">
                        Due
                      </th>
                      <th className="text-center p-3 text-sm font-semibold text-gray-700">
                        Payments
                      </th>
                      <th className="text-center p-3 text-sm font-semibold text-gray-700">
                        Attachments
                      </th>
                      <th className="text-center p-3 text-sm font-semibold text-gray-700">
                        Status
                      </th>
                      <th className="text-center p-3 text-sm font-semibold text-gray-700">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRecords.map((record) => {
                      const hasAttachments = record.records.some(
                        (r) => r.attachment_url,
                      );
                      return (
                        <tr
                          key={record.invoice_number}
                          className="border-b hover:bg-gray-50 transition-colors"
                        >
                          <td className="p-3">
                            <span className="font-mono text-sm">
                              {record.invoice_number}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className="font-semibold text-gray-900">
                              {record.customer_name}
                            </span>
                          </td>
                          <td className="p-3 text-sm text-gray-600">
                            {record.payment_date
                              ? format(
                                  new Date(record.payment_date),
                                  "MMM d, yyyy",
                                )
                              : "-"}
                          </td>
                          <td className="p-3 text-right font-semibold text-blue-600">
                            AED{" "}
                            {(
                              parseFloat(record.total_cost_amount) || 0
                            ).toFixed(2)}{" "}
                            {/* Displaying cost amount */}
                          </td>
                          <td className="p-3 text-right font-semibold text-purple-600">
                            AED{" "}
                            {(parseFloat(record.selling_price) || 0).toFixed(2)}{" "}
                            {/* Displaying selling price */}
                          </td>
                          <td className="p-3 text-right font-semibold text-green-600">
                            AED {record.total_received.toFixed(2)}
                          </td>
                          <td className="p-3 text-right font-semibold text-red-600">
                            AED {record.amount_due.toFixed(2)}
                          </td>
                          <td className="p-3 text-center">
                            <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">
                              {record.payment_count}{" "}
                              {record.payment_count === 1
                                ? "payment"
                                : "payments"}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            {hasAttachments && (
                              <ImageIcon
                                className="w-5 h-5 text-blue-600 mx-auto cursor-pointer hover:text-blue-800"
                                onClick={() =>
                                  handleEdit(record.invoice_number)
                                }
                              />
                            )}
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
                          <td className="p-3">
                            <div className="flex justify-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  handleEdit(record.invoice_number)
                                }
                                className="hover:bg-blue-50 hover:text-blue-600"
                              >
                                <Pencil className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  setDeleteId(record.records[0].id)
                                } // Assuming delete action is for the first record if multiple
                                className="hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={showForm} onOpenChange={handleCloseForm}>
          <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl">
                {editingInvoiceNumber
                  ? "Edit Transaction"
                  : "Add New Transaction"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="invoice_number">Invoice Number *</Label>
                  <Select
                    value={formData.invoice_number}
                    onValueChange={(value) => {
                      setFormData({ ...formData, invoice_number: value });
                      loadInvoiceData(value);
                    }}
                    disabled={!!editingInvoiceNumber}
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
                </div>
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
                    disabled={!!editingInvoiceNumber}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {" "}
                {/* New grid for cost and selling price */}
                <div>
                  <Label htmlFor="total_cost_amount">
                    Total Cost Amount (AED) *
                  </Label>{" "}
                  {/* Changed label */}
                  <Input
                    id="total_cost_amount"
                    type="number"
                    step="0.01"
                    value={formData.total_cost_amount}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        total_cost_amount: e.target.value,
                      })
                    }
                    placeholder="0.00"
                    required
                    disabled={!!editingInvoiceNumber}
                  />
                </div>
                <div>
                  <Label htmlFor="selling_price">Selling Price (AED) *</Label>{" "}
                  {/* Added new input */}
                  <Input
                    id="selling_price"
                    type="number"
                    step="0.01"
                    value={formData.selling_price}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        selling_price: e.target.value,
                      })
                    }
                    placeholder="0.00"
                    required
                    disabled={!!editingInvoiceNumber}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-lg font-semibold">
                    Payment Entries
                  </Label>
                  {editingInvoiceNumber && (
                    <Button
                      type="button"
                      onClick={addPaymentEntry}
                      className="bg-green-500 hover:bg-green-600"
                      size="sm"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Payment Entry
                    </Button>
                  )}
                </div>

                {formData.payment_entries.map((entry, index) => (
                  <Card
                    key={index}
                    className={`${entry.id ? "bg-gray-100 border-gray-300" : "bg-gray-50"}`}
                  >
                    <CardContent className="pt-4">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="flex items-center justify-between flex-1">
                          <span className="text-sm font-semibold text-gray-700">
                            Payment Entry #{index + 1}
                            {entry.id && (
                              <span className="ml-2 text-xs text-blue-600">
                                (Fixed - Uneditable)
                              </span>
                            )}
                            {!entry.id && editingInvoiceNumber && (
                              <span className="ml-2 text-xs text-green-600">
                                (New)
                              </span>
                            )}
                          </span>
                          {formData.payment_entries.length > 1 &&
                            !entry.id &&
                            editingInvoiceNumber && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removePaymentEntry(index)}
                                className="hover:bg-red-50 hover:text-red-600"
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            )}
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-3">
                        {" "}
                        {/* Adjusted grid columns due to removed field */}
                        <div>
                          <Label className="text-xs">
                            Amount Received (AED)
                          </Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={entry.amount_received}
                            onChange={(e) =>
                              updatePaymentEntry(
                                index,
                                "amount_received",
                                e.target.value,
                              )
                            }
                            placeholder="0.00"
                            className="h-9"
                            disabled={!!entry.id}
                          />
                        </div>
                        {/* Removed Amount Sent to Branch */}
                        <div>
                          <Label className="text-xs">Payment Date</Label>
                          <Input
                            type="date"
                            value={entry.payment_date}
                            onChange={(e) =>
                              updatePaymentEntry(
                                index,
                                "payment_date",
                                e.target.value,
                              )
                            }
                            max={getTodayDate()}
                            className="h-9"
                            disabled={!!entry.id}
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Payment Method</Label>
                          <Select
                            value={entry.payment_method}
                            onValueChange={(value) =>
                              updatePaymentEntry(index, "payment_method", value)
                            }
                            disabled={!!entry.id}
                          >
                            <SelectTrigger className="h-9">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Cash">Cash</SelectItem>
                              <SelectItem value="Card">Card</SelectItem>
                              <SelectItem value="Bank Transfer">
                                Bank Transfer
                              </SelectItem>
                              <SelectItem value="UPI">UPI</SelectItem>
                              <SelectItem value="Cheque">Cheque</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          {" "}
                          {/* Moved attachment here */}
                          <Label className="text-xs">Attachment (Image)</Label>
                          <div className="flex items-center gap-2">
                            {/* Only show file input if no attachment URL or if new entry */}
                            {!entry.id && !entry.attachment_url && (
                              <Input
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleFileUpload(index, file);
                                }}
                                disabled={uploadingFile || !!entry.id}
                                className="h-9"
                              />
                            )}
                            {/* Show view/remove buttons if attachment URL exists */}
                            {entry.attachment_url && (
                              <div className="flex items-center gap-1">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedImage(entry.attachment_url);
                                    setShowImageDialog(true);
                                  }}
                                  className="h-9"
                                >
                                  <ImageIcon className="w-4 h-4 mr-1" />
                                  View
                                </Button>
                                {/* Only allow removing attachment if it's a new entry */}
                                {!entry.id && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      updatePaymentEntry(
                                        index,
                                        "attachment_url",
                                        "",
                                      )
                                    }
                                    className="hover:bg-red-50 hover:text-red-600 h-9"
                                  >
                                    <X className="w-4 h-4" />
                                  </Button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {editingInvoiceNumber && (
                  <Card className="bg-blue-50 border-blue-200">
                    <CardContent className="pt-4">
                      <div className="grid grid-cols-3 gap-4 text-sm">
                        {" "}
                        {/* Adjusted grid */}
                        <div>
                          <p className="text-gray-600">Selling Price</p>{" "}
                          {/* Changed label */}
                          <p className="text-xl font-bold text-purple-600">
                            AED{" "}
                            {(parseFloat(formData.selling_price) || 0).toFixed(
                              2,
                            )}{" "}
                            {/* Showing selling price */}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-600">Total Received</p>
                          <p className="text-xl font-bold text-green-600">
                            AED{" "}
                            {formData.payment_entries
                              .reduce(
                                (sum, entry) =>
                                  sum +
                                  (parseFloat(entry.amount_received) || 0),
                                0,
                              )
                              .toFixed(2)}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-600">Amount Due</p>
                          <p className="text-xl font-bold text-red-600">
                            AED{" "}
                            {(
                              (parseFloat(formData.selling_price) || 0) - // Calculation based on selling price
                              formData.payment_entries.reduce(
                                (sum, entry) =>
                                  sum +
                                  (parseFloat(entry.amount_received) || 0),
                                0,
                              )
                            ).toFixed(2)}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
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
                  className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
                  disabled={
                    createMutation.isPending ||
                    updateMutation.isPending ||
                    uploadingFile
                  }
                >
                  {createMutation.isPending ||
                  updateMutation.isPending ||
                  uploadingFile
                    ? "Saving..."
                    : editingInvoiceNumber
                      ? "Update Transaction"
                      : "Add Transaction"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={showImageDialog} onOpenChange={setShowImageDialog}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Attachment</DialogTitle>
            </DialogHeader>
            <div className="p-4">
              {selectedImage && (
                <img
                  src={selectedImage}
                  alt="Payment attachment"
                  className="w-full h-auto rounded-lg shadow-lg"
                />
              )}
            </div>
          </DialogContent>
        </Dialog>

        <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the
                transaction record.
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
