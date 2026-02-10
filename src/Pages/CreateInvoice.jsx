// --- src/Pages/CreateInvoice.jsx ---
import { base44 } from "../api/base44Client";
import React, { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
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
  Save,
  Eye,
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  Globe,
  Navigation,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { differenceInDays } from "date-fns";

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

export default function CreateInvoice() {
  const navigate = useNavigate();
  const userRole = localStorage.getItem("burjInvoice_role") || "viewer";

  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  };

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

  const [sicTransportDates, setSicTransportDates] = useState({});
  const [selectedAttractions, setSelectedAttractions] = useState({});
  const [attractionDates, setAttractionDates] = useState({});
  const [attractionTimes, setAttractionTimes] = useState({});
  const [attractionQuantities, setAttractionQuantities] = useState({});

  const [selectedSicTransports, setSelectedSicTransports] = useState({});
  const [sicTransportQuantities, setSicTransportQuantities] = useState({});
  const [sicSearchTerm, setSicSearchTerm] = useState("");

  const [selectedTransportation, setSelectedTransportation] = useState({});
  const [transportDates, setTransportDates] = useState({});
  const [transportSeaters, setTransportSeaters] = useState({});
  const [selectedHotels, setSelectedHotels] = useState({});
  const [hotelDates, setHotelDates] = useState({});
  const [hotelRooms, setHotelRooms] = useState({});
  const [hotelExtraBeds, setHotelExtraBeds] = useState({});
  const [success, setSuccess] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [transportSearchTerm, setTransportSearchTerm] = useState("");
  const [createdInvoiceId, setCreatedInvoiceId] = useState(null);

  const [attractionPage, setAttractionPage] = useState(1);
  const [hotelPage, setHotelPage] = useState(1);
  const [transportPage, setTransportPage] = useState(1);
  const [sicPage, setSicPage] = useState(1);
  const itemsPerPage = 10;

  useQuery({
    queryKey: ["currentUser"],
    queryFn: () => base44.auth.me(),
  });

  const { data: attractions = [] } = useQuery({
    queryKey: ["attractions"],
    queryFn: async () => {
      const data = await base44.entities.Attraction.list();
      return data.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    },
  });

  const { data: transportation = [] } = useQuery({
    queryKey: ["transportation"],
    queryFn: async () => {
      const data = await base44.entities.Transportation.list();
      return data.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    },
  });

  const { data: sicTransports = [] } = useQuery({
    queryKey: ["sic-transports"],
    queryFn: async () => {
      const data = await base44.entities.SicTransport.list();
      return data.sort((a, b) =>
        (a.place_name || "").localeCompare(b.place_name || ""),
      );
    },
  });

  const toggleSicTransport = (transport) => {
    setSelectedSicTransports((prev) => {
      const newSelection = { ...prev };
      if (newSelection[transport.id]) {
        delete newSelection[transport.id];
        // Clear the date when deselected
        setSicTransportDates((prevDates) => {
          const newDates = { ...prevDates };
          delete newDates[transport.id];
          return newDates;
        });
      } else {
        newSelection[transport.id] = transport;
        // Optionally initialize with start tour date
        setSicTransportDates((prevDates) => ({
          ...prevDates,
          [transport.id]: customerInfo.start_tour_date || "",
        }));
      }
      return newSelection;
    });
  };

  const { data: hotels = [] } = useQuery({
    queryKey: ["hotels"],
    queryFn: async () => {
      const data = await base44.entities.Hotel.list();
      return data.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    },
  });

  const { data: visas = [] } = useQuery({
    queryKey: ["visas"],
    queryFn: async () => {
      const data = await base44.entities.Visa.list();
      return data.sort((a, b) =>
        (a.country || "").localeCompare(b.country || ""),
      );
    },
  });

  const createInvoiceMutation = useMutation({
    mutationFn: (data) => base44.entities.Invoice.create(data),
  });

  const toggleAttraction = (attraction) => {
    setSelectedAttractions((prev) => {
      const newSelection = { ...prev };
      if (newSelection[attraction.id]) {
        delete newSelection[attraction.id];
        setAttractionDates((prevDates) => {
          const newDates = { ...prevDates };
          delete newDates[attraction.id];
          return newDates;
        });
        setAttractionTimes((prevTimes) => {
          const newTimes = { ...prevTimes };
          delete newTimes[attraction.id];
          return newTimes;
        });
        setAttractionQuantities((prevQtys) => {
          const newQtys = { ...prevQtys };
          delete newQtys[attraction.id];
          return newQtys;
        });
      } else {
        newSelection[attraction.id] = attraction;
        setAttractionQuantities((prevQtys) => ({
          ...prevQtys,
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
        setTransportDates((prevDates) => {
          const newDates = { ...prevDates };
          delete newDates[transport.id];
          return newDates;
        });
        setTransportSeaters((prevSeaters) => {
          const newSeaters = { ...prevSeaters };
          delete newSeaters[transport.id];
          return newSeaters;
        });
      } else {
        newSelection[transport.id] = transport;
        setTransportDates((prev) => ({
          ...prev,
          [transport.id]: [""],
        }));
        if (transport.seater_options && transport.seater_options.length > 0) {
          setTransportSeaters((prev) => ({
            ...prev,
            [transport.id]: transport.seater_options[0].seater,
          }));
        }
      }
      return newSelection;
    });
  };

  const addTransportDate = (transportId) => {
    setTransportDates((prev) => ({
      ...prev,
      [transportId]: [...(prev[transportId] || []), ""],
    }));
  };

  const removeTransportDate = (transportId, index) => {
    setTransportDates((prev) => {
      const dates = prev[transportId] || [];
      if (dates.length <= 1) return prev;
      return {
        ...prev,
        [transportId]: dates.filter((_, i) => i !== index),
      };
    });
  };

  const updateTransportDate = (transportId, index, value) => {
    setTransportDates((prev) => {
      const dates = [...(prev[transportId] || [])];
      dates[index] = value;
      return {
        ...prev,
        [transportId]: dates,
      };
    });
  };

  const toggleHotel = (hotel) => {
    setSelectedHotels((prev) => {
      const newSelection = { ...prev };
      if (newSelection[hotel.id]) {
        delete newSelection[hotel.id];
        setHotelDates((prevDates) => {
          const newDates = { ...prevDates };
          delete newDates[hotel.id];
          return newDates;
        });
        setHotelRooms((prevRooms) => {
          const newRooms = { ...prevRooms };
          delete newRooms[hotel.id];
          return newRooms;
        });
        setHotelExtraBeds((prevBeds) => {
          const newBeds = { ...prevBeds };
          delete newBeds[hotel.id];
          return newBeds;
        });
      } else {
        newSelection[hotel.id] = hotel;
        setHotelRooms((prev) => ({ ...prev, [hotel.id]: 1 }));
        setHotelExtraBeds((prev) => ({ ...prev, [hotel.id]: 0 }));
      }
      return newSelection;
    });
  };

  const calculateTotal = () => {
    let attractionsTotal = 0;
    if (selectedAttractions && typeof selectedAttractions === "object") {
      attractionsTotal = Object.entries(selectedAttractions).reduce(
        (sum, [id, attraction]) => {
          if (!attraction) return sum;
          const qtys =
            attractionQuantities && attractionQuantities[id]
              ? attractionQuantities[id]
              : { adults: 0, children: 0 };
          const adultPrice = parseFloat(attraction.adult_price) || 0;
          const childPrice = parseFloat(attraction.child_price) || 0;
          return (
            sum +
            adultPrice * (qtys.adults || 0) +
            childPrice * (qtys.children || 0)
          );
        },
        0,
      );
    }

    let sicTotal = 0;
    if (selectedSicTransports && typeof selectedSicTransports === "object") {
      sicTotal = Object.entries(selectedSicTransports).reduce(
        (sum, [id, transport]) => {
          if (!transport) return sum;
          const qtys = sicTransportQuantities[id] || { adults: 0, children: 0 };
          const adultPrice = parseFloat(transport.adult_price) || 0;
          const childPrice = parseFloat(transport.child_price) || 0;
          return (
            sum +
            adultPrice * (qtys.adults || 0) +
            childPrice * (qtys.children || 0)
          );
        },
        0,
      );
    }

    let transportTotal = 0;
    if (selectedTransportation && typeof selectedTransportation === "object") {
      transportTotal = Object.entries(selectedTransportation).reduce(
        (sum, [id, item]) => {
          if (!item) return sum;
          const dates =
            transportDates && transportDates[id]
              ? transportDates[id].filter((d) => d !== "")
              : [];
          const daysCount = dates.length || 0;

          let price = 0;
          if (item.seater_options && item.seater_options.length > 0) {
            const selectedSeater = transportSeaters[id];
            const seaterOption = item.seater_options.find(
              (opt) => opt.seater === selectedSeater,
            );
            price = seaterOption ? parseFloat(seaterOption.price) || 0 : 0;
          }

          return sum + price * daysCount;
        },
        0,
      );
    }

    let hotelsTotal = 0;
    if (
      selectedHotels &&
      typeof selectedHotels === "object" &&
      hotelDates &&
      typeof hotelDates === "object"
    ) {
      hotelsTotal = Object.entries(selectedHotels).reduce(
        (sum, [id, hotel]) => {
          if (!hotel) return sum;
          const dates = hotelDates[id];
          const rooms = hotelRooms[id] || 1;
          const extraBeds = hotelExtraBeds[id] || 0;
          if (dates && dates.check_in && dates.check_out) {
            const checkIn = new Date(dates.check_in);
            const checkOut = new Date(dates.check_out);
            const nights = differenceInDays(checkOut, checkIn);
            if (nights > 0) {
              const pricePerNight = parseFloat(hotel.price_per_night) || 0;
              const extraBedCharge = parseFloat(hotel.extra_bed_charge) || 0;
              return (
                sum +
                (pricePerNight * rooms + extraBedCharge * extraBeds) * nights
              );
            }
          }
          return sum;
        },
        0,
      );
    }

    let visaTotal = 0;
    if (selectedVisa) {
      const adultVisaCost =
        (visaQuantities.adults || 0) *
        (parseFloat(selectedVisa.adult_price) || 0);
      const childVisaCost =
        (visaQuantities.children || 0) *
        (parseFloat(selectedVisa.child_price) || 0);
      visaTotal = adultVisaCost + childVisaCost;
    }

    return (
      attractionsTotal + sicTotal + transportTotal + hotelsTotal + visaTotal
    );
  };

  const handleSubmit = async () => {
    const selling = parseFloat(sellingPrice) || 0;
    const total = calculateTotal();

    if (selling <= 0) {
      setSuccess("Error: Please enter a valid Selling Price greater than 0.");
      return;
    }

    setSubmitting(true);
    setSuccess(null);

    try {
      const profit = selling - total;

      // હાઇલાઇટ કરેલો ફેરફાર: ઇન્વોઇસ નંબર ની પાછળ નામ જોડ્યું
      const nameSuffix = customerInfo.customer_name
        ? `-${customerInfo.customer_name.replace(/\s+/g, "-")}`
        : "";
      const invoiceNumber = `PO-${Date.now()}${nameSuffix}`;

      const invoiceData = {
        invoice_number: invoiceNumber,
        customer_name: customerInfo.customer_name,
        customer_phone: customerInfo.customer_phone || null,
        start_tour_date: customerInfo.start_tour_date || null,
        end_tour_date: customerInfo.end_tour_date || null,
        number_of_adults: parseInt(customerInfo.number_of_adults) || 0,
        number_of_children: parseInt(customerInfo.number_of_children) || 0,
        notes: customerInfo.notes || null,
        branch: localStorage.getItem("burjInvoice_branch"),
        visa_required: !!selectedVisa,
        visa_duration: selectedVisa ? selectedVisa.duration : null,
        visa_adult_count: parseInt(visaQuantities.adults) || 0,
        visa_child_count: parseInt(visaQuantities.children) || 0,
        visa_adult_price: parseFloat(selectedVisa?.adult_price) || 0,
        visa_child_price: parseFloat(selectedVisa?.child_price) || 0,
        visa_total_amount:
          parseFloat(
            visaQuantities.adults * (selectedVisa?.adult_price || 0) +
              visaQuantities.children * (selectedVisa?.child_price || 0),
          ) || 0,
        selling_price: selling,
        profit_amount: profit,
        total_amount: total,
        status: "Pending",
        selected_attractions: Object.entries(selectedAttractions || {}).map(
          ([id, attraction]) => ({
            id,
            name: attraction?.name || "",
            adult_price: parseFloat(attraction?.adult_price) || 0,
            child_price: parseFloat(attraction?.child_price) || 0,
            adult_quantity: parseInt(attractionQuantities[id]?.adults) || 0,
            child_quantity: parseInt(attractionQuantities[id]?.children) || 0,
            booking_date: attractionDates[id] || null,
            booking_time: attractionTimes[id] || null,
          }),
        ),
        selected_sic_transports: Object.entries(
          selectedSicTransports || {},
        ).map(([id, transport]) => ({
          id,
          place_name: transport?.place_name || "",
          adult_price: parseFloat(transport?.adult_price) || 0,
          child_price: parseFloat(transport?.child_price) || 0,
          adult_quantity: parseInt(sicTransportQuantities[id]?.adults) || 0,
          child_quantity: parseInt(sicTransportQuantities[id]?.children) || 0,
          booking_date: sicTransportDates[id] || null,
        })),
        selected_transportation: Object.entries(
          selectedTransportation || {},
        ).map(([id, transport]) => ({
          id,
          name: transport?.name || "",
          type: transport?.type || "",
          seater: parseInt(transportSeaters[id]) || 0,
          price:
            parseFloat(
              transport?.seater_options?.find(
                (opt) => opt.seater === transportSeaters[id],
              )?.price,
            ) || 0,
          transport_dates: (transportDates[id] || []).filter((d) => d !== ""),
          days_count: (transportDates[id] || []).filter((d) => d !== "").length,
        })),
        selected_hotels: Object.entries(selectedHotels || {}).map(
          ([id, hotel]) => {
            const dates = hotelDates[id] || {};
            let nights = 0;
            if (dates.check_in && dates.check_out) {
              nights = differenceInDays(
                new Date(dates.check_out),
                new Date(dates.check_in),
              );
            }
            return {
              id,
              name: hotel?.name || "",
              price_per_night: parseFloat(hotel?.price_per_night) || 0,
              extra_bed_charge: parseFloat(hotel?.extra_bed_charge) || 0,
              check_in_date: dates.check_in || null,
              check_out_date: dates.check_out || null,
              nights: nights > 0 ? nights : 0,
              number_of_rooms: parseInt(hotelRooms[id]) || 1,
              number_of_extra_beds: parseInt(hotelExtraBeds[id]) || 0,
            };
          },
        ),
      };

      const result = await createInvoiceMutation.mutateAsync(invoiceData);
      setCreatedInvoiceId(result.id);
      setSuccess("Invoice created successfully!");
    } catch (error) {
      console.error("Supabase Save Error:", error.message || error);
      setSuccess(
        `Error: ${error.message || "Table column missing or type mismatch"}`,
      );
    }

    setSubmitting(false);
  };

  const handleViewInvoice = () => {
    if (createdInvoiceId) {
      navigate(createPageUrl("ViewInvoice") + `?id=${createdInvoiceId}`);
    }
  };

  const getMinMaxDates = () => {
    return {
      min: customerInfo.start_tour_date || "",
      max: customerInfo.end_tour_date || "",
    };
  };

  const filteredAttractions = attractions.filter(
    (attr) =>
      attr.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (attr.location &&
        attr.location.toLowerCase().includes(searchTerm.toLowerCase())),
  );

  const filteredSicTransports = sicTransports.filter((sic) =>
    sic.place_name.toLowerCase().includes(sicSearchTerm.toLowerCase()),
  );

  const filteredTransportation = transportation.filter(
    (trans) =>
      trans.name.toLowerCase().includes(transportSearchTerm.toLowerCase()) ||
      trans.type.toLowerCase().includes(transportSearchTerm.toLowerCase()),
  );

  const paginateItems = (items, page) => {
    const startIndex = (page - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return items.slice(startIndex, endIndex);
  };

  const getTotalPages = (items) => Math.ceil(items.length / itemsPerPage);

  const paginatedAttractions = paginateItems(
    filteredAttractions,
    attractionPage,
  );
  const attractionTotalPages = getTotalPages(filteredAttractions);

  const paginatedSic = paginateItems(filteredSicTransports, sicPage);
  const sicTotalPages = getTotalPages(filteredSicTransports);

  const paginatedHotels = paginateItems(hotels, hotelPage);
  const hotelTotalPages = getTotalPages(hotels);

  const paginatedTransportation = paginateItems(
    filteredTransportation,
    transportPage,
  );
  const transportTotalPages = getTotalPages(filteredTransportation);

  const total = calculateTotal();
  const hasSelections =
    (selectedAttractions && Object.keys(selectedAttractions).length > 0) ||
    (selectedSicTransports && Object.keys(selectedSicTransports).length > 0) ||
    (selectedTransportation &&
      Object.keys(selectedTransportation).length > 0) ||
    (selectedHotels && Object.keys(selectedHotels).length > 0) ||
    selectedVisa;

  const canSubmit =
    customerInfo.customer_name &&
    hasSelections &&
    sellingPrice &&
    parseFloat(sellingPrice) > 0;

  return (
    <div className="p-6 md:p-8 pb-30 lg:pb-28">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
              Create Booking Invoice
            </h1>
            <p className="text-gray-600 mt-2">Build a custom travel package</p>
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
                    name="customer_name"
                    autoComplete="name"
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
                  <div className="flex gap-2">
                    <Select
                      value={customerInfo.country_code || "+971"}
                      onValueChange={(value) =>
                        setCustomerInfo({
                          ...customerInfo,
                          country_code: value,
                        })
                      }
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue placeholder="Code" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="+971">🇦🇪 +971</SelectItem>
                        <SelectItem value="+91">🇮🇳 +91</SelectItem>
                        <SelectItem value="+1">🇺🇸 +1</SelectItem>
                        <SelectItem value="+44">🇬🇧 +44</SelectItem>
                        <SelectItem value="+966">🇸🇦 +966</SelectItem>
                        <SelectItem value="+92">🇵🇰 +92</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      id="customer_phone"
                      type="tel"
                      value={customerInfo.customer_phone}
                      onChange={(e) =>
                        setCustomerInfo({
                          ...customerInfo,
                          customer_phone: e.target.value,
                        })
                      }
                      placeholder="50 123 4567"
                      className="flex-1"
                    />
                  </div>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="number_of_adults">Adults</Label>
                    <Input
                      id="number_of_adults"
                      type="number"
                      min="0"
                      value={customerInfo.number_of_adults}
                      onChange={(e) => {
                        const adults = parseInt(e.target.value) || 0;
                        setCustomerInfo({
                          ...customerInfo,
                          number_of_adults: adults,
                        });
                        setVisaQuantities((prev) => ({
                          ...prev,
                          adults: adults,
                        }));
                        if (selectedAttractions) {
                          Object.keys(selectedAttractions).forEach((id) => {
                            setAttractionQuantities((prev) => ({
                              ...prev,
                              [id]: { ...prev[id], adults: adults },
                            }));
                          });
                        }
                        if (selectedSicTransports) {
                          Object.keys(selectedSicTransports).forEach((id) => {
                            setSicTransportQuantities((prev) => ({
                              ...prev,
                              [id]: { ...prev[id], adults: adults },
                            }));
                          });
                        }
                      }}
                    />
                  </div>
                  <div>
                    <Label htmlFor="number_of_children">Children</Label>
                    <Input
                      id="number_of_children"
                      type="number"
                      min="0"
                      value={customerInfo.number_of_children}
                      onChange={(e) => {
                        const children = parseInt(e.target.value) || 0;
                        setCustomerInfo({
                          ...customerInfo,
                          number_of_children: children,
                        });
                        setVisaQuantities((prev) => ({
                          ...prev,
                          children: children,
                        }));
                        if (selectedAttractions) {
                          Object.keys(selectedAttractions).forEach((id) => {
                            setAttractionQuantities((prev) => ({
                              ...prev,
                              [id]: { ...prev[id], children: children },
                            }));
                          });
                        }
                        if (selectedSicTransports) {
                          Object.keys(selectedSicTransports).forEach((id) => {
                            setSicTransportQuantities((prev) => ({
                              ...prev,
                              [id]: { ...prev[id], children: children },
                            }));
                          });
                        }
                      }}
                    />
                  </div>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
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
                      min={getTodayDate()}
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
                      min={customerInfo.start_tour_date || getTodayDate()}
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

            <Card
              className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg"
              id="visa-section"
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="w-5 h-5 text-blue-500" />
                  Select Visa
                </CardTitle>
              </CardHeader>
              <CardContent>
                {visas.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">
                    No visa rates available
                  </p>
                ) : (
                  <div className="space-y-3">
                    {visas.map((visa) => (
                      <div
                        key={visa.id}
                        className={`p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 ${
                          selectedVisa?.id === visa.id
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-blue-300"
                        }`}
                        onClick={() =>
                          setSelectedVisa(
                            selectedVisa?.id === visa.id ? null : visa,
                          )
                        }
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-semibold text-gray-900">
                              {visa.country}
                            </h4>
                            <p className="text-sm text-gray-600">
                              {visa.duration}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-blue-600 font-semibold">
                              Adult: AED{" "}
                              {(parseFloat(visa.adult_price) || 0).toFixed(2)}
                            </p>
                            <p className="text-sm text-green-600 font-semibold">
                              Child: AED{" "}
                              {(parseFloat(visa.child_price) || 0).toFixed(2)}
                            </p>
                          </div>
                        </div>
                        {selectedVisa?.id === visa.id && (
                          <div className="mt-3 pt-3 border-t">
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <Label className="text-sm">Adults (18+)</Label>
                                <Input
                                  type="number"
                                  min="0"
                                  value={visaQuantities.adults}
                                  onChange={(e) =>
                                    setVisaQuantities({
                                      ...visaQuantities,
                                      adults: parseInt(e.target.value) || 0,
                                    })
                                  }
                                  onClick={(e) => e.stopPropagation()}
                                />
                              </div>
                              <div>
                                <Label className="text-sm">
                                  Children (&lt;18)
                                </Label>
                                <Input
                                  type="number"
                                  min="0"
                                  value={visaQuantities.children}
                                  onChange={(e) =>
                                    setVisaQuantities({
                                      ...visaQuantities,
                                      children: parseInt(e.target.value) || 0,
                                    })
                                  }
                                  onClick={(e) => e.stopPropagation()}
                                />
                              </div>
                            </div>
                            <div className="bg-blue-50 p-3 rounded-lg mt-3">
                              <p className="text-sm text-gray-600">
                                Total Visa Cost
                              </p>
                              <p className="text-xl font-bold text-blue-600">
                                AED{" "}
                                {(
                                  visaQuantities.adults *
                                    (parseFloat(visa.adult_price) || 0) +
                                  visaQuantities.children *
                                    (parseFloat(visa.child_price) || 0)
                                ).toFixed(2)}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card
              className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg"
              id="attraction-section"
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-blue-500" />
                  Select Attractions
                </CardTitle>
                <div className="mt-4">
                  <Input
                    placeholder="Search attractions..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setAttractionPage(1);
                    }}
                    className="max-w-md"
                  />
                </div>
              </CardHeader>
              <CardContent>
                {filteredAttractions.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">
                    No attractions found
                  </p>
                ) : (
                  <>
                    <div className="space-y-3">
                      {paginatedAttractions.map((attraction) => (
                        <div
                          key={attraction.id}
                          className={`p-4 border-2 rounded-xl transition-all duration-200 ${
                            selectedAttractions &&
                            selectedAttractions[attraction.id]
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-200 hover:border-blue-300"
                          }`}
                        >
                          <div
                            className="flex items-start gap-3 cursor-pointer"
                            onClick={() => toggleAttraction(attraction)}
                          >
                            <Checkbox
                              checked={
                                !!(
                                  selectedAttractions &&
                                  selectedAttractions[attraction.id]
                                )
                              }
                              onCheckedChange={() =>
                                toggleAttraction(attraction)
                              }
                              id={`attraction-${attraction.id}`}
                            />
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900">
                                {attraction.name}
                              </h4>
                              {attraction.location && (
                                <p className="text-sm text-gray-600">
                                  {attraction.location}
                                </p>
                              )}
                              <div className="flex gap-4 mt-1">
                                <p className="text-blue-600 font-bold text-sm">
                                  Adult: AED{" "}
                                  {(
                                    parseFloat(attraction.adult_price) || 0
                                  ).toFixed(2)}
                                </p>
                                <p className="text-green-600 font-bold text-sm">
                                  Child: AED{" "}
                                  {(
                                    parseFloat(attraction.child_price) || 0
                                  ).toFixed(2)}
                                </p>
                              </div>
                            </div>
                          </div>
                          {selectedAttractions &&
                            selectedAttractions[attraction.id] && (
                              <div className="mt-3 ml-7 space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <Label className="text-sm">Adults</Label>
                                    <Input
                                      type="number"
                                      min="0"
                                      value={
                                        (attractionQuantities &&
                                          attractionQuantities[attraction.id]
                                            ?.adults) ||
                                        0
                                      }
                                      onChange={(e) =>
                                        setAttractionQuantities((prev) => ({
                                          ...prev,
                                          [attraction.id]: {
                                            ...(prev[attraction.id] || {}),
                                            adults:
                                              parseInt(e.target.value) || 0,
                                          },
                                        }))
                                      }
                                    />
                                  </div>
                                  <div>
                                    <Label className="text-sm">Children</Label>
                                    <Input
                                      type="number"
                                      min="0"
                                      value={
                                        (attractionQuantities &&
                                          attractionQuantities[attraction.id]
                                            ?.children) ||
                                        0
                                      }
                                      onChange={(e) =>
                                        setAttractionQuantities((prev) => ({
                                          ...prev,
                                          [attraction.id]: {
                                            ...(prev[attraction.id] || {}),
                                            children:
                                              parseInt(e.target.value) || 0,
                                          },
                                        }))
                                      }
                                    />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <Label
                                      htmlFor={`attraction-date-${attraction.id}`}
                                      className="text-sm flex items-center gap-2"
                                    >
                                      <Calendar className="w-4 h-4" />
                                      Booking Date
                                    </Label>
                                    <Input
                                      id={`attraction-date-${attraction.id}`}
                                      type="date"
                                      value={
                                        (attractionDates &&
                                          attractionDates[attraction.id]) ||
                                        ""
                                      }
                                      onChange={(e) =>
                                        setAttractionDates((prev) => ({
                                          ...prev,
                                          [attraction.id]: e.target.value,
                                        }))
                                      }
                                      min={getMinMaxDates().min}
                                      max={getMinMaxDates().max}
                                    />
                                  </div>
                                  <div>
                                    <Label
                                      htmlFor={`attraction-time-${attraction.id}`}
                                      className="text-sm flex items-center gap-2"
                                    >
                                      <Clock className="w-4 h-4" />
                                      Time
                                    </Label>
                                    <Select
                                      value={
                                        (attractionTimes &&
                                          attractionTimes[attraction.id]) ||
                                        ""
                                      }
                                      onValueChange={(value) =>
                                        setAttractionTimes((prev) => ({
                                          ...prev,
                                          [attraction.id]: value,
                                        }))
                                      }
                                    >
                                      <SelectTrigger>
                                        <SelectValue placeholder="Select time" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {Array.from({ length: 24 }, (_, i) => [
                                          <SelectItem
                                            key={`${i}:00`}
                                            value={`${String(i).padStart(2, "0")}:00`}
                                          >
                                            {`${String(i).padStart(2, "0")}:00`}
                                          </SelectItem>,
                                          <SelectItem
                                            key={`${i}:30`}
                                            value={`${String(i).padStart(2, "0")}:30`}
                                          >
                                            {`${String(i).padStart(2, "0")}:30`}
                                          </SelectItem>,
                                        ]).flat()}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                </div>
                              </div>
                            )}
                        </div>
                      ))}
                    </div>
                    <PaginationControls
                      currentPage={attractionPage}
                      totalPages={attractionTotalPages}
                      onPageChange={setAttractionPage}
                    />
                  </>
                )}
              </CardContent>
            </Card>

            <Card
              className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg"
              id="sic-section"
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Navigation className="w-5 h-5 text-blue-500" />
                  Select SIC Transport (Seat-in-Coach)
                </CardTitle>
                <div className="mt-4">
                  <Input
                    placeholder="Search places..."
                    value={sicSearchTerm}
                    onChange={(e) => {
                      setSicSearchTerm(e.target.value);
                      setSicPage(1);
                    }}
                    className="max-w-md"
                  />
                </div>
              </CardHeader>
              <CardContent>
                {filteredSicTransports.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">
                    No SIC transfers found
                  </p>
                ) : (
                  <>
                    <div className="space-y-3">
                      {paginatedSic.map((transport) => (
                        <div
                          key={transport.id}
                          className={`p-4 border-2 rounded-xl transition-all duration-200 ${
                            selectedSicTransports[transport.id]
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-200 hover:border-blue-300"
                          }`}
                        >
                          <div
                            className="flex items-start gap-3 cursor-pointer"
                            onClick={() => toggleSicTransport(transport)}
                          >
                            <Checkbox
                              checked={!!selectedSicTransports[transport.id]}
                              onCheckedChange={() =>
                                toggleSicTransport(transport)
                              }
                            />
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900">
                                {transport.place_name}
                              </h4>
                              <div className="flex gap-4 mt-1">
                                <p className="text-blue-600 font-bold text-sm">
                                  Adult: AED{" "}
                                  {(
                                    parseFloat(transport.adult_price) || 0
                                  ).toFixed(2)}
                                </p>
                                <p className="text-green-600 font-bold text-sm">
                                  Child: AED{" "}
                                  {(
                                    parseFloat(transport.child_price) || 0
                                  ).toFixed(2)}
                                </p>
                              </div>
                            </div>
                          </div>
                          {selectedSicTransports[transport.id] && (
                            <div className="mt-3 ml-7 grid grid-cols-2 gap-3">
                              <div>
                                <Label className="text-sm">Adults</Label>
                                <Input
                                  type="number"
                                  min="0"
                                  value={
                                    sicTransportQuantities[transport.id]
                                      ?.adults || 0
                                  }
                                  onChange={(e) =>
                                    setSicTransportQuantities((prev) => ({
                                      ...prev,
                                      [transport.id]: {
                                        ...prev[transport.id],
                                        adults: parseInt(e.target.value) || 0,
                                      },
                                    }))
                                  }
                                />
                              </div>
                              <div>
                                <Label className="text-sm">Children</Label>
                                <Input
                                  type="number"
                                  min="0"
                                  value={
                                    sicTransportQuantities[transport.id]
                                      ?.children || 0
                                  }
                                  onChange={(e) =>
                                    setSicTransportQuantities((prev) => ({
                                      ...prev,
                                      [transport.id]: {
                                        ...prev[transport.id],
                                        children: parseInt(e.target.value) || 0,
                                      },
                                    }))
                                  }
                                />
                              </div>
                              {/* Inside the SIC Transport mapping in CreateInvoice.jsx */}
                              {selectedSicTransports[transport.id] && (
                                <div className="mt-3 ml-7 space-y-3">
                                  <div className="grid grid-cols-2 gap-3">
                                    <div>
                                      <Label className="text-sm">Adults</Label>
                                      <Input
                                        type="number"
                                        min="0"
                                        value={
                                          sicTransportQuantities[transport.id]
                                            ?.adults || 0
                                        }
                                        onChange={(e) =>
                                          setSicTransportQuantities((prev) => ({
                                            ...prev,
                                            [transport.id]: {
                                              ...prev[transport.id],
                                              adults:
                                                parseInt(e.target.value) || 0,
                                            },
                                          }))
                                        }
                                      />
                                    </div>
                                    <div>
                                      <Label className="text-sm">
                                        Children
                                      </Label>
                                      <Input
                                        type="number"
                                        min="0"
                                        value={
                                          sicTransportQuantities[transport.id]
                                            ?.children || 0
                                        }
                                        onChange={(e) =>
                                          setSicTransportQuantities((prev) => ({
                                            ...prev,
                                            [transport.id]: {
                                              ...prev[transport.id],
                                              children:
                                                parseInt(e.target.value) || 0,
                                            },
                                          }))
                                        }
                                      />
                                    </div>
                                  </div>

                                  {/* Clean Date Input Row */}
                                  <div className="max-w-[200px]">
                                    <Label className="text-sm flex items-center gap-2">
                                      <Calendar className="w-4 h-4" /> Service
                                      Date
                                    </Label>
                                    <Input
                                      type="date"
                                      value={
                                        sicTransportDates[transport.id] || ""
                                      }
                                      onChange={(e) =>
                                        setSicTransportDates({
                                          ...sicTransportDates,
                                          [transport.id]: e.target.value,
                                        })
                                      }
                                      min={getMinMaxDates().min}
                                      max={getMinMaxDates().max}
                                      className="h-9 mt-1"
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    <PaginationControls
                      currentPage={sicPage}
                      totalPages={sicTotalPages}
                      onPageChange={setSicPage}
                    />
                  </>
                )}
              </CardContent>
            </Card>

            <Card
              className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg"
              id="hotel-section"
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Hotel className="w-5 h-5 text-blue-500" />
                  Select Hotels
                </CardTitle>
              </CardHeader>
              <CardContent>
                {hotels.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">
                    No hotels available
                  </p>
                ) : (
                  <>
                    <div className="space-y-3">
                      {paginatedHotels.map((hotel) => (
                        <div
                          key={hotel.id}
                          className={`p-4 border-2 rounded-xl transition-all duration-200 ${
                            selectedHotels && selectedHotels[hotel.id]
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-200 hover:border-blue-300"
                          }`}
                        >
                          <div
                            className="flex items-start gap-3 cursor-pointer"
                            onClick={() => toggleHotel(hotel)}
                          >
                            <Checkbox
                              checked={
                                !!(selectedHotels && selectedHotels[hotel.id])
                              }
                              onCheckedChange={() => toggleHotel(hotel)}
                              id={`hotel-${hotel.id}`}
                            />
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900">
                                {hotel.name}
                              </h4>
                              {hotel.location && (
                                <p className="text-sm text-gray-600">
                                  {hotel.location}
                                </p>
                              )}
                              <p className="text-blue-600 font-bold mt-1">
                                AED{" "}
                                {(
                                  parseFloat(hotel.price_per_night) || 0
                                ).toFixed(2)}{" "}
                                per night
                              </p>
                              {hotel.extra_bed_charge &&
                                hotel.extra_bed_charge > 0 && (
                                  <p className="text-sm text-gray-600">
                                    Extra bed: AED{" "}
                                    {(
                                      parseFloat(hotel.extra_bed_charge) || 0
                                    ).toFixed(2)}
                                    /night
                                  </p>
                                )}
                            </div>
                          </div>
                          {selectedHotels && selectedHotels[hotel.id] && (
                            <div className="mt-3 ml-7 space-y-3">
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <Label
                                    htmlFor={`hotel-checkin-${hotel.id}`}
                                    className="text-sm"
                                  >
                                    Check-in Date
                                  </Label>
                                  <Input
                                    id={`hotel-checkin-${hotel.id}`}
                                    type="date"
                                    value={
                                      (hotelDates &&
                                        hotelDates[hotel.id]?.check_in) ||
                                      ""
                                    }
                                    onChange={(e) =>
                                      setHotelDates((prev) => ({
                                        ...prev,
                                        [hotel.id]: {
                                          ...(prev[hotel.id] || {}),
                                          check_in: e.target.value,
                                        },
                                      }))
                                    }
                                    min={getMinMaxDates().min}
                                    max={getMinMaxDates().max}
                                  />
                                </div>
                                <div>
                                  <Label
                                    htmlFor={`hotel-checkout-${hotel.id}`}
                                    className="text-sm"
                                  >
                                    Check-out Date
                                  </Label>
                                  <Input
                                    id={`hotel-checkout-${hotel.id}`}
                                    type="date"
                                    value={
                                      (hotelDates &&
                                        hotelDates[hotel.id]?.check_out) ||
                                      ""
                                    }
                                    onChange={(e) =>
                                      setHotelDates((prev) => ({
                                        ...prev,
                                        [hotel.id]: {
                                          ...(prev[hotel.id] || {}),
                                          check_out: e.target.value,
                                        },
                                      }))
                                    }
                                    min={getMinMaxDates().min}
                                    max={getMinMaxDates().max}
                                  />
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <Label
                                    htmlFor={`hotel-rooms-${hotel.id}`}
                                    className="text-sm"
                                  >
                                    Number of Rooms
                                  </Label>
                                  <Input
                                    id={`hotel-rooms-${hotel.id}`}
                                    type="number"
                                    min="1"
                                    value={hotelRooms[hotel.id] || 1}
                                    onChange={(e) =>
                                      setHotelRooms((prev) => ({
                                        ...prev,
                                        [hotel.id]:
                                          parseInt(e.target.value) || 1,
                                      }))
                                    }
                                  />
                                </div>
                                <div>
                                  <Label
                                    htmlFor={`hotel-extrabeds-${hotel.id}`}
                                    className="text-sm"
                                  >
                                    Extra Beds
                                  </Label>
                                  <Input
                                    id={`hotel-extrabeds-${hotel.id}`}
                                    type="number"
                                    min="0"
                                    value={hotelExtraBeds[hotel.id] || 0}
                                    onChange={(e) =>
                                      setHotelExtraBeds((prev) => ({
                                        ...prev,
                                        [hotel.id]:
                                          parseInt(e.target.value) || 0,
                                      }))
                                    }
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    <PaginationControls
                      currentPage={hotelPage}
                      totalPages={hotelTotalPages}
                      onPageChange={setHotelPage}
                    />
                  </>
                )}
              </CardContent>
            </Card>

            <Card
              className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg"
              id="transport-section"
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bus className="w-5 h-5 text-blue-500" />
                  Select Transportation (Multiple Selection Allowed)
                </CardTitle>
                <div className="mt-4">
                  <Input
                    placeholder="Search transportation..."
                    value={transportSearchTerm}
                    onChange={(e) => {
                      setTransportSearchTerm(e.target.value);
                      setTransportPage(1);
                    }}
                    className="max-w-md"
                  />
                </div>
              </CardHeader>
              <CardContent>
                {filteredTransportation.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">
                    No transportation found
                  </p>
                ) : (
                  <>
                    <div className="space-y-3">
                      {paginatedTransportation.map((transport) => (
                        <div
                          key={transport.id}
                          className={`p-4 border-2 rounded-xl transition-all duration-200 ${
                            selectedTransportation &&
                            selectedTransportation[transport.id]
                              ? "border-blue-500 bg-blue-50"
                              : "border-gray-200 hover:border-blue-300"
                          }`}
                        >
                          <div
                            className="flex items-start gap-3 cursor-pointer"
                            onClick={() => toggleTransport(transport)}
                          >
                            <Checkbox
                              checked={
                                !!(
                                  selectedTransportation &&
                                  selectedTransportation[transport.id]
                                )
                              }
                              onCheckedChange={() => toggleTransport(transport)}
                              id={`transport-${transport.id}`}
                            />
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">
                                  {transport.type}
                                </span>
                                <h4 className="font-semibold text-gray-900">
                                  {transport.name}
                                </h4>
                              </div>
                              {transport.from_location &&
                                transport.to_location && (
                                  <p className="text-sm text-gray-600">
                                    {transport.from_location} →{" "}
                                    {transport.to_location}
                                  </p>
                                )}
                            </div>
                          </div>
                          {selectedTransportation &&
                            selectedTransportation[transport.id] && (
                              <div className="mt-3 ml-7 space-y-3">
                                {transport.seater_options &&
                                  transport.seater_options.length > 0 && (
                                    <div>
                                      <Label className="text-sm font-semibold">
                                        Select Seater
                                      </Label>
                                      <Select
                                        value={transportSeaters[
                                          transport.id
                                        ]?.toString()}
                                        onValueChange={(value) =>
                                          setTransportSeaters((prev) => ({
                                            ...prev,
                                            [transport.id]: parseInt(value),
                                          }))
                                        }
                                      >
                                        <SelectTrigger className="mt-1">
                                          <SelectValue placeholder="Select seater option" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {transport.seater_options.map(
                                            (option) => (
                                              <SelectItem
                                                key={option.seater}
                                                value={option.seater.toString()}
                                              >
                                                {option.seater} Seater - AED{" "}
                                                {(
                                                  parseFloat(option.price) || 0
                                                ).toFixed(2)}
                                                /day
                                              </SelectItem>
                                            ),
                                          )}
                                        </SelectContent>
                                      </Select>
                                    </div>
                                  )}
                                <div>
                                  <Label className="text-sm flex items-center gap-2">
                                    <Calendar className="w-4 h-4" />
                                    Transport Dates
                                  </Label>
                                  {(transportDates[transport.id] || [""]).map(
                                    (date, index) => (
                                      <div
                                        key={index}
                                        className="flex gap-2 items-center mb-2"
                                      >
                                        <Input
                                          type="date"
                                          value={date}
                                          onChange={(e) =>
                                            updateTransportDate(
                                              transport.id,
                                              index,
                                              e.target.value,
                                            )
                                          }
                                          className="flex-1"
                                          min={getMinMaxDates().min}
                                          max={getMinMaxDates().max}
                                        />
                                        {index > 0 && (
                                          <Button
                                            type="button"
                                            variant="outline"
                                            size="icon"
                                            onClick={() =>
                                              removeTransportDate(
                                                transport.id,
                                                index,
                                              )
                                            }
                                            className="hover:bg-red-50 hover:text-red-600"
                                          >
                                            <X className="w-4 h-4" />
                                          </Button>
                                        )}
                                      </div>
                                    ),
                                  )}
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      addTransportDate(transport.id)
                                    }
                                    className="w-full mt-2"
                                  >
                                    <Plus className="w-4 h-4 mr-2" />
                                    Add Another Date
                                  </Button>
                                </div>
                              </div>
                            )}
                        </div>
                      ))}
                    </div>
                    <PaginationControls
                      currentPage={transportPage}
                      totalPages={transportTotalPages}
                      onPageChange={setTransportPage}
                    />
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-1">
            <Card className="bg-white/80 backdrop-blur-sm border-blue-100 shadow-lg sticky top-6">
              <CardHeader>
                <CardTitle>Invoice Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {selectedAttractions &&
                  Object.keys(selectedAttractions).length > 0 && (
                    <div>
                      <h4 className="font-semibold text-sm text-gray-600 mb-2">
                        Attractions
                      </h4>
                      <div className="space-y-2">
                        {Object.entries(selectedAttractions).map(
                          ([id, item]) => {
                            if (!item) return null;
                            const qtys =
                              attractionQuantities && attractionQuantities[id]
                                ? attractionQuantities[id]
                                : { adults: 0, children: 0 };
                            const adultPrice =
                              parseFloat(item.adult_price) || 0;
                            const childPrice =
                              parseFloat(item.child_price) || 0;
                            const adultTotal = adultPrice * (qtys.adults || 0);
                            const childTotal =
                              childPrice * (qtys.children || 0);
                            const totalCost = adultTotal + childTotal;
                            return (
                              <div key={id} className="text-sm">
                                <div className="flex justify-between font-semibold text-gray-700">
                                  <span>{item.name}</span>
                                  <span>AED {totalCost.toFixed(2)}</span>
                                </div>
                                {(qtys.adults || 0) > 0 && (
                                  <div className="flex justify-between text-xs text-gray-500 ml-2">
                                    <span>{qtys.adults || 0} Adult(s)</span>
                                    <span>AED {adultTotal.toFixed(2)}</span>
                                  </div>
                                )}
                                {(qtys.children || 0) > 0 && (
                                  <div className="flex justify-between text-xs text-gray-500 ml-2">
                                    <span>{qtys.children || 0} Child(ren)</span>
                                    <span>AED {childTotal.toFixed(2)}</span>
                                  </div>
                                )}
                              </div>
                            );
                          },
                        )}
                      </div>
                    </div>
                  )}

                {selectedSicTransports &&
                  Object.keys(selectedSicTransports).length > 0 && (
                    <div>
                      <h4 className="font-semibold text-sm text-gray-600 mb-2">
                        SIC Transfers
                      </h4>
                      <div className="space-y-2">
                        {Object.entries(selectedSicTransports).map(
                          ([id, item]) => {
                            if (!item) return null;
                            const qtys = sicTransportQuantities[id] || {
                              adults: 0,
                              children: 0,
                            };
                            const adultTotal =
                              (parseFloat(item.adult_price) || 0) *
                              (qtys.adults || 0);
                            const childTotal =
                              (parseFloat(item.child_price) || 0) *
                              (qtys.children || 0);
                            const totalCost = adultTotal + childTotal;
                            return (
                              <div key={id} className="text-sm">
                                <div className="flex justify-between font-semibold text-gray-700">
                                  <span>{item.place_name}</span>
                                  <span>AED {totalCost.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-xs text-gray-500 ml-2">
                                  <span>
                                    {qtys.adults} Ad / {qtys.children} Ch
                                  </span>
                                </div>
                              </div>
                            );
                          },
                        )}
                      </div>
                    </div>
                  )}

                {selectedHotels && Object.keys(selectedHotels).length > 0 && (
                  <div>
                    <h4 className="font-semibold text-sm text-gray-600 mb-2">
                      Hotels
                    </h4>
                    <div className="space-y-2">
                      {Object.entries(selectedHotels).map(([id, hotel]) => {
                        if (!hotel) return null;
                        const dates =
                          hotelDates && hotelDates[id] ? hotelDates[id] : {};
                        const rooms = hotelRooms[id] || 1;
                        const extraBeds = hotelExtraBeds[id] || 0;
                        const checkIn = dates.check_in
                          ? new Date(dates.check_in)
                          : null;
                        const checkOut = dates.check_out
                          ? new Date(dates.check_out)
                          : null;
                        const nights =
                          checkIn && checkOut && checkOut > checkIn
                            ? differenceInDays(checkOut, checkIn)
                            : 0;
                        const pricePerNight =
                          parseFloat(hotel.price_per_night) || 0;
                        const extraBedCharge =
                          parseFloat(hotel.extra_bed_charge) || 0;
                        const hotelCost =
                          nights > 0
                            ? (pricePerNight * rooms +
                                extraBedCharge * extraBeds) *
                              nights
                            : 0;
                        return (
                          <div key={id} className="text-sm">
                            <div className="flex justify-between font-semibold text-gray-700">
                              <span>{hotel.name}</span>
                              <span>AED {hotelCost.toFixed(2)}</span>
                            </div>
                            {nights > 0 && (
                              <>
                                <div className="text-xs text-gray-500 ml-2">
                                  {rooms} room(s) × {nights} night(s) = AED{" "}
                                  {(pricePerNight * rooms * nights).toFixed(2)}
                                </div>
                                {extraBeds > 0 && (
                                  <div className="text-xs text-gray-500 ml-2">
                                    {extraBeds} extra bed(s) × {nights} night(s)
                                    = AED{" "}
                                    {(
                                      extraBedCharge *
                                      extraBeds *
                                      nights
                                    ).toFixed(2)}
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {selectedTransportation &&
                  Object.keys(selectedTransportation).length > 0 && (
                    <div>
                      <h4 className="font-semibold text-sm text-gray-600 mb-2">
                        Transportation
                      </h4>
                      <div className="space-y-2">
                        {Object.entries(selectedTransportation).map(
                          ([id, item]) => {
                            if (!item) return null;
                            const dates =
                              transportDates && transportDates[id]
                                ? transportDates[id].filter((d) => d !== "")
                                : [];
                            const daysCount = dates.length || 0;

                            const selectedSeater = transportSeaters[id];
                            const seaterOption = item.seater_options?.find(
                              (opt) => opt.seater === selectedSeater,
                            );
                            const price = seaterOption
                              ? parseFloat(seaterOption.price) || 0
                              : 0;
                            const totalCost = price * daysCount;

                            return (
                              <div key={id} className="text-sm">
                                <div className="flex justify-between font-semibold text-gray-700">
                                  <span>{item.name}</span>
                                  <span>AED {totalCost.toFixed(2)}</span>
                                </div>
                                {selectedSeater && (
                                  <div className="text-xs text-blue-600 ml-2 font-medium">
                                    {selectedSeater} Seater
                                  </div>
                                )}
                                {daysCount > 0 && (
                                  <div className="text-xs text-gray-500 ml-2">
                                    {daysCount} day(s) × AED {price.toFixed(2)}
                                    /day
                                  </div>
                                )}
                              </div>
                            );
                          },
                        )}
                      </div>
                    </div>
                  )}

                {selectedVisa && (
                  <div>
                    <h4 className="font-semibold text-sm text-gray-600 mb-2">
                      Visa Services
                    </h4>
                    <div className="space-y-2">
                      <div className="text-sm">
                        <div className="flex justify-between font-semibold text-gray-700">
                          <span>
                            {selectedVisa.country} ({selectedVisa.duration})
                          </span>
                          <span>
                            AED{" "}
                            {(
                              visaQuantities.adults *
                                (parseFloat(selectedVisa.adult_price) || 0) +
                              visaQuantities.children *
                                (parseFloat(selectedVisa.child_price) || 0)
                            ).toFixed(2)}
                          </span>
                        </div>
                        {visaQuantities.adults > 0 && (
                          <div className="flex justify-between text-xs text-gray-500 ml-2">
                            <span>{visaQuantities.adults} Adult(s)</span>
                            <span>
                              AED{" "}
                              {(
                                visaQuantities.adults *
                                (parseFloat(selectedVisa.adult_price) || 0)
                              ).toFixed(2)}
                            </span>
                          </div>
                        )}
                        {visaQuantities.children > 0 && (
                          <div className="flex justify-between text-xs text-gray-500 ml-2">
                            <span>{visaQuantities.children} Child(ren)</span>
                            <span>
                              AED{" "}
                              {(
                                visaQuantities.children *
                                (parseFloat(selectedVisa.child_price) || 0)
                              ).toFixed(2)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {!hasSelections && (
                  <p className="text-gray-500 text-sm text-center py-4">
                    Select attractions, hotels, transportation or visa to see
                    summary
                  </p>
                )}

                {hasSelections && (
                  <>
                    <div className="border-t pt-4 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">
                          Total Cost Amount
                        </span>
                        <span className="text-xl font-bold text-blue-600">
                          AED {total.toFixed(2)}
                        </span>
                      </div>
                      <div>
                        <Label
                          htmlFor="selling_price"
                          className="text-sm font-semibold"
                        >
                          Selling Price (AED) *
                        </Label>
                        <Input
                          id="selling_price"
                          type="number"
                          step="0.01"
                          value={sellingPrice}
                          onChange={(e) => setSellingPrice(e.target.value)}
                          placeholder="0.00"
                          className="mt-1"
                        />
                      </div>
                      {sellingPrice && (
                        <div className="bg-green-50 p-3 rounded-lg">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-gray-600">
                              Profit
                            </span>
                            <span className="text-lg font-bold text-green-600">
                              AED{" "}
                              {(
                                (parseFloat(sellingPrice) || 0) - total
                              ).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {!createdInvoiceId ? (
                      <Button
                        onClick={handleSubmit}
                        className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 shadow-lg"
                        disabled={!canSubmit || submitting}
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Submitting...
                          </>
                        ) : (
                          <>
                            <Save className="w-4 h-4 mr-2" />
                            Submit Invoice
                          </>
                        )}
                      </Button>
                    ) : (
                      <Button
                        onClick={handleViewInvoice}
                        className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 shadow-lg"
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        View Invoice
                      </Button>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      {/* Fixed Navigation Bar */}
      <div className="fixed bottom-6 left-0 lg:left-72 right-0 flex justify-center z-50 px-4">
        <div className="bg-white/90 backdrop-blur-sm shadow-2xl rounded-full px-6 py-3 border border-blue-200">
          <div className="flex gap-2 md:gap-4 overflow-x-auto no-scrollbar">
            <Button
              variant="outline"
              onClick={() =>
                document
                  .getElementById("attraction-section")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="rounded-full hover:bg-blue-50 whitespace-nowrap"
            >
              <MapPin className="w-4 h-4 mr-2" />
              Attractions
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                document
                  .getElementById("visa-section")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="rounded-full hover:bg-blue-50 whitespace-nowrap"
            >
              <Globe className="w-4 h-4 mr-2" />
              Visa
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                document
                  .getElementById("sic-section")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="rounded-full hover:bg-blue-50 whitespace-nowrap"
            >
              <Navigation className="w-4 h-4 mr-2" />
              SIC
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                document
                  .getElementById("hotel-section")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="rounded-full hover:bg-blue-50 whitespace-nowrap"
            >
              <Hotel className="w-4 h-4 mr-2" />
              Hotels
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                document
                  .getElementById("transport-section")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="rounded-full hover:bg-blue-50 whitespace-nowrap"
            >
              <Bus className="w-4 h-4 mr-2" />
              Transport
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
