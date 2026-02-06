import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Bus, MapPin, X, Pencil, Eye } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function Transportation() {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    type: "",
    name: "",
    from_location: "",
    to_location: "",
    seater_options: [
      { seater: 7, price: "" },
      { seater: 14, price: "" },
      { seater: 22, price: "" },
      { seater: 35, price: "" },
      { seater: 50, price: "" },
    ],
  });

  const queryClient = useQueryClient();
  const userRole = localStorage.getItem("burjInvoice_role") || "viewer";

  const { data: transportation = [], isLoading } = useQuery({
    queryKey: ["transportation"],
    queryFn: async () => {
      const data = await base44.entities.Transportation.list();
      return data.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    },
  });

  const createMutation = useMutation({
    mutationFn: (data) => {
      if (userRole !== "admin") throw new Error("Unauthorized");
      return base44.entities.Transportation.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transportation"] });
      setShowForm(false);
      setEditingId(null);
      setFormData({
        type: "",
        name: "",
        from_location: "",
        to_location: "",
        seater_options: [
          { seater: 7, price: "" },
          { seater: 14, price: "" },
          { seater: 22, price: "" },
          { seater: 35, price: "" },
          { seater: 50, price: "" },
        ],
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => {
      if (userRole !== "admin") throw new Error("Unauthorized");
      return base44.entities.Transportation.update(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transportation"] });
      setShowForm(false);
      setEditingId(null);
      setFormData({
        type: "",
        name: "",
        from_location: "",
        to_location: "",
        seater_options: [
          { seater: 7, price: "" },
          { seater: 14, price: "" },
          { seater: 22, price: "" },
          { seater: 35, price: "" },
          { seater: 50, price: "" },
        ],
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => {
      if (userRole !== "admin") throw new Error("Unauthorized");
      return base44.entities.Transportation.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transportation"] });
    },
  });

  const handleEdit = (transport) => {
    setEditingId(transport.id);
    setFormData({
      type: transport.type || "",
      name: transport.name || "",
      from_location: transport.from_location || "",
      to_location: transport.to_location || "",
      seater_options: transport.seater_options || [
        { seater: 7, price: "" },
        { seater: 14, price: "" },
        { seater: 22, price: "" },
        { seater: 35, price: "" },
        { seater: 50, price: "" },
      ],
    });
    setShowForm(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (userRole !== "admin") return;
    const data = {
      ...formData,
      seater_options: formData.seater_options
        .map((opt) => ({
          seater: opt.seater,
          price: parseFloat(opt.price) || 0,
        }))
        .filter((opt) => opt.price > 0),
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
      type: "",
      name: "",
      from_location: "",
      to_location: "",
      seater_options: [
        { seater: 7, price: "" },
        { seater: 14, price: "" },
        { seater: 22, price: "" },
        { seater: 35, price: "" },
        { seater: 50, price: "" },
      ],
    });
  };

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
              Transportation
            </h1>
            <p className="text-gray-600 mt-2">Manage your transport services</p>
          </div>
          {userRole === "admin" && (
            <Button
              onClick={() => setShowForm(true)}
              className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 shadow-lg"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add Transportation
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-gray-500">
            Loading transportation...
          </div>
        ) : transportation.length === 0 ? (
          <Card className="bg-white/80 backdrop-blur-sm border-blue-100">
            <CardContent className="py-16 text-center">
              <Bus className="w-20 h-20 mx-auto text-gray-300 mb-4" />
              <h3 className="text-xl font-semibold text-gray-700 mb-2">
                No Transportation Yet
              </h3>
              <p className="text-gray-500 mb-6">
                Start by adding your first transport option
              </p>
              {userRole === "admin" && (
                <Button
                  onClick={() => setShowForm(true)}
                  className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Add First Transport
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {transportation.map((transport) => (
              <Card
                key={transport.id}
                className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="inline-block px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium mb-2">
                        {transport.type}
                      </div>
                      <CardTitle className="text-xl">
                        {transport.name}
                      </CardTitle>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(transport)}
                        className="hover:bg-blue-50 hover:text-blue-600"
                      >
                        {userRole === "admin" ? (
                          <Pencil className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </Button>
                      {userRole === "admin" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteMutation.mutate(transport.id)}
                          className="hover:bg-red-50 hover:text-red-600"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {transport.from_location && transport.to_location && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <MapPin className="w-4 h-4 text-blue-500" />
                        <span>
                          {transport.from_location} → {transport.to_location}
                        </span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={showForm} onOpenChange={handleCloseForm}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-2xl">
                {userRole === "admin"
                  ? editingId
                    ? "Edit Transportation"
                    : "Add New Transportation"
                  : "View Transportation Details"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Name/Description *</Label>
                <Input
                  id="name"
                  disabled={userRole !== "admin"}
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="e.g., Full Day PVT Transportation"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="from_location">From Location</Label>
                  <Input
                    id="from_location"
                    disabled={userRole !== "admin"}
                    value={formData.from_location}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        from_location: e.target.value,
                      })
                    }
                    placeholder="Starting point"
                  />
                </div>
                <div>
                  <Label htmlFor="to_location">To Location</Label>
                  <Input
                    id="to_location"
                    disabled={userRole !== "admin"}
                    value={formData.to_location}
                    onChange={(e) =>
                      setFormData({ ...formData, to_location: e.target.value })
                    }
                    placeholder="Destination"
                  />
                </div>
              </div>
              <div>
                <Label className="text-base font-semibold mb-3 block">
                  Seater Options & Prices (AED per day)
                </Label>
                <div className="space-y-3 bg-gray-50 p-4 rounded-lg">
                  {[7, 14, 22, 35, 50].map((seater, index) => (
                    <div
                      key={seater}
                      className="grid grid-cols-2 gap-4 items-center"
                    >
                      <Label
                        htmlFor={`seater-${seater}`}
                        className="font-medium"
                      >
                        {seater} Seater
                      </Label>
                      <Input
                        id={`seater-${seater}`}
                        type="number"
                        step="0.01"
                        disabled={userRole !== "admin"}
                        value={formData.seater_options[index]?.price || ""}
                        onChange={(e) => {
                          const newSeaterOptions = [...formData.seater_options];
                          newSeaterOptions[index] = {
                            seater,
                            price: e.target.value,
                          };
                          setFormData({
                            ...formData,
                            seater_options: newSeaterOptions,
                          });
                        }}
                        placeholder="0.00"
                      />
                    </div>
                  ))}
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
                        ? "Update Transportation"
                        : "Add Transportation"}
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
