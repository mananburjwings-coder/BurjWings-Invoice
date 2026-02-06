import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Plus, MapPin, Clock, Users, Baby, X, Pencil, Eye } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function Attractions() {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    location: "",
    adult_price: "",
    child_price: "",
    duration: "",
    image_url: "",
  });

  const queryClient = useQueryClient();
  const userRole = localStorage.getItem("burjInvoice_role") || "viewer";

  const { data: attractions = [], isLoading } = useQuery({
    queryKey: ["attractions"],
    queryFn: async () => {
      const data = await base44.entities.Attraction.list();
      return data.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    },
  });

  const createMutation = useMutation({
    mutationFn: (data) => {
      if (userRole !== "admin") throw new Error("Unauthorized");
      return base44.entities.Attraction.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attractions"] });
      setShowForm(false);
      setEditingId(null);
      setFormData({
        name: "",
        description: "",
        location: "",
        adult_price: "",
        child_price: "",
        duration: "",
        image_url: "",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => {
      if (userRole !== "admin") throw new Error("Unauthorized");
      return base44.entities.Attraction.update(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attractions"] });
      setShowForm(false);
      setEditingId(null);
      setFormData({
        name: "",
        description: "",
        location: "",
        adult_price: "",
        child_price: "",
        duration: "",
        image_url: "",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => {
      if (userRole !== "admin") throw new Error("Unauthorized");
      return base44.entities.Attraction.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attractions"] });
    },
  });

  const handleEdit = (attraction) => {
    setEditingId(attraction.id);
    setFormData({
      name: attraction.name || "",
      description: attraction.description || "",
      location: attraction.location || "",
      adult_price: attraction.adult_price?.toString() || "",
      child_price: attraction.child_price?.toString() || "",
      duration: attraction.duration || "",
      image_url: attraction.image_url || "",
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
      name: "",
      description: "",
      location: "",
      adult_price: "",
      child_price: "",
      duration: "",
      image_url: "",
    });
  };

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
              Attractions
            </h1>
            <p className="text-gray-600 mt-2">
              Manage your tourist attractions
            </p>
          </div>
          {userRole === "admin" && (
            <Button
              onClick={() => setShowForm(true)}
              className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 shadow-lg"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add Attraction
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-gray-500">
            Loading attractions...
          </div>
        ) : attractions.length === 0 ? (
          <Card className="bg-white/80 backdrop-blur-sm border-blue-100">
            <CardContent className="py-16 text-center">
              <MapPin className="w-20 h-20 mx-auto text-gray-300 mb-4" />
              <h3 className="text-xl font-semibold text-gray-700 mb-2">
                No Attractions Yet
              </h3>
              <p className="text-gray-500 mb-6">
                Start by adding your first tourist attraction
              </p>
              {userRole === "admin" && (
                <Button
                  onClick={() => setShowForm(true)}
                  className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Add First Attraction
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {attractions.map((attraction) => (
              <Card
                key={attraction.id}
                className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden group"
              >
                {attraction.image_url && (
                  <div className="h-48 overflow-hidden">
                    <img
                      src={attraction.image_url}
                      alt={attraction.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                  </div>
                )}
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-xl">{attraction.name}</CardTitle>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(attraction)}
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
                          onClick={() => deleteMutation.mutate(attraction.id)}
                          className="hover:bg-red-50 hover:text-red-600"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 text-sm mb-4">
                    {attraction.description}
                  </p>
                  <div className="space-y-2">
                    {attraction.location && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <MapPin className="w-4 h-4 text-blue-500" />
                        {attraction.location}
                      </div>
                    )}
                    {attraction.duration && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Clock className="w-4 h-4 text-blue-500" />
                        {attraction.duration}
                      </div>
                    )}
                    <div className="pt-2 space-y-1">
                      <div className="flex items-center gap-2 text-base font-bold text-blue-600">
                        <Users className="w-4 h-4" />
                        Adult: AED{" "}
                        {(parseFloat(attraction.adult_price) || 0).toFixed(2)}
                      </div>
                      <div className="flex items-center gap-2 text-base font-bold text-green-600">
                        <Baby className="w-4 h-4" />
                        Child: AED{" "}
                        {(parseFloat(attraction.child_price) || 0).toFixed(2)}
                      </div>
                    </div>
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
                    ? "Edit Attraction"
                    : "Add New Attraction"
                  : "View Attraction Details"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Attraction Name *</Label>
                <Input
                  id="name"
                  disabled={userRole !== "admin"}
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="e.g., Burj Khalifa"
                  required
                />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  disabled={userRole !== "admin"}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Describe the attraction..."
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    disabled={userRole !== "admin"}
                    value={formData.location}
                    onChange={(e) =>
                      setFormData({ ...formData, location: e.target.value })
                    }
                    placeholder="e.g., Dubai, UAE"
                  />
                </div>
                <div>
                  <Label htmlFor="duration">Duration</Label>
                  <Input
                    id="duration"
                    disabled={userRole !== "admin"}
                    value={formData.duration}
                    onChange={(e) =>
                      setFormData({ ...formData, duration: e.target.value })
                    }
                    placeholder="e.g., 2-3 hours"
                  />
                </div>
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
              <div>
                <Label htmlFor="image_url">Image URL</Label>
                <Input
                  id="image_url"
                  disabled={userRole !== "admin"}
                  value={formData.image_url}
                  onChange={(e) =>
                    setFormData({ ...formData, image_url: e.target.value })
                  }
                  placeholder="https://..."
                />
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
                        ? "Update Attraction"
                        : "Add Attraction"}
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
