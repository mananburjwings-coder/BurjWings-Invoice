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
  Search,
  Pencil,
  Trash2,
  X,
  Image as ImageIcon,
  Eye,
  Upload,
  Loader2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { isWithinInterval, parseISO, startOfDay, endOfDay } from "date-fns";

export default function ReceiptBook() {
  const getTodayDate = () => new Date().toISOString().split("T")[0];
  const userRole = localStorage.getItem("burjInvoice_role") || "viewer";

  const [showForm, setShowForm] = useState(false);
  const [editingInvoiceNumber, setEditingInvoiceNumber] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState({ fromDate: "", toDate: "" });
  const [uploadingFile, setUploadingFile] = useState(false);
  const [showImageDialog, setShowImageDialog] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [formData, setFormData] = useState({
    invoice_number: "",
    customer_name: "",
    total_cost_amount: "",
    selling_price: "",
    notes: "",
    payment_entries: [
      {
        id: null,
        amount_received: "",
        payment_date: getTodayDate(),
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

  // EDIT: Filter invoices to show only those belonging to the current user's branch
  const branchInvoices = invoices.filter((inv) => {
    const userBranch =
      localStorage.getItem("burjInvoice_branch") || currentUser?.branch;
    return inv.branch === userBranch;
  });

  const createMutation = useMutation({
    mutationFn: (data) => {
      const entity =
        base44.entities.CashBook ||
        base44.entities.Cashbook ||
        base44.entities.cashbook;

      if (!entity) {
        throw new Error(
          "CashBook entity is missing from base44 configuration. Check base44Client.js",
        );
      }

      return entity.create(data);
    },
    onError: (error) => {
      alert(error.message);
    },
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.CashBook.update(id, data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => {
      if (userRole !== "admin") return;
      return base44.entities.CashBook.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cashbook"] });
      setDeleteId(null);
    },
  });

  const resetForm = () => {
    setFormData({
      invoice_number: "",
      customer_name: "",
      total_cost_amount: "",
      selling_price: "",
      notes: "",
      payment_entries: [
        {
          id: null,
          amount_received: "",
          payment_date: getTodayDate(),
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
          payment_date: getTodayDate(),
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
    newEntries[index][field] = value;
    setFormData({ ...formData, payment_entries: newEntries });
  };

  // EDIT: Added specific file upload handler for attachments
  const handleFileUpload = async (index, file) => {
    if (!file) return;
    setUploadingFile(true);
    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      if (result.file_url) {
        updatePaymentEntry(index, "attachment_url", result.file_url);
      }
    } catch (error) {
      console.error("Error uploading file:", error);
    }
    setUploadingFile(false);
  };

  const handleEdit = (invoiceNumber) => {
    const invoiceRecords = cashRecords.filter(
      (rec) => rec.invoice_number === invoiceNumber,
    );
    if (invoiceRecords.length > 0) {
      const firstRecord = invoiceRecords[0];
      setEditingInvoiceNumber(invoiceNumber);
      setFormData({
        invoice_number: invoiceNumber,
        customer_name: firstRecord.customer_name || "",
        total_cost_amount: firstRecord.total_cost_amount?.toString() || "",
        selling_price: firstRecord.selling_price?.toString() || "",
        notes: firstRecord.notes || "",
        payment_entries: invoiceRecords.map((rec) => ({
          id: rec.id,
          amount_received: rec.amount_received?.toString() || "",
          payment_date: rec.payment_date || getTodayDate(),
          payment_method: rec.payment_method || "Cash",
          attachment_url: rec.attachment_url || "",
        })),
      });
      setShowForm(true);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const costAmount = parseFloat(formData.total_cost_amount) || 0;
      const sellingPrice = parseFloat(formData.selling_price) || 0;
      const totalReceived = formData.payment_entries.reduce(
        (sum, entry) => sum + (parseFloat(entry.amount_received) || 0),
        0,
      );
      const due = sellingPrice - totalReceived;
      const status =
        due <= 0
          ? "Fully Paid"
          : totalReceived > 0
            ? "Partially Paid"
            : "Pending";

      for (const entry of formData.payment_entries) {
        const entryData = {
          invoice_number: formData.invoice_number,
          customer_name: formData.customer_name,
          total_cost_amount: costAmount,
          selling_price: sellingPrice,
          amount_received: parseFloat(entry.amount_received) || 0,
          amount_due: due,
          payment_date: entry.payment_date || getTodayDate(),
          payment_method: entry.payment_method || "Cash",
          attachment_url: entry.attachment_url || "",
          notes: formData.notes,
          branch:
            localStorage.getItem("burjInvoice_branch") ||
            currentUser?.branch ||
            "Unknown",
          status: status,
        };

        if (!entry.id) {
          await createMutation.mutateAsync(entryData);
        } else {
          await updateMutation.mutateAsync({ id: entry.id, data: entryData });
        }
      }

      queryClient.invalidateQueries({ queryKey: ["cashbook"] });
      setShowForm(false);
      setEditingInvoiceNumber(null);
      resetForm();
    } catch (error) {
      console.error("Update Error:", error);
    }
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
        total_cost_amount: invoice.total_amount?.toString() || "",
        selling_price: invoice.selling_price?.toString() || "",
      }));
    }
  };

  const groupedRecords = cashRecords.reduce((acc, rec) => {
    const branch =
      localStorage.getItem("burjInvoice_branch") || currentUser?.branch;
    if (branch && rec.branch !== branch) return acc;
    if (!acc[rec.invoice_number]) {
      acc[rec.invoice_number] = { ...rec, records: [] };
    }
    acc[rec.invoice_number].records.push(rec);
    return acc;
  }, {});

  const invoicesList = Object.values(groupedRecords).map((group) => {
    const totalReceived = group.records.reduce(
      (sum, r) => sum + (parseFloat(r.amount_received) || 0),
      0,
    );
    const sellingPrice = parseFloat(group.selling_price) || 0;
    return {
      ...group,
      total_received: totalReceived,
      amount_due: sellingPrice - totalReceived,
    };
  });

  let filteredRecords = invoicesList;

  if (searchTerm) {
    filteredRecords = filteredRecords.filter(
      (rec) =>
        rec.invoice_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        rec.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  }

  if (dateFilter.fromDate && dateFilter.toDate) {
    filteredRecords = filteredRecords.filter((rec) => {
      if (!rec.created_date) return false;
      const recordDate = parseISO(rec.created_date);
      return isWithinInterval(recordDate, {
        start: startOfDay(parseISO(dateFilter.fromDate)),
        end: endOfDay(parseISO(dateFilter.toDate)),
      });
    });
  }

  const totalCostAmount = filteredRecords.reduce(
    (sum, inv) => sum + (parseFloat(inv.total_cost_amount) || 0),
    0,
  );
  const totalSellingPrice = filteredRecords.reduce(
    (sum, inv) => sum + (parseFloat(inv.selling_price) || 0),
    0,
  );
  const totalReceived = filteredRecords.reduce(
    (sum, inv) => sum + inv.total_received,
    0,
  );
  const totalDue = filteredRecords.reduce(
    (sum, inv) => sum + inv.amount_due,
    0,
  );

  const getStatusColor = (status) => {
    switch (status) {
      case "Fully Paid":
        return "bg-green-100 text-green-700 border-green-200";
      case "Partially Paid":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "Pending":
        return "bg-red-100 text-red-700 border-red-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
              Receipt Book
            </h1>
            <p className="text-gray-600 mt-2">
              Track payments and cash transactions
            </p>
          </div>
          <Button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 shadow-lg"
          >
            <Plus className="w-5 h-5 mr-2" /> Add Transaction
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Cost
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                AED {totalCostAmount.toFixed(2)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Selling
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600">
                AED {totalSellingPrice.toFixed(2)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Received
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                AED {totalReceived.toFixed(2)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Due
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                AED {totalDue.toFixed(2)}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg">
          <CardHeader>
            <div className="flex flex-col md:flex-row gap-4 items-center">
              <div className="flex items-center gap-2 flex-1 border rounded px-3 bg-white w-full">
                <Search className="w-4 h-4 text-gray-500" />
                <input
                  className="w-full py-2 outline-none text-sm"
                  placeholder="Search invoice or customer..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    From:
                  </span>
                  <Input
                    type="date"
                    className="w-36 h-9 text-xs border-slate-300"
                    value={dateFilter.fromDate}
                    onChange={(e) =>
                      setDateFilter({ ...dateFilter, fromDate: e.target.value })
                    }
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    To:
                  </span>
                  <Input
                    type="date"
                    className="w-36 h-9 text-xs border-slate-300"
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
                    className="h-9 text-blue-600"
                    onClick={() => setDateFilter({ fromDate: "", toDate: "" })}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8">Loading...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="text-left p-3">Invoice #</th>
                      <th className="text-left p-3">Customer</th>
                      <th className="text-right p-3">Selling Price</th>
                      <th className="text-right p-3">Received</th>
                      <th className="text-right p-3">Due</th>
                      <th className="text-center p-3">Status</th>
                      <th className="text-center p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRecords.map((record) => (
                      <tr
                        key={record.invoice_number}
                        className="border-b hover:bg-gray-50"
                      >
                        <td className="p-3 font-mono">
                          {record.invoice_number}
                        </td>
                        <td className="p-3 font-semibold">
                          {record.customer_name}
                        </td>
                        <td className="p-3 text-right">
                          AED {parseFloat(record.selling_price).toFixed(2)}
                        </td>
                        <td className="p-3 text-right text-green-600 font-bold">
                          AED {record.total_received.toFixed(2)}
                        </td>
                        <td className="p-3 text-right text-red-600 font-bold">
                          AED {record.amount_due.toFixed(2)}
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-semibold border ${getStatusColor(record.status)}`}
                          >
                            {record.status}
                          </span>
                        </td>
                        <td className="p-3 flex justify-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEdit(record.invoice_number)}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          {userRole === "admin" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setDeleteId(record.records[0].id)}
                              className="text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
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
          <DialogContent className="max-w-4xl bg-white max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingInvoiceNumber ? "Edit Transaction" : "New Transaction"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Invoice Number</Label>
                  <Select
                    disabled={!!editingInvoiceNumber}
                    value={formData.invoice_number}
                    onValueChange={(v) => {
                      setFormData({ ...formData, invoice_number: v });
                      loadInvoiceData(v);
                    }}
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="Select Invoice" />
                    </SelectTrigger>
                    <SelectContent>
                      {/* EDIT: Showing only branch-specific invoices in the dropdown */}
                      {branchInvoices.map((inv) => (
                        <SelectItem key={inv.id} value={inv.invoice_number}>
                          {inv.invoice_number}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Customer</Label>
                  <Input
                    value={formData.customer_name}
                    readOnly
                    className="bg-gray-50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Total Cost Amount (AED)</Label>
                  <Input
                    value={formData.total_cost_amount}
                    readOnly
                    className="bg-gray-100"
                  />
                </div>
                <div>
                  <Label>Selling Price (AED) *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.selling_price}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        selling_price: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="font-bold">Payment Entries</Label>
                  <Button
                    type="button"
                    onClick={addPaymentEntry}
                    variant="outline"
                    size="sm"
                    className="text-green-600 border-green-600"
                  >
                    + Add Entry
                  </Button>
                </div>
                {formData.payment_entries.map((entry, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end border p-3 rounded bg-slate-50"
                  >
                    <div>
                      <Label className="text-xs">Amount</Label>
                      <Input
                        disabled={!!entry.id}
                        type="number"
                        value={entry.amount_received}
                        onChange={(e) =>
                          updatePaymentEntry(
                            index,
                            "amount_received",
                            e.target.value,
                          )
                        }
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Date</Label>
                      <Input
                        disabled={!!entry.id}
                        type="date"
                        value={entry.payment_date}
                        max={getTodayDate()}
                        onChange={(e) =>
                          updatePaymentEntry(
                            index,
                            "payment_date",
                            e.target.value,
                          )
                        }
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Method</Label>
                      <Select
                        disabled={!!entry.id}
                        value={entry.payment_method}
                        onValueChange={(v) =>
                          updatePaymentEntry(index, "payment_method", v)
                        }
                      >
                        <SelectTrigger className="bg-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Cash">Cash</SelectItem>
                          <SelectItem value="Bank Transfer">
                            Bank Transfer
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {/* EDIT: Added attachment/upload column for each payment entry */}
                    <div className="flex flex-col gap-1">
                      <Label className="text-xs">Proof</Label>
                      <div className="flex gap-2">
                        {!entry.attachment_url ? (
                          <div className="relative w-full">
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={(e) =>
                                handleFileUpload(index, e.target.files[0])
                              }
                              className="hidden"
                              id={`file-upload-${index}`}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="w-full"
                              onClick={() =>
                                document
                                  .getElementById(`file-upload-${index}`)
                                  .click()
                              }
                              disabled={uploadingFile}
                            >
                              {uploadingFile ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Upload className="w-4 h-4 mr-2" />
                              )}
                              Upload
                            </Button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="w-full text-blue-600 border-blue-200 bg-blue-50"
                            onClick={() => {
                              setSelectedImage(entry.attachment_url);
                              setShowImageDialog(true);
                            }}
                          >
                            <ImageIcon className="w-4 h-4 mr-2" /> View
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="flex justify-end">
                      {!entry.id && (
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => removePaymentEntry(index)}
                        >
                          <X className="w-4 h-4 text-red-500" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <Textarea
                placeholder="Notes..."
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
              />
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
                  disabled={
                    createMutation.isPending || updateMutation.isPending
                  }
                >
                  {createMutation.isPending || updateMutation.isPending
                    ? "Saving..."
                    : "Save Changes"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={showImageDialog} onOpenChange={setShowImageDialog}>
          <DialogContent className="max-w-3xl bg-white border-none shadow-2xl p-0 overflow-hidden">
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-2 right-2 bg-black/20 hover:bg-black/40 text-white rounded-full z-10"
                onClick={() => setShowImageDialog(false)}
              >
                <X className="w-5 h-5" />
              </Button>
              <img
                src={selectedImage}
                alt="Transaction Proof"
                className="w-full h-auto object-contain max-h-[80vh]"
              />
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
