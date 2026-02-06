import React, { useState, useEffect } from "react";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  Plus,
  X,
  Globe,
  Navigation,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

const PaginationControls = ({ currentPage, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2 mt-4 pt-4 border-t">
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
      >
        <ChevronLeft className="w-4 h-4" />
      </Button>
      <span className="text-sm text-gray-600">
        Page {currentPage} of {totalPages}
      </span>
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
      >
        <ChevronRight className="w-4 h-4" />
      </Button>
    </div>
  );
};

export default function EditInvoice() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const invoiceId = urlParams.get("id");
  const userRole = localStorage.getItem("burjInvoice_role") || "viewer";
  const isAdmin = userRole === "admin";

  // States
  const [customerInfo, setCustomerInfo] = useState({
    customer_name: "",
    customer_phone: "",
    country_code: "+971",
    start_tour_date: "",
    end_tour_date: "",
    number_of_adults: 1,
    number_of_children: 0,
    notes: "",
  });

  const [sellingPrice, setSellingPrice] = useState("");
  const [selectedVisa, setSelectedVisa] = useState(null);
  const [visaQuantities, setVisaQuantities] = useState({
    adults: 0,
    children: 0,
  });
  const [selectedAttractions, setSelectedAttractions] = useState({});
  const [attractionDates, setAttractionDates] = useState({});
  const [attractionTimes, setAttractionTimes] = useState({});
  const [attractionQuantities, setAttractionQuantities] = useState({});
  const [selectedSicTransports, setSelectedSicTransports] = useState({});
  const [sicTransportQuantities, setSicTransportQuantities] = useState({});
  const [selectedTransportation, setSelectedTransportation] = useState({});
  const [transportDates, setTransportDates] = useState({});
  const [transportSeaters, setTransportSeaters] = useState({});
  const [selectedHotels, setSelectedHotels] = useState({});
  const [hotelDates, setHotelDates] = useState({});
  const [hotelRooms, setHotelRooms] = useState({});
  const [hotelExtraBeds, setHotelExtraBeds] = useState({});

  const [success, setSuccess] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [sicSearchTerm, setSicSearchTerm] = useState("");
  const [transportSearchTerm, setTransportSearchTerm] = useState("");

  // Pagination states
  const [attractionPage, setAttractionPage] = useState(1);
  const [hotelPage, setHotelPage] = useState(1);
  const [transportPage, setTransportPage] = useState(1);
  const [sicPage, setSicPage] = useState(1);
  const itemsPerPage = 10;

  // Fetch Master Data
  const { data: masterAttractions = [] } = useQuery({
    queryKey: ["attractions"],
    queryFn: () => base44.entities.Attraction.list(),
  });
  const { data: masterTransportation = [] } = useQuery({
    queryKey: ["transportation"],
    queryFn: () => base44.entities.Transportation.list(),
  });
  const { data: masterSicTransports = [] } = useQuery({
    queryKey: ["sic-transports"],
    queryFn: () => base44.entities.SicTransport.list(),
  });
  const { data: masterHotels = [] } = useQuery({
    queryKey: ["hotels"],
    queryFn: () => base44.entities.Hotel.list(),
  });
  const { data: visas = [] } = useQuery({
    queryKey: ["visas"],
    queryFn: () => base44.entities.Visa.list(),
  });

  // Fetch Invoice
  const { data: invoice, isLoading: loadingInvoice } = useQuery({
    queryKey: ["invoice", invoiceId],
    queryFn: async () => {
      const invoices = await base44.entities.Invoice.list();
      return invoices.find((inv) => inv.id === invoiceId);
    },
    enabled: !!invoiceId,
  });

  // Effect to map Invoice Data to local states once master data is ready
  useEffect(() => {
    if (invoice && !loaded && masterAttractions.length > 0) {
      setCustomerInfo({
        customer_name: invoice.customer_name || "",
        customer_phone: invoice.customer_phone || "",
        country_code: invoice.country_code || "+971",
        start_tour_date: invoice.start_tour_date || "",
        end_tour_date: invoice.end_tour_date || "",
        number_of_adults: invoice.number_of_adults || 1,
        number_of_children: invoice.number_of_children || 0,
        notes: invoice.notes || "",
      });
      setSellingPrice(invoice.selling_price?.toString() || "");

      if (invoice.visa_required) {
        setSelectedVisa({
          id: invoice.visa_id,
          country: invoice.visa_country,
          duration: invoice.visa_duration,
          adult_price: invoice.visa_adult_price,
          child_price: invoice.visa_child_price,
        });
        setVisaQuantities({
          adults: invoice.visa_adult_count,
          children: invoice.visa_child_count,
        });
      }

      // Map Attractions - Matching by name to find master record
      const attrs = {};
      const attrD = {};
      const attrT = {};
      const attrQ = {};
      (invoice.selected_attractions || []).forEach((a) => {
        const master = masterAttractions.find((ma) => ma.name === a.name);
        const id = master ? master.id : a.id || a.name;
        attrs[id] = master || a;
        attrD[id] = a.booking_date || "";
        attrT[id] = a.booking_time || "";
        attrQ[id] = { adults: a.adult_quantity, children: a.child_quantity };
      });
      setSelectedAttractions(attrs);
      setAttractionDates(attrD);
      setAttractionTimes(attrT);
      setAttractionQuantities(attrQ);

      // Map SIC
      const sics = {};
      const sicQ = {};
      (invoice.selected_sic_transports || []).forEach((s) => {
        const master = masterSicTransports.find(
          (ms) => ms.place_name === s.place_name,
        );
        const id = master ? master.id : s.id || s.place_name;
        sics[id] = master || s;
        sicQ[id] = { adults: s.adult_quantity, children: s.child_quantity };
      });
      setSelectedSicTransports(sics);
      setSicTransportQuantities(sicQ);

      // Map Transportation
      const trans = {};
      const transD = {};
      const transS = {};
      (invoice.selected_transportation || []).forEach((t) => {
        const master = masterTransportation.find((mt) => mt.name === t.name);
        const id = master ? master.id : t.id || t.name;
        trans[id] = master || t;
        transD[id] = t.transport_dates || [""];
        transS[id] = t.seater;
      });
      setSelectedTransportation(trans);
      setTransportDates(transD);
      setTransportSeaters(transS);

      // Map Hotels
      const htls = {};
      const htlD = {};
      const htlR = {};
      const htlE = {};
      (invoice.selected_hotels || []).forEach((h) => {
        const master = masterHotels.find((mh) => mh.name === h.name);
        const id = master ? master.id : h.id || h.name;
        htls[id] = master || h;
        htlD[id] = { check_in: h.check_in_date, check_out: h.check_out_date };
        htlR[id] = h.number_of_rooms;
        htlE[id] = h.number_of_extra_beds;
      });
      setSelectedHotels(htls);
      setHotelDates(htlD);
      setHotelRooms(htlR);
      setHotelExtraBeds(htlE);

      setLoaded(true);
    }
  }, [
    invoice,
    loaded,
    masterAttractions,
    masterHotels,
    masterSicTransports,
    masterTransportation,
  ]);

  const updateInvoiceMutation = useMutation({
    mutationFn: (data) => base44.entities.Invoice.update(invoiceId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["invoice", invoiceId] });
      setSuccess("Invoice updated successfully!");
      setTimeout(() => navigate(createPageUrl("Dashboard")), 2000);
    },
    onError: (error) => {
      console.error("Update error detail:", error);
      setSuccess(`Error: ${error?.message || "Failed to update."}`);
    },
  });

  const toggleAttraction = (attraction) => {
    if (!isAdmin) return;
    const id = attraction.id;
    setSelectedAttractions((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else {
        next[id] = attraction;
        setAttractionQuantities((q) => ({
          ...q,
          [id]: {
            adults: customerInfo.number_of_adults,
            children: customerInfo.number_of_children,
          },
        }));
      }
      return next;
    });
  };

  const toggleHotel = (hotel) => {
    if (!isAdmin) return;
    const id = hotel.id;
    setSelectedHotels((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else {
        next[id] = hotel;
        setHotelRooms((p) => ({ ...p, [id]: 1 }));
      }
      return next;
    });
  };

  const toggleTransport = (transport) => {
    if (!isAdmin) return;
    const id = transport.id;
    setSelectedTransportation((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else {
        next[id] = transport;
        setTransportDates((p) => ({ ...p, [id]: [""] }));
        if (transport.seater_options?.length > 0)
          setTransportSeaters((p) => ({
            ...p,
            [id]: transport.seater_options[0].seater,
          }));
      }
      return next;
    });
  };

  const toggleSicTransport = (sic) => {
    if (!isAdmin) return;
    const id = sic.id;
    setSelectedSicTransports((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else {
        next[id] = sic;
        setSicTransportQuantities((p) => ({
          ...p,
          [id]: {
            adults: customerInfo.number_of_adults,
            children: customerInfo.number_of_children,
          },
        }));
      }
      return next;
    });
  };

  const calculateTotal = () => {
    let aT = Object.entries(selectedAttractions).reduce((sum, [id, item]) => {
      const q = attractionQuantities[id] || { adults: 0, children: 0 };
      return (
        sum + (item.adult_price * q.adults + item.child_price * q.children)
      );
    }, 0);
    let sT = Object.entries(selectedSicTransports).reduce((sum, [id, item]) => {
      const q = sicTransportQuantities[id] || { adults: 0, children: 0 };
      return (
        sum + (item.adult_price * q.adults + item.child_price * q.children)
      );
    }, 0);
    let tT = Object.entries(selectedTransportation).reduce(
      (sum, [id, item]) => {
        const days = (transportDates[id] || []).filter((d) => d !== "").length;
        const seater = transportSeaters[id];
        const price =
          item.seater_options?.find((o) => o.seater === seater)?.price ||
          item.price ||
          0;
        return sum + price * days;
      },
      0,
    );
    let hT = Object.entries(selectedHotels).reduce((sum, [id, item]) => {
      const d = hotelDates[id];
      const nights =
        d?.check_in && d?.check_out
          ? Math.max(
              0,
              differenceInDays(new Date(d.check_out), new Date(d.check_in)),
            )
          : 0;
      return (
        sum +
        (nights > 0
          ? (item.price_per_night * (hotelRooms[id] || 1) +
              (item.extra_bed_charge || 0) * (hotelExtraBeds[id] || 0)) *
            nights
          : 0)
      );
    }, 0);
    let vT = selectedVisa
      ? visaQuantities.adults * selectedVisa.adult_price +
        visaQuantities.children * selectedVisa.child_price
      : 0;
    return aT + sT + tT + hT + vT;
  };

  const handleSave = async () => {
    if (!isAdmin) return;
    setSaving(true);
    const total = calculateTotal();
    const selling = parseFloat(sellingPrice) || 0;

    try {
      const invoiceData = {
        customer_name: customerInfo.customer_name,
        customer_phone: customerInfo.customer_phone,
        country_code: customerInfo.country_code,
        start_tour_date: customerInfo.start_tour_date || null,
        end_tour_date: customerInfo.end_tour_date || null,
        number_of_adults: parseInt(customerInfo.number_of_adults) || 1,
        number_of_children: parseInt(customerInfo.number_of_children) || 0,
        notes: customerInfo.notes || "",
        selling_price: selling,
        total_amount: total,
        profit_amount: selling - total,
        selected_attractions: Object.entries(selectedAttractions).map(
          ([id, a]) => ({
            name: a.name,
            adult_price: parseFloat(a.adult_price) || 0,
            child_price: parseFloat(a.child_price) || 0,
            adult_quantity: parseInt(attractionQuantities[id]?.adults) || 0,
            child_quantity: parseInt(attractionQuantities[id]?.children) || 0,
            booking_date: attractionDates[id] || null,
            booking_time: attractionTimes[id] || null,
          }),
        ),
        selected_sic_transports: Object.entries(selectedSicTransports).map(
          ([id, s]) => ({
            place_name: s.place_name,
            adult_price: parseFloat(s.adult_price) || 0,
            child_price: parseFloat(s.child_price) || 0,
            adult_quantity: parseInt(sicTransportQuantities[id]?.adults) || 0,
            child_quantity: parseInt(sicTransportQuantities[id]?.children) || 0,
          }),
        ),
        selected_hotels: Object.entries(selectedHotels).map(([id, h]) => ({
          name: h.name,
          price_per_night: parseFloat(h.price_per_night) || 0,
          check_in_date: hotelDates[id]?.check_in || null,
          check_out_date: hotelDates[id]?.check_out || null,
          number_of_rooms: parseInt(hotelRooms[id]) || 1,
          number_of_extra_beds: parseInt(hotelExtraBeds[id]) || 0,
        })),
        selected_transportation: Object.entries(selectedTransportation).map(
          ([id, t]) => ({
            name: t.name,
            seater: transportSeaters[id]?.toString() || "",
            transport_dates: Array.isArray(transportDates[id])
              ? transportDates[id].filter((d) => d && d !== "")
              : [],
          }),
        ),
        visa_required: !!selectedVisa,
        visa_country: selectedVisa?.country || null,
        visa_duration: selectedVisa?.duration || null,
        visa_adult_count: parseInt(visaQuantities.adults) || 0,
        visa_child_count: parseInt(visaQuantities.children) || 0,
        visa_adult_price: parseFloat(selectedVisa?.adult_price) || 0,
        visa_child_price: parseFloat(selectedVisa?.child_price) || 0,
      };

      if (selectedVisa?.id) invoiceData.visa_id = selectedVisa.id;
      await updateInvoiceMutation.mutateAsync(invoiceData);
    } catch (e) {
      setSuccess("Error: Something went wrong during save.");
    } finally {
      setSaving(false);
    }
  };

  if (loadingInvoice || !loaded)
    return (
      <div className="p-12 text-center">
        <Loader2 className="animate-spin mx-auto" /> Loading Invoice Data...
      </div>
    );

  return (
    <div className="p-6 md:p-8 !pb-32">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Button variant="outline" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
          <h1 className="text-3xl font-bold">
            Edit Invoice #{invoice?.invoice_number}
          </h1>
        </div>

        {success && (
          <Alert
            className={`mb-6 ${success.includes("Error") ? "bg-red-50 border-red-200" : "bg-green-50"}`}
          >
            <CheckCircle
              className={`w-4 h-4 ${success.includes("Error") ? "text-red-600" : "text-green-600"}`}
            />
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card id="customer-section">
              <CardHeader>
                <CardTitle>Customer Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Name</Label>
                    <Input
                      disabled={!isAdmin}
                      value={customerInfo.customer_name}
                      onChange={(e) =>
                        setCustomerInfo({
                          ...customerInfo,
                          customer_name: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <Label>Phone</Label>
                    <Input
                      disabled={!isAdmin}
                      value={customerInfo.customer_phone}
                      onChange={(e) =>
                        setCustomerInfo({
                          ...customerInfo,
                          customer_phone: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Start Date</Label>
                    <Input
                      disabled={!isAdmin}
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
                    <Label>End Date</Label>
                    <Input
                      disabled={!isAdmin}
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
              </CardContent>
            </Card>

            <Card id="visa-section">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-blue-500" /> Visa Services
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {visas.map((v) => (
                  <div
                    key={v.id}
                    onClick={() =>
                      isAdmin &&
                      setSelectedVisa(selectedVisa?.id === v.id ? null : v)
                    }
                    className={`p-4 border-2 rounded-xl cursor-pointer ${selectedVisa?.id === v.id ? "border-blue-500 bg-blue-50" : "border-gray-100"}`}
                  >
                    <div className="flex justify-between font-semibold">
                      <span>
                        {v.country} - {v.duration}
                      </span>
                      <span>AED {v.adult_price}</span>
                    </div>
                    {selectedVisa?.id === v.id && (
                      <div
                        className="mt-4 grid grid-cols-2 gap-4"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div>
                          <Label>Adults</Label>
                          <Input
                            disabled={!isAdmin}
                            type="number"
                            value={visaQuantities.adults}
                            onChange={(e) =>
                              setVisaQuantities({
                                ...visaQuantities,
                                adults: parseInt(e.target.value) || 0,
                              })
                            }
                          />
                        </div>
                        <div>
                          <Label>Children</Label>
                          <Input
                            disabled={!isAdmin}
                            type="number"
                            value={visaQuantities.children}
                            onChange={(e) =>
                              setVisaQuantities({
                                ...visaQuantities,
                                children: parseInt(e.target.value) || 0,
                              })
                            }
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card id="attraction-section">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-blue-500" /> Attractions
                </CardTitle>
                <Input
                  placeholder="Search attractions..."
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="mt-2"
                />
              </CardHeader>
              <CardContent className="space-y-3">
                {masterAttractions
                  .filter((a) =>
                    a.name.toLowerCase().includes(searchTerm.toLowerCase()),
                  )
                  .slice((attractionPage - 1) * 5, attractionPage * 5)
                  .map((attr) => (
                    <div
                      key={attr.id}
                      className={`p-4 border-2 rounded-xl ${selectedAttractions[attr.id] ? "border-blue-500 bg-blue-50" : "border-gray-100"}`}
                    >
                      <div
                        className="flex items-center gap-3 cursor-pointer"
                        onClick={() => toggleAttraction(attr)}
                      >
                        <Checkbox
                          disabled={!isAdmin}
                          checked={!!selectedAttractions[attr.id]}
                          onCheckedChange={() => toggleAttraction(attr)}
                        />
                        <div className="flex-1 font-semibold">
                          {attr.name}{" "}
                          <span className="text-xs text-blue-600 ml-2">
                            AED {attr.adult_price}
                          </span>
                        </div>
                      </div>
                      {selectedAttractions[attr.id] && (
                        <div
                          className="mt-4 grid md:grid-cols-2 gap-4 ml-7"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div>
                            <Label>Date</Label>
                            <Input
                              disabled={!isAdmin}
                              type="date"
                              value={attractionDates[attr.id] || ""}
                              onChange={(e) =>
                                setAttractionDates({
                                  ...attractionDates,
                                  [attr.id]: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <Label>Ad</Label>
                              <Input
                                disabled={!isAdmin}
                                type="number"
                                value={
                                  attractionQuantities[attr.id]?.adults || 0
                                }
                                onChange={(e) =>
                                  setAttractionQuantities({
                                    ...attractionQuantities,
                                    [attr.id]: {
                                      ...attractionQuantities[attr.id],
                                      adults: e.target.value,
                                    },
                                  })
                                }
                              />
                            </div>
                            <div>
                              <Label>Ch</Label>
                              <Input
                                disabled={!isAdmin}
                                type="number"
                                value={
                                  attractionQuantities[attr.id]?.children || 0
                                }
                                onChange={(e) =>
                                  setAttractionQuantities({
                                    ...attractionQuantities,
                                    [attr.id]: {
                                      ...attractionQuantities[attr.id],
                                      children: e.target.value,
                                    },
                                  })
                                }
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                <PaginationControls
                  currentPage={attractionPage}
                  totalPages={Math.ceil(masterAttractions.length / 5)}
                  onPageChange={setAttractionPage}
                />
              </CardContent>
            </Card>

            <Card id="transport-section">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bus className="w-5 h-5 text-blue-500" /> Transportation
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {masterTransportation.map((t) => (
                    <Button
                      key={t.id}
                      variant={
                        selectedTransportation[t.id] ? "default" : "outline"
                      }
                      size="sm"
                      onClick={() => toggleTransport(t)}
                    >
                      {t.name}
                    </Button>
                  ))}
                </div>
                {Object.entries(selectedTransportation).map(([id, t]) => (
                  <div
                    key={id}
                    className="p-4 border rounded-lg bg-slate-50 border-l-4 border-blue-600 space-y-4"
                  >
                    <div className="flex justify-between items-center">
                      <p className="font-bold text-blue-800">{t.name}</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-blue-600"
                        onClick={() =>
                          setTransportDates({
                            ...transportDates,
                            [id]: [...(transportDates[id] || []), ""],
                          })
                        }
                      >
                        <Plus className="w-4 h-4 mr-1" /> Add Date
                      </Button>
                    </div>
                    <div className="grid md:grid-cols-2 gap-3">
                      {(transportDates[id] || [""]).map((date, idx) => (
                        <div key={idx} className="flex gap-2">
                          <Input
                            type="date"
                            value={date}
                            onChange={(e) => {
                              const newD = [...transportDates[id]];
                              newD[idx] = e.target.value;
                              setTransportDates({
                                ...transportDates,
                                [id]: newD,
                              });
                            }}
                          />
                          {transportDates[id]?.length > 1 && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-red-500"
                              onClick={() =>
                                setTransportDates({
                                  ...transportDates,
                                  [id]: transportDates[id].filter(
                                    (_, i) => i !== idx,
                                  ),
                                })
                              }
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                    <div>
                      <Label>Seater</Label>
                      <Select
                        disabled={!isAdmin}
                        value={transportSeaters[id]?.toString()}
                        onValueChange={(val) =>
                          setTransportSeaters({
                            ...transportSeaters,
                            [id]: parseInt(val),
                          })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {t.seater_options?.map((opt) => (
                            <SelectItem
                              key={opt.seater}
                              value={opt.seater.toString()}
                            >
                              {opt.seater} Seater
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card id="sic-section">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Navigation className="w-5 h-5 text-blue-500" /> SIC Transport
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {masterSicTransports.map((s) => (
                  <div
                    key={s.id}
                    className={`p-4 border-2 rounded-xl ${selectedSicTransports[s.id] ? "border-blue-500 bg-blue-50" : "border-gray-100"}`}
                  >
                    <div
                      className="flex items-center gap-3 cursor-pointer"
                      onClick={() => toggleSicTransport(s)}
                    >
                      <Checkbox
                        disabled={!isAdmin}
                        checked={!!selectedSicTransports[s.id]}
                        onCheckedChange={() => toggleSicTransport(s)}
                      />
                      <div className="flex-1 font-semibold">{s.place_name}</div>
                    </div>
                    {selectedSicTransports[s.id] && (
                      <div
                        className="mt-4 grid grid-cols-2 gap-4 ml-7"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div>
                          <Label>Adults</Label>
                          <Input
                            disabled={!isAdmin}
                            type="number"
                            value={sicTransportQuantities[s.id]?.adults || 0}
                            onChange={(e) =>
                              setSicTransportQuantities({
                                ...sicTransportQuantities,
                                [s.id]: {
                                  ...sicTransportQuantities[s.id],
                                  adults: e.target.value,
                                },
                              })
                            }
                          />
                        </div>
                        <div>
                          <Label>Children</Label>
                          <Input
                            disabled={!isAdmin}
                            type="number"
                            value={sicTransportQuantities[s.id]?.children || 0}
                            onChange={(e) =>
                              setSicTransportQuantities({
                                ...sicTransportQuantities,
                                [s.id]: {
                                  ...sicTransportQuantities[s.id],
                                  children: e.target.value,
                                },
                              })
                            }
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card id="hotel-section">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Hotel className="w-5 h-5 text-blue-500" /> Hotels
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {masterHotels.map((h) => (
                  <div
                    key={h.id}
                    className={`p-4 border-2 rounded-xl ${selectedHotels[h.id] ? "border-blue-500 bg-blue-50" : "border-gray-100"}`}
                  >
                    <div
                      className="flex items-center gap-3 cursor-pointer"
                      onClick={() => toggleHotel(h)}
                    >
                      <Checkbox
                        disabled={!isAdmin}
                        checked={!!selectedHotels[h.id]}
                        onCheckedChange={() => toggleHotel(h)}
                      />
                      <div className="flex-1 font-semibold">{h.name}</div>
                    </div>
                    {selectedHotels[h.id] && (
                      <div
                        className="mt-4 grid md:grid-cols-2 gap-4 ml-7"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div>
                          <Label>Check-in</Label>
                          <Input
                            disabled={!isAdmin}
                            type="date"
                            value={hotelDates[h.id]?.check_in || ""}
                            onChange={(e) =>
                              setHotelDates({
                                ...hotelDates,
                                [h.id]: {
                                  ...hotelDates[h.id],
                                  check_in: e.target.value,
                                },
                              })
                            }
                          />
                        </div>
                        <div>
                          <Label>Check-out</Label>
                          <Input
                            disabled={!isAdmin}
                            type="date"
                            value={hotelDates[h.id]?.check_out || ""}
                            onChange={(e) =>
                              setHotelDates({
                                ...hotelDates,
                                [h.id]: {
                                  ...hotelDates[h.id],
                                  check_out: e.target.value,
                                },
                              })
                            }
                          />
                        </div>
                        <div>
                          <Label>Rooms</Label>
                          <Input
                            disabled={!isAdmin}
                            type="number"
                            value={hotelRooms[h.id] || 1}
                            onChange={(e) =>
                              setHotelRooms({
                                ...hotelRooms,
                                [h.id]: e.target.value,
                              })
                            }
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-1">
            <Card className="sticky top-6 shadow-xl border-blue-200">
              <CardHeader>
                <CardTitle>Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="pt-4 border-t space-y-3">
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total Cost</span>
                    <span className="text-blue-600">
                      AED {calculateTotal().toFixed(2)}
                    </span>
                  </div>
                  <div>
                    <Label>Selling Price (AED)</Label>
                    <Input
                      disabled={!isAdmin}
                      type="number"
                      value={sellingPrice}
                      onChange={(e) => setSellingPrice(e.target.value)}
                    />
                  </div>
                  {isAdmin && (
                    <Button
                      onClick={handleSave}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                      disabled={saving}
                    >
                      {saving ? (
                        <Loader2 className="animate-spin mr-2" />
                      ) : (
                        <Save className="mr-2" />
                      )}{" "}
                      Save Changes
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 w-full max-w-fit">
        <div className="bg-white/90 backdrop-blur-md shadow-xl rounded-full px-6 py-3 border flex items-center gap-4 overflow-x-auto no-scrollbar">
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              document
                .getElementById("attraction-section")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            <MapPin className="w-4 h-4 mr-1 text-blue-500" /> Attr
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              document
                .getElementById("hotel-section")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            <Hotel className="w-4 h-4 mr-1 text-blue-500" /> Hotel
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              document
                .getElementById("transport-section")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            <Bus className="w-4 h-4 mr-1 text-blue-500" /> Transport
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              document
                .getElementById("sic-section")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            <Navigation className="w-4 h-4 mr-1 text-blue-500" /> SIC
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              document
                .getElementById("visa-section")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            <Globe className="w-4 h-4 mr-1 text-blue-500" /> Visa
          </Button>
        </div>
      </div>
    </div>
  );
}
