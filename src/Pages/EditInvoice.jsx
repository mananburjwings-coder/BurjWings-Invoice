import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Loader2,
  CheckCircle,
  MapPin,
  Bus,
  Hotel,
  Calendar,
  Clock,
  ArrowLeft,
  Save,
} from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function EditInvoice() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const invoiceId = urlParams.get("id");

  const [customerInfo, setCustomerInfo] = useState({
    customer_name: "",
    customer_phone: "",
    start_tour_date: "",
    end_tour_date: "",
    number_of_adults: 1,
    number_of_children: 0,
    notes: "",
  });

  const [selectedAttractions, setSelectedAttractions] = useState({});
  const [attractionDates, setAttractionDates] = useState({});
  const [attractionTimes, setAttractionTimes] = useState({});
  const [attractionQuantities, setAttractionQuantities] = useState({});
  const [selectedTransportation, setSelectedTransportation] = useState({});
  const [transportDates, setTransportDates] = useState({});
  const [selectedHotels, setSelectedHotels] = useState({});
  const [hotelDates, setHotelDates] = useState({});
  const [success, setSuccess] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const { data: invoice, isLoading: loadingInvoice } = useQuery({
    queryKey: ["invoice", invoiceId],
    queryFn: async () => {
      const invoices = await base44.entities.Invoice.list();
      const found = invoices.find((inv) => inv.id === invoiceId);
      if (found && !loaded) {
        setCustomerInfo({
          customer_name: found.customer_name || "",
          customer_phone: found.customer_phone || "",
          start_tour_date: found.start_tour_date || "",
          end_tour_date: found.end_tour_date || "",
          number_of_adults: found.number_of_adults || 1,
          number_of_children: found.number_of_children || 0,
          notes: found.notes || "",
        });

        const attrs = {};
        const attrDates = {};
        const attrTimes = {};
        const attrQtys = {};
        (found.selected_attractions || []).forEach((a) => {
          attrs[a.id] = {
            id: a.id,
            name: a.name,
            adult_price: a.adult_price,
            child_price: a.child_price,
          };
          attrDates[a.id] = a.booking_date || "";
          attrTimes[a.id] = a.booking_time || "";
          attrQtys[a.id] = {
            adults: a.adult_quantity || 0,
            children: a.child_quantity || 0,
          };
        });
        setSelectedAttractions(attrs);
        setAttractionDates(attrDates);
        setAttractionTimes(attrTimes);
        setAttractionQuantities(attrQtys);

        const trans = {};
        const transDates = {};
        (found.selected_transportation || []).forEach((t) => {
          trans[t.id] = {
            id: t.id,
            name: t.name,
            type: t.type,
            price: t.price,
          };
          transDates[t.id] = t.transport_date || "";
        });
        setSelectedTransportation(trans);
        setTransportDates(transDates);

        const htls = {};
        const htlDates = {};
        (found.selected_hotels || []).forEach((h) => {
          htls[h.id] = {
            id: h.id,
            name: h.name,
            price_per_night: h.price_per_night,
          };
          htlDates[h.id] = {
            check_in: h.check_in_date || "",
            check_out: h.check_out_date || "",
          };
        });
        setSelectedHotels(htls);
        setHotelDates(htlDates);

        setLoaded(true);
      }
      return found;
    },
    enabled: !!invoiceId,
  });

  const { data: attractions = [] } = useQuery({
    queryKey: ["attractions"],
    queryFn: () => base44.entities.Attraction.list(),
  });

  const { data: transportation = [] } = useQuery({
    queryKey: ["transportation"],
    queryFn: () => base44.entities.Transportation.list(),
  });

  const { data: hotels = [] } = useQuery({
    queryKey: ["hotels"],
    queryFn: () => base44.entities.Hotel.list(),
  });

  const updateInvoiceMutation = useMutation({
    mutationFn: (data) => base44.entities.Invoice.update(invoiceId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["invoice", invoiceId] });
      setSuccess("Invoice updated successfully!");
      setTimeout(() => {
        navigate(createPageUrl("Dashboard"));
      }, 2000);
    },
  });

  const toggleAttraction = (attraction) => {
    setSelectedAttractions((prev) => {
      const newSelection = { ...prev };
      if (newSelection[attraction.id]) {
        delete newSelection[attraction.id];
        const newDates = { ...attractionDates };
        delete newDates[attraction.id];
        setAttractionDates(newDates);
        const newTimes = { ...attractionTimes };
        delete newTimes[attraction.id];
        setAttractionTimes(newTimes);
        const newQtys = { ...attractionQuantities };
        delete newQtys[attraction.id];
        setAttractionQuantities(newQtys);
      } else {
        newSelection[attraction.id] = attraction;
        setAttractionQuantities((prev) => ({
          ...prev,
          [attraction.id]: {
            adults: customerInfo.number_of_adults || 1,
            children: customerInfo.number_of_children || 0,
          },
        }));
      }
      return newSelection;
    });
  };

  const toggleTransport = (transport) => {
    setSelectedTransportation((prev) => {
      const newSelection = { ...prev };
      if (newSelection[transport.id]) {
        delete newSelection[transport.id];
        const newDates = { ...transportDates };
        delete newDates[transport.id];
        setTransportDates(newDates);
      } else {
        newSelection[transport.id] = transport;
      }
      return newSelection;
    });
  };

  const toggleHotel = (hotel) => {
    setSelectedHotels((prev) => {
      const newSelection = { ...prev };
      if (newSelection[hotel.id]) {
        delete newSelection[hotel.id];
        const newDates = { ...hotelDates };
        delete newDates[hotel.id];
        setHotelDates(newDates);
      } else {
        newSelection[hotel.id] = hotel;
      }
      return newSelection;
    });
  };

  const calculateTotal = () => {
    const attractionsTotal = Object.entries(selectedAttractions).reduce(
      (sum, [id, attraction]) => {
        const qtys = attractionQuantities[id] || { adults: 0, children: 0 };
        return (
          sum +
          attraction.adult_price * qtys.adults +
          attraction.child_price * qtys.children
        );
      },
      0,
    );

    const transportTotal = Object.values(selectedTransportation).reduce(
      (sum, item) => sum + item.price,
      0,
    );

    const hotelsTotal = Object.entries(selectedHotels).reduce(
      (sum, [id, hotel]) => {
        const dates = hotelDates[id];
        if (dates?.check_in && dates?.check_out) {
          const nights = differenceInDays(
            new Date(dates.check_out),
            new Date(dates.check_in),
          );
          return sum + hotel.price_per_night * nights;
        }
        return sum;
      },
      0,
    );

    return attractionsTotal + transportTotal + hotelsTotal;
  };

  const handleSave = async () => {
    setSaving(true);

    try {
      const total = calculateTotal();

      const invoiceData = {
        ...customerInfo,
        number_of_adults: parseInt(customerInfo.number_of_adults),
        number_of_children: parseInt(customerInfo.number_of_children),
        selected_attractions: Object.entries(selectedAttractions).map(
          ([id, a]) => {
            const qtys = attractionQuantities[id] || { adults: 0, children: 0 };
            return {
              id: a.id,
              name: a.name,
              adult_price: a.adult_price,
              child_price: a.child_price,
              adult_quantity: qtys.adults,
              child_quantity: qtys.children,
              booking_date: attractionDates[id] || null,
              booking_time: attractionTimes[id] || null,
            };
          },
        ),
        selected_transportation: Object.entries(selectedTransportation).map(
          ([id, t]) => ({
            id: t.id,
            name: t.name,
            type: t.type,
            price: t.price,
            transport_date: transportDates[id] || null,
          }),
        ),
        selected_hotels: Object.entries(selectedHotels).map(([id, h]) => {
          const dates = hotelDates[id];
          const nights =
            dates?.check_in && dates?.check_out
              ? differenceInDays(
                  new Date(dates.check_out),
                  new Date(dates.check_in),
                )
              : 0;
          return {
            id: h.id,
            name: h.name,
            price_per_night: h.price_per_night,
            check_in_date: dates?.check_in || null,
            check_out_date: dates?.check_out || null,
            nights,
          };
        }),
        total_amount: total,
      };

      await updateInvoiceMutation.mutateAsync(invoiceData);
    } catch (error) {
      console.error("Error updating invoice:", error);
      setSuccess("Error updating invoice. Please try again.");
    }

    setSaving(false);
  };

  const total = calculateTotal();
  const hasSelections =
    Object.keys(selectedAttractions).length > 0 ||
    Object.keys(selectedTransportation).length > 0 ||
    Object.keys(selectedHotels).length > 0;
  const canSave = customerInfo.customer_name && hasSelections;

  if (loadingInvoice || !loaded) {
    return (
      <div className="p-6 md:p-8">
        <div className="text-center py-12 text-gray-500">
          Loading invoice...
        </div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="p-6 md:p-8">
        <div className="text-center py-12 text-gray-500">Invoice not found</div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Button
            variant="outline"
            onClick={() => navigate(createPageUrl("Dashboard"))}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
              Edit Invoice
            </h1>
            <p className="text-gray-600 mt-2">
              Invoice #{invoice.invoice_number}
            </p>
          </div>
        </div>

        {success && (
          <Alert
            className={`mb-6 ${success.includes("Error") ? "bg-red-50 border-red-200" : "bg-green-50 border-green-200"}`}
          >
            <CheckCircle
              className={`w-4 h-4 ${success.includes("Error") ? "text-red-600" : "text-green-600"}`}
            />
            <AlertDescription
              className={
                success.includes("Error") ? "text-red-800" : "text-green-800"
              }
            >
              {success}
            </AlertDescription>
          </Alert>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg">
              <CardHeader>
                <CardTitle>Customer Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="customer_name">Full Name *</Label>
                  <Input
                    id="customer_name"
                    value={customerInfo.customer_name}
                    onChange={(e) =>
                      setCustomerInfo({
                        ...customerInfo,
                        customer_name: e.target.value,
                      })
                    }
                    placeholder="John Doe"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="customer_phone">Phone</Label>
                  <Input
                    id="customer_phone"
                    value={customerInfo.customer_phone}
                    onChange={(e) =>
                      setCustomerInfo({
                        ...customerInfo,
                        customer_phone: e.target.value,
                      })
                    }
                    placeholder="+971 50 123 4567"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="number_of_adults">Adults</Label>
                    <Input
                      id="number_of_adults"
                      type="number"
                      min="0"
                      value={customerInfo.number_of_adults}
                      onChange={(e) =>
                        setCustomerInfo({
                          ...customerInfo,
                          number_of_adults: parseInt(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="number_of_children">Children</Label>
                    <Input
                      id="number_of_children"
                      type="number"
                      min="0"
                      value={customerInfo.number_of_children}
                      onChange={(e) =>
                        setCustomerInfo({
                          ...customerInfo,
                          number_of_children: parseInt(e.target.value),
                        })
                      }
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="start_tour_date">Start Tour Date</Label>
                    <Input
                      id="start_tour_date"
                      type="date"
                      value={customerInfo.start_tour_date}
                      onChange={(e) =>
                        setCustomerInfo({
                          ...customerInfo,
                          start_tour_date: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="end_tour_date">End Tour Date</Label>
                    <Input
                      id="end_tour_date"
                      type="date"
                      value={customerInfo.end_tour_date}
                      onChange={(e) =>
                        setCustomerInfo({
                          ...customerInfo,
                          end_tour_date: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="notes">Additional Notes</Label>
                  <Textarea
                    id="notes"
                    value={customerInfo.notes}
                    onChange={(e) =>
                      setCustomerInfo({
                        ...customerInfo,
                        notes: e.target.value,
                      })
                    }
                    placeholder="Any special requests or notes..."
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Attractions, Hotels, Transportation sections similar to CreateInvoice but with loaded data */}
          </div>

          <div className="lg:col-span-1">
            <Card className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg sticky top-6">
              <CardHeader>
                <CardTitle>Invoice Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {hasSelections && (
                  <>
                    <div className="border-t pt-4">
                      <div className="flex justify-between items-center">
                        <span className="text-lg font-bold">Total</span>
                        <span className="text-2xl font-bold text-blue-600">
                          AED {total.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <Button
                      onClick={handleSave}
                      className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 shadow-lg"
                      disabled={!canSave || saving}
                    >
                      {saving ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          Save Changes
                        </>
                      )}
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
