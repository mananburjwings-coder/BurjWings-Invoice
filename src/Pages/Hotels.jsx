import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Plus, Hotel, MapPin, Star, X, Pencil, Eye } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function Hotels() {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    location: "",
    price_per_night: "",
    extra_bed_charge: "",
    star_rating: "",
    amenities: "",
    image_url: "",
  });

  const queryClient = useQueryClient();
  const userRole = localStorage.getItem("burjInvoice_role") || "viewer";

  const { data: hotels = [], isLoading } = useQuery({
    queryKey: ["hotels"],
    queryFn: async () => {
      const data = await base44.entities.Hotel.list();
      return data.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    },
  });

  const createMutation = useMutation({
    mutationFn: (data) => {
      if (userRole !== "admin") throw new Error("Unauthorized");
      return base44.entities.Hotel.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hotels"] });
      setShowForm(false);
      setEditingId(null);
      setFormData({
        name: "",
        description: "",
        location: "",
        price_per_night: "",
        extra_bed_charge: "",
        star_rating: "",
        amenities: "",
        image_url: "",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => {
      if (userRole !== "admin") throw new Error("Unauthorized");
      return base44.entities.Hotel.update(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hotels"] });
      setShowForm(false);
      setEditingId(null);
      setFormData({
        name: "",
        description: "",
        location: "",
        price_per_night: "",
        extra_bed_charge: "",
        star_rating: "",
        amenities: "",
        image_url: "",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => {
      if (userRole !== "admin") throw new Error("Unauthorized");
      return base44.entities.Hotel.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hotels"] });
    },
  });

  const handleEdit = (hotel) => {
    setEditingId(hotel.id);
    setFormData({
      name: hotel.name || "",
      description: hotel.description || "",
      location: hotel.location || "",
      price_per_night: hotel.price_per_night?.toString() || "",
      extra_bed_charge: hotel.extra_bed_charge?.toString() || "",
      star_rating: hotel.star_rating?.toString() || "",
      amenities: hotel.amenities || "",
      image_url: hotel.image_url || "",
    });
    setShowForm(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (userRole !== "admin") return;

    const data = {
      ...formData,
      price_per_night: parseFloat(formData.price_per_night),
      extra_bed_charge: formData.extra_bed_charge
        ? parseFloat(formData.extra_bed_charge)
        : 0,
      star_rating: formData.star_rating
        ? parseInt(formData.star_rating)
        : undefined,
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
      price_per_night: "",
      extra_bed_charge: "",
      star_rating: "",
      amenities: "",
      image_url: "",
    });
  };

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
              Hotels
            </h1>
            <p className="text-gray-600 mt-2">
              Manage your hotel accommodations
            </p>
          </div>
          {userRole === "admin" && (
            <Button
              onClick={() => setShowForm(true)}
              className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 shadow-lg"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add Hotel
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-gray-500">
            Loading hotels...
          </div>
        ) : hotels.length === 0 ? (
          <Card className="bg-white/80 backdrop-blur-sm border-blue-100">
            <CardContent className="py-16 text-center">
              <Hotel className="w-20 h-20 mx-auto text-gray-300 mb-4" />
              <h3 className="text-xl font-semibold text-gray-700 mb-2">
                No Hotels Yet
              </h3>
              <p className="text-gray-500 mb-6">
                Start by adding your first hotel
              </p>
              {userRole === "admin" && (
                <Button
                  onClick={() => setShowForm(true)}
                  className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Add First Hotel
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {hotels.map((hotel) => (
              <Card
                key={hotel.id}
                className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden group"
              >
                {hotel.image_url && (
                  <div className="h-48 overflow-hidden">
                    <img
                      src={hotel.image_url}
                      alt={hotel.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                  </div>
                )}
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="text-xl">{hotel.name}</CardTitle>
                      {hotel.star_rating && (
                        <div className="flex gap-1 mt-2">
                          {[...Array(hotel.star_rating)].map((_, i) => (
                            <Star
                              key={i}
                              className="w-4 h-4 fill-yellow-400 text-yellow-400"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(hotel)}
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
                          onClick={() => deleteMutation.mutate(hotel.id)}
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
                    {hotel.description}
                  </p>
                  <div className="space-y-2">
                    {hotel.location && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <MapPin className="w-4 h-4 text-blue-500" />
                        {hotel.location}
                      </div>
                    )}
                    {hotel.amenities && (
                      <div className="text-sm text-gray-600">
                        <span className="font-medium">Amenities:</span>{" "}
                        {hotel.amenities}
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-lg font-bold text-blue-600 pt-2">
                      AED {(parseFloat(hotel.price_per_night) || 0).toFixed(2)}{" "}
                      per night
                    </div>
                    {hotel.extra_bed_charge && hotel.extra_bed_charge > 0 && (
                      <div className="text-sm text-gray-600">
                        Extra bed: AED{" "}
                        {(parseFloat(hotel.extra_bed_charge) || 0).toFixed(2)}
                        /night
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
                    ? "Edit Hotel"
                    : "Add New Hotel"
                  : "View Hotel Details"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Hotel Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  disabled={userRole !== "admin"}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="e.g., Grand Plaza Hotel"
                  required
                />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  disabled={userRole !== "admin"}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Describe the hotel..."
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    value={formData.location}
                    disabled={userRole !== "admin"}
                    onChange={(e) =>
                      setFormData({ ...formData, location: e.target.value })
                    }
                    placeholder="e.g., Dubai, UAE"
                  />
                </div>
                <div>
                  <Label htmlFor="star_rating">Star Rating</Label>
                  <Input
                    id="star_rating"
                    type="number"
                    min="1"
                    max="5"
                    disabled={userRole !== "admin"}
                    value={formData.star_rating}
                    onChange={(e) =>
                      setFormData({ ...formData, star_rating: e.target.value })
                    }
                    placeholder="1-5"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="amenities">Amenities</Label>
                <Input
                  id="amenities"
                  value={formData.amenities}
                  disabled={userRole !== "admin"}
                  onChange={(e) =>
                    setFormData({ ...formData, amenities: e.target.value })
                  }
                  placeholder="e.g., WiFi, Pool, Gym, Spa"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="price_per_night">
                    Price per Night (AED) *
                  </Label>
                  <Input
                    id="price_per_night"
                    type="number"
                    step="0.01"
                    disabled={userRole !== "admin"}
                    value={formData.price_per_night}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        price_per_night: e.target.value,
                      })
                    }
                    placeholder="0.00"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="extra_bed_charge">
                    Extra Bed Charge (AED)
                  </Label>
                  <Input
                    id="extra_bed_charge"
                    type="number"
                    step="0.01"
                    disabled={userRole !== "admin"}
                    value={formData.extra_bed_charge}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        extra_bed_charge: e.target.value,
                      })
                    }
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="image_url">Image URL</Label>
                <Input
                  id="image_url"
                  value={formData.image_url}
                  disabled={userRole !== "admin"}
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
                        ? "Update Hotel"
                        : "Add Hotel"}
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
