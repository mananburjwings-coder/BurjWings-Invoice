import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Globe, Calendar, X, Pencil, Eye } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function VisaRates() {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    country: "",
    duration: "30 days",
    adult_price: "",
    child_price: "",
  });

  const queryClient = useQueryClient();
  const userRole = localStorage.getItem("burjInvoice_role") || "viewer";

  const { data: visas = [], isLoading } = useQuery({
    queryKey: ["visas"],
    queryFn: async () => {
      const data = await base44.entities.Visa.list();
      return data.sort((a, b) =>
        (a.country || "").localeCompare(b.country || ""),
      );
    },
  });

  const createMutation = useMutation({
    mutationFn: (data) => {
      if (userRole !== "admin") throw new Error("Unauthorized");
      return base44.entities.Visa.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["visas"] });
      setShowForm(false);
      setEditingId(null);
      setFormData({
        country: "",
        duration: "30 days",
        adult_price: "",
        child_price: "",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => {
      if (userRole !== "admin") throw new Error("Unauthorized");
      return base44.entities.Visa.update(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["visas"] });
      setShowForm(false);
      setEditingId(null);
      setFormData({
        country: "",
        duration: "30 days",
        adult_price: "",
        child_price: "",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => {
      if (userRole !== "admin") throw new Error("Unauthorized");
      return base44.entities.Visa.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["visas"] });
    },
  });

  const handleEdit = (visa) => {
    setEditingId(visa.id);
    setFormData({
      country: visa.country || "",
      duration: visa.duration || "30 days",
      adult_price: visa.adult_price?.toString() || "",
      child_price: visa.child_price?.toString() || "",
    });
    setShowForm(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (userRole !== "admin") return;

    const data = {
      ...formData,
      adult_price: parseFloat(formData.adult_price) || 0,
      child_price: parseFloat(formData.child_price) || 0,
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
    setFormData({
      country: "",
      duration: "30 days",
      adult_price: "",
      child_price: "",
    });
  };

  const groupedVisas = visas.reduce((acc, visa) => {
    if (!acc[visa.country]) {
      acc[visa.country] = [];
    }
    acc[visa.country].push(visa);
    return acc;
  }, {});

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
              Visa Rates
            </h1>
            <p className="text-gray-600 mt-2">
              Manage visa pricing for different countries
            </p>
          </div>
          {userRole === "admin" && (
            <Button
              onClick={() => setShowForm(true)}
              className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 shadow-lg"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add Visa Rate
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-gray-500">
            Loading visa rates...
          </div>
        ) : Object.keys(groupedVisas).length === 0 ? (
          <Card className="bg-white/80 backdrop-blur-sm border-blue-100">
            <CardContent className="py-16 text-center">
              <Globe className="w-20 h-20 mx-auto text-gray-300 mb-4" />
              <h3 className="text-xl font-semibold text-gray-700 mb-2">
                No Visa Rates Yet
              </h3>
              <p className="text-gray-500 mb-6">
                Start by adding your first visa rate
              </p>
              {userRole === "admin" && (
                <Button
                  onClick={() => setShowForm(true)}
                  className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Add First Visa Rate
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Object.entries(groupedVisas).map(([country, countryVisas]) => (
              <Card
                key={country}
                className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <CardHeader className="border-b border-blue-100 bg-gradient-to-r from-blue-50 to-cyan-50">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-500 rounded-lg">
                      <Globe className="w-6 h-6 text-white" />
                    </div>
                    <CardTitle className="text-xl">{country}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="space-y-3">
                    {countryVisas.map((visa) => (
                      <div
                        key={visa.id}
                        className={`p-4 rounded-lg ${visa.duration === "30 days" ? "bg-green-50 border border-green-200" : "bg-purple-50 border border-purple-200"}`}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <Calendar
                              className={`w-4 h-4 ${visa.duration === "30 days" ? "text-green-600" : "text-purple-600"}`}
                            />
                            <span
                              className={`font-semibold ${visa.duration === "30 days" ? "text-green-700" : "text-purple-700"}`}
                            >
                              {visa.duration}
                            </span>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(visa)}
                              className="h-7 w-7 hover:bg-blue-100"
                            >
                              {userRole === "admin" ? (
                                <Pencil className="w-3 h-3" />
                              ) : (
                                <Eye className="w-3 h-3" />
                              )}
                            </Button>
                            {userRole === "admin" && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => deleteMutation.mutate(visa.id)}
                                className="h-7 w-7 hover:bg-red-100"
                              >
                                <X className="w-3 h-3" />
                              </Button>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <p className="text-gray-600">Adult (18+)</p>
                            <p
                              className={`font-bold ${visa.duration === "30 days" ? "text-green-600" : "text-purple-600"}`}
                            >
                              AED{" "}
                              {(parseFloat(visa.adult_price) || 0).toFixed(2)}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-600">Child (&lt;18)</p>
                            <p
                              className={`font-bold ${visa.duration === "30 days" ? "text-green-600" : "text-purple-600"}`}
                            >
                              AED{" "}
                              {(parseFloat(visa.child_price) || 0).toFixed(2)}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={showForm} onOpenChange={handleCloseForm}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-2xl">
                {userRole === "admin"
                  ? editingId
                    ? "Edit Visa Rate"
                    : "Add New Visa Rate"
                  : "View Visa Details"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="country">Country *</Label>
                <Input
                  id="country"
                  disabled={userRole !== "admin"}
                  value={formData.country}
                  onChange={(e) =>
                    setFormData({ ...formData, country: e.target.value })
                  }
                  placeholder="e.g., UAE (Dubai)"
                  required
                />
              </div>
              <div>
                <Label htmlFor="duration">Duration *</Label>
                <Select
                  disabled={userRole !== "admin"}
                  value={formData.duration}
                  onValueChange={(value) =>
                    setFormData({ ...formData, duration: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30 days">30 Days</SelectItem>
                    <SelectItem value="60 days">60 Days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="adult_price">Adult Price (AED) *</Label>
                  <Input
                    id="adult_price"
                    type="number"
                    step="0.01"
                    disabled={userRole !== "admin"}
                    value={formData.adult_price}
                    onChange={(e) =>
                      setFormData({ ...formData, adult_price: e.target.value })
                    }
                    placeholder="0.00"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="child_price">Child Price (AED) *</Label>
                  <Input
                    id="child_price"
                    type="number"
                    step="0.01"
                    disabled={userRole !== "admin"}
                    value={formData.child_price}
                    onChange={(e) =>
                      setFormData({ ...formData, child_price: e.target.value })
                    }
                    placeholder="0.00"
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCloseForm}
                >
                  {userRole === "admin" ? "Cancel" : "Close"}
                </Button>
                {userRole === "admin" && (
                  <Button
                    type="submit"
                    className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
                    disabled={
                      createMutation.isPending || updateMutation.isPending
                    }
                  >
                    {createMutation.isPending || updateMutation.isPending
                      ? "Saving..."
                      : editingId
                        ? "Update Visa Rate"
                        : "Add Visa Rate"}
                  </Button>
                )}
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
