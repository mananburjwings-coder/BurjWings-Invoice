import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Plus, MapPin, Users, Baby, X, Pencil, Eye } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription, // Added this import
} from "@/components/ui/dialog";

export default function SicTransport() {
  const userRole = localStorage.getItem("burjInvoice_role") || "viewer";
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    place_name: "",
    description: "",
    adult_price: "",
    child_price: "",
    image_url: "",
  });

  const queryClient = useQueryClient();

  const { data: sicTransports = [], isLoading } = useQuery({
    queryKey: ["sic-transports"],
    queryFn: async () => {
      const data = await base44.entities.SicTransport.list();
      return data.sort((a, b) =>
        (a.place_name || "").localeCompare(b.place_name || ""),
      );
    },
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.SicTransport.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sic-transports"] });
      handleCloseForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.SicTransport.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sic-transports"] });
      handleCloseForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.SicTransport.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sic-transports"] });
    },
  });

  const handleEdit = (item) => {
    setEditingId(item.id);
    setFormData({
      place_name: item.place_name || "",
      description: item.description || "",
      adult_price: item.adult_price?.toString() || "",
      child_price: item.child_price?.toString() || "",
      image_url: item.image_url || "",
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
      place_name: "",
      description: "",
      adult_price: "",
      child_price: "",
      image_url: "",
    });
  };

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
              SIC Transport
            </h1>
            <p className="text-gray-600 mt-2">
              Manage your SIC transport destinations
            </p>
          </div>
          {userRole === "admin" && (
            <Button
              onClick={() => setShowForm(true)}
              className="bg-gradient-to-r from-blue-500 to-cyan-500 shadow-lg"
            >
              <Plus className="w-5 h-5 mr-2" /> Add SIC Transport
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-gray-500">Loading...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sicTransports.map((item) => (
              <Card
                key={item.id}
                className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg overflow-hidden group"
              >
                {item.image_url && (
                  <div className="h-48 overflow-hidden">
                    <img
                      src={item.image_url}
                      alt={item.place_name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                )}
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-xl">{item.place_name}</CardTitle>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(item)}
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
                          onClick={() => {
                            if (
                              window.confirm(
                                "Are you sure you want to delete this route?",
                              )
                            ) {
                              deleteMutation.mutate(item.id);
                            }
                          }}
                          className="text-red-500 hover:bg-red-50"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 text-sm mb-4">
                    {item.description}
                  </p>
                  <div className="space-y-1">
                    <p className="text-blue-600 font-bold">
                      Adult: AED {parseFloat(item.adult_price || 0).toFixed(2)}
                    </p>
                    <p className="text-green-600 font-bold">
                      Child: AED {parseFloat(item.child_price || 0).toFixed(2)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={showForm} onOpenChange={handleCloseForm}>
          <DialogContent className="max-w-2xl bg-white">
            <DialogHeader>
              <DialogTitle>
                {editingId ? "Edit" : "Add"} SIC Transport
              </DialogTitle>
              {/* This fixes the accessibility warning */}
              <DialogDescription>
                {editingId
                  ? "Update the details and pricing for this transportation route."
                  : "Fill in the details to add a new seat-in-coach transportation destination."}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="place_name">Place Name *</Label>
                <Input
                  id="place_name"
                  disabled={userRole !== "admin"}
                  value={formData.place_name}
                  onChange={(e) =>
                    setFormData({ ...formData, place_name: e.target.value })
                  }
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Adult Price (AED)</Label>
                  <Input
                    disabled={userRole !== "admin"}
                    type="number"
                    step="0.01"
                    value={formData.adult_price}
                    onChange={(e) =>
                      setFormData({ ...formData, adult_price: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <Label>Child Price (AED)</Label>
                  <Input
                    disabled={userRole !== "admin"}
                    type="number"
                    step="0.01"
                    value={formData.child_price}
                    onChange={(e) =>
                      setFormData({ ...formData, child_price: e.target.value })
                    }
                    required
                  />
                </div>
              </div>
              <div>
                <Label>Description</Label>
                <Textarea
                  disabled={userRole !== "admin"}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Image URL</Label>
                <Input
                  disabled={userRole !== "admin"}
                  value={formData.image_url}
                  placeholder="https://example.com/image.jpg"
                  onChange={(e) =>
                    setFormData({ ...formData, image_url: e.target.value })
                  }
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
                {userRole === "admin" && (
                  <Button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700"
                    disabled={
                      createMutation.isPending || updateMutation.isPending
                    }
                  >
                    {createMutation.isPending || updateMutation.isPending
                      ? "Saving..."
                      : "Save"}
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
