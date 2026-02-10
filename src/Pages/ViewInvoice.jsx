import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
// --- ADD THIS IMPORT ---

import { supabase } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, Send, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format, differenceInDays } from "date-fns";
import InvoiceTemplate from "../components/invoice/InvoiceTemplate";

export default function ViewInvoice() {
  const navigate = useNavigate();
  const urlParams = new URLSearchParams(window.location.search);
  const invoiceId = urlParams.get("id");
  const [isSending, setIsSending] = useState(false);

  const { data: invoice, isLoading } = useQuery({
    queryKey: ["invoice", invoiceId],
    queryFn: async () => {
      const invoices = await base44.entities.Invoice.list();
      return invoices.find((inv) => inv.id === invoiceId);
    },
    enabled: !!invoiceId,
  });

  const handlePrint = () => {
    window.print();
  };

  const handleSendEmail = async () => {
    if (!invoice) return;
    setIsSending(true);

    try {
      // --- UPDATED CALL ---
      // We use the imported supabase client to invoke the function
      const { data, error } = await supabase.functions.invoke(
        "send-invoice-pdf",
        {
          body: { invoiceId: invoice.id },
        },
      );

      if (error) throw error;

      alert("Invoice PDF successfully sent to manan.burjwings@gmail.com!");
    } catch (error) {
      console.error("Email Error:", error);
      alert(
        "Failed to send email. Check if the Edge Function is deployed correctly in your Supabase Dashboard.",
      );
    } finally {
      setIsSending(false);
    }
  };

  if (isLoading) {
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

  // Data processing for the template
  const selectedAttractions = {};
  const attractionDates = {};
  const attractionTimes = {};
  const attractionQuantities = {};
  (invoice.selected_attractions || []).forEach((attr) => {
    selectedAttractions[attr.id] = attr;
    attractionDates[attr.id] = attr.booking_date || "";
    attractionTimes[attr.id] = attr.booking_time || "";
    attractionQuantities[attr.id] = {
      adults: attr.adult_quantity || 0,
      children: attr.child_quantity || 0,
    };
  });

  const selectedSicTransports = {};
  const sicTransportQuantities = {};
  const sicTransportDates = {};
  (invoice.selected_sic_transports || []).forEach((sic) => {
    selectedSicTransports[sic.id] = sic;
    // 2. Extract the date from the saved invoice data
    sicTransportDates[sic.id] = sic.booking_date || "";
    sicTransportQuantities[sic.id] = {
      adults: sic.adult_quantity || 0,
      children: sic.child_quantity || 0,
    };
  });

  const selectedTransportation = {};
  const transportDates = {};
  (invoice.selected_transportation || []).forEach((trans) => {
    selectedTransportation[trans.id] = trans;
    transportDates[trans.id] = trans.transport_dates || [];
  });

  const selectedHotels = {};
  const hotelDates = {};
  (invoice.selected_hotels || []).forEach((hotel) => {
    selectedHotels[hotel.id] = hotel;
    hotelDates[hotel.id] = {
      check_in: hotel.check_in_date || "",
      check_out: hotel.check_out_date || "",
    };
  });

  return (
    <div className="p-6 md:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-6 print:hidden">
          <Button
            variant="outline"
            onClick={() => navigate(createPageUrl("Dashboard"))}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <div className="flex gap-3">
            <Button variant="outline" onClick={handlePrint}>
              <Download className="w-4 h-4 mr-2" />
              Download PDF
            </Button>
            <Button
              onClick={handleSendEmail}
              disabled={isSending}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md text-white font-medium"
            >
              {isSending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Send to Manan
                </>
              )}
            </Button>
          </div>
        </div>

        <InvoiceTemplate
          invoiceData={{
            customerInfo: invoice,
            selectedAttractions,
            attractionDates,
            attractionTimes,
            attractionQuantities,
            selectedSicTransports,
            sicTransportQuantities,
            sicTransportDates, // 3. Add this line here
            selectedTransportation,
            transportDates,
            selectedHotels,
            hotelDates,
            total: invoice.selling_price || invoice.total_amount,
          }}
          invoiceNumber={invoice.invoice_number}
        />
      </div>
    </div>
  );
}
