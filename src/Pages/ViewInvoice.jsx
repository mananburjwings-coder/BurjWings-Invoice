import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, Send } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format, differenceInDays } from "date-fns";
import InvoiceTemplate from "../Components/invoice/InvoiceTemplate";

export default function ViewInvoice() {
  const navigate = useNavigate();
  const urlParams = new URLSearchParams(window.location.search);
  const invoiceId = urlParams.get("id");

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

    try {
      // Build attractions section
      let attractionsHtml = "";
      if (
        invoice.selected_attractions &&
        invoice.selected_attractions.length > 0
      ) {
        attractionsHtml =
          '<h3 style="color: #1e40af; margin-top: 20px; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px;">Attractions</h3><table style="width: 100%; border-collapse: collapse; margin-top: 10px;"><tr style="background-color: #f9fafb;"><th style="padding: 10px; text-align: left; border-bottom: 1px solid #e5e7eb;">Description</th><th style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;">Date & Time</th><th style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;">Qty</th><th style="padding: 10px; text-align: right; border-bottom: 1px solid #e5e7eb;">Amount</th></tr>';

        invoice.selected_attractions.forEach((a) => {
          const bookingDate = a.booking_date
            ? format(new Date(a.booking_date), "MMM d, yyyy")
            : "TBD";
          const bookingTime = a.booking_time || "TBD";
          const adultTotal = (a.adult_price || 0) * (a.adult_quantity || 0);
          const childTotal = (a.child_price || 0) * (a.child_quantity || 0);
          const total = adultTotal + childTotal;

          attractionsHtml += `<tr><td style="padding: 10px; border-bottom: 1px solid #e5e7eb;"><strong>${a.name}</strong><br><span style="font-size: 12px; color: #6b7280;">${a.adult_quantity > 0 ? `Adults: ${a.adult_quantity}` : ""}${a.adult_quantity > 0 && a.child_quantity > 0 ? ", " : ""}${a.child_quantity > 0 ? `Children: ${a.child_quantity}` : ""}</span></td><td style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;"><span style="font-size: 13px;">${bookingDate}<br>${bookingTime}</span></td><td style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;">${(a.adult_quantity || 0) + (a.child_quantity || 0)}</td><td style="padding: 10px; text-align: right; border-bottom: 1px solid #e5e7eb; font-weight: 600;">AED ${total.toFixed(2)}</td></tr>`;
        });
        attractionsHtml += "</table>";
      }

      // Build hotels section
      let hotelsHtml = "";
      if (invoice.selected_hotels && invoice.selected_hotels.length > 0) {
        hotelsHtml =
          '<h3 style="color: #1e40af; margin-top: 20px; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px;">Hotels</h3><table style="width: 100%; border-collapse: collapse; margin-top: 10px;"><tr style="background-color: #f9fafb;"><th style="padding: 10px; text-align: left; border-bottom: 1px solid #e5e7eb;">Hotel</th><th style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;">Check-in</th><th style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;">Check-out</th><th style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;">Nights</th><th style="padding: 10px; text-align: right; border-bottom: 1px solid #e5e7eb;">Amount</th></tr>';

        invoice.selected_hotels.forEach((h) => {
          const checkIn = h.check_in_date
            ? format(new Date(h.check_in_date), "MMM d, yyyy")
            : "TBD";
          const checkOut = h.check_out_date
            ? format(new Date(h.check_out_date), "MMM d, yyyy")
            : "TBD";
          const nights = h.nights || 0;
          const total =
            (h.price_per_night || 0) * (h.number_of_rooms || 1) * nights +
            (h.extra_bed_charge || 0) * (h.number_of_extra_beds || 0) * nights;

          hotelsHtml += `<tr><td style="padding: 10px; border-bottom: 1px solid #e5e7eb;"><strong>${h.name}</strong><br><span style="font-size: 12px; color: #6b7280;">${h.number_of_rooms || 1} room(s)${(h.number_of_extra_beds || 0) > 0 ? `, ${h.number_of_extra_beds} extra bed(s)` : ""}</span></td><td style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;">${checkIn}</td><td style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;">${checkOut}</td><td style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;">${nights}</td><td style="padding: 10px; text-align: right; border-bottom: 1px solid #e5e7eb; font-weight: 600;">AED ${total.toFixed(2)}</td></tr>`;
        });
        hotelsHtml += "</table>";
      }

      // Build transportation section
      let transportHtml = "";
      if (
        invoice.selected_transportation &&
        invoice.selected_transportation.length > 0
      ) {
        transportHtml =
          '<h3 style="color: #1e40af; margin-top: 20px; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px;">Transportation</h3><table style="width: 100%; border-collapse: collapse; margin-top: 10px;"><tr style="background-color: #f9fafb;"><th style="padding: 10px; text-align: left; border-bottom: 1px solid #e5e7eb;">Service</th><th style="padding: 10px; text-align: left; border-bottom: 1px solid #e5e7eb;">Dates</th><th style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;">Days</th><th style="padding: 10px; text-align: right; border-bottom: 1px solid #e5e7eb;">Amount</th></tr>';

        invoice.selected_transportation.forEach((t) => {
          const dates = t.transport_dates || [];
          const daysCount = dates.length || 0;
          const total = (t.price || 0) * daysCount;
          const datesStr = dates
            .map((d) => format(new Date(d), "MMM d"))
            .join(", ");
          const seaterInfo = t.seater
            ? `<br><span style="font-size: 12px; color: #2563eb; font-weight: 600;">${t.seater} Seater</span>`
            : "";

          transportHtml += `<tr><td style="padding: 10px; border-bottom: 1px solid #e5e7eb;"><strong>${t.name}</strong>${seaterInfo}</td><td style="padding: 10px; border-bottom: 1px solid #e5e7eb;"><span style="font-size: 12px;">${datesStr || "TBD"}</span></td><td style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;">${daysCount}</td><td style="padding: 10px; text-align: right; border-bottom: 1px solid #e5e7eb; font-weight: 600;">AED ${total.toFixed(2)}</td></tr>`;
        });
        transportHtml += "</table>";
      }

      // Build visa section
      let visaHtml = "";
      if (invoice.visa_required) {
        visaHtml =
          '<h3 style="color: #1e40af; margin-top: 20px; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px;">Visa Services</h3><table style="width: 100%; border-collapse: collapse; margin-top: 10px;"><tr style="background-color: #f9fafb;"><th style="padding: 10px; text-align: left; border-bottom: 1px solid #e5e7eb;">Description</th><th style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;">Duration</th><th style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;">Quantity</th><th style="padding: 10px; text-align: right; border-bottom: 1px solid #e5e7eb;">Amount</th></tr>';

        if (invoice.visa_adult_count > 0) {
          visaHtml += `<tr><td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">Visa - Adult</td><td style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;">${invoice.visa_duration}</td><td style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;">${invoice.visa_adult_count}</td><td style="padding: 10px; text-align: right; border-bottom: 1px solid #e5e7eb; font-weight: 600;">AED ${((invoice.visa_adult_count || 0) * (invoice.visa_adult_price || 0)).toFixed(2)}</td></tr>`;
        }
        if (invoice.visa_child_count > 0) {
          visaHtml += `<tr><td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">Visa - Child</td><td style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;">${invoice.visa_duration}</td><td style="padding: 10px; text-align: center; border-bottom: 1px solid #e5e7eb;">${invoice.visa_child_count}</td><td style="padding: 10px; text-align: right; border-bottom: 1px solid #e5e7eb; font-weight: 600;">AED ${((invoice.visa_child_count || 0) * (invoice.visa_child_price || 0)).toFixed(2)}</td></tr>`;
        }
        visaHtml += "</table>";
      }

      // Complete HTML email
      const htmlBody = `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; padding: 20px; background-color: #f9fafb;">
  <div style="max-width: 700px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
    <div style="text-align: center; border-bottom: 3px solid #2563eb; padding-bottom: 20px; margin-bottom: 30px;">
      <img src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68fc9498749965b6d9de5a72/877fb554b_WhatsAppImage2025-10-25at44624PM.jpg" alt="Logo" style="height: 60px; margin-bottom: 10px;">
      <h1 style="color: #2563eb; margin: 10px 0; font-size: 28px;">InvoiceBook</h1>
      <p style="color: #6b7280; margin: 0;">Invoice Management</p>
    </div>

    <div style="background-color: #eff6ff; padding: 15px; border-radius: 6px; margin-bottom: 20px;">
      <h2 style="color: #1e40af; margin: 0 0 10px 0; font-size: 20px;">INVOICE</h2>
      <p style="margin: 5px 0;"><strong>Invoice Number:</strong> ${invoice.invoice_number}</p>
      <p style="margin: 5px 0;"><strong>Date:</strong> ${format(new Date(invoice.created_date), "MMMM d, yyyy")}</p>
    </div>

    <div style="margin-bottom: 25px;">
      <h3 style="color: #1e40af; margin-bottom: 10px;">Customer Information</h3>
      <p style="margin: 5px 0;"><strong>Name:</strong> ${invoice.customer_name}</p>
      ${invoice.customer_phone ? `<p style="margin: 5px 0;"><strong>Phone:</strong> ${invoice.customer_phone}</p>` : ""}
      ${invoice.start_tour_date ? `<p style="margin: 5px 0;"><strong>Tour:</strong> ${format(new Date(invoice.start_tour_date), "MMM d, yyyy")} - ${invoice.end_tour_date ? format(new Date(invoice.end_tour_date), "MMM d, yyyy") : "TBD"}</p>` : ""}
      <p style="margin: 5px 0;"><strong>Travelers:</strong> ${invoice.number_of_adults || 0} Adult(s), ${invoice.number_of_children || 0} Child(ren)</p>
    </div>

    ${attractionsHtml}
    ${hotelsHtml}
    ${transportHtml}
    ${visaHtml}

    ${invoice.notes ? `<div style="margin-top: 20px; padding: 15px; background-color: #f9fafb; border-radius: 6px;"><h3 style="color: #1e40af; margin: 0 0 10px 0;">Notes</h3><p style="margin: 0; color: #6b7280;">${invoice.notes}</p></div>` : ""}

    <div style="margin-top: 30px; padding-top: 20px; border-top: 3px solid #2563eb; text-align: right;">
      <p style="font-size: 24px; font-weight: bold; color: #2563eb; margin: 0;">TOTAL: AED ${(invoice.total_amount || 0).toFixed(2)}</p>
    </div>

    <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center; color: #6b7280; font-size: 13px;">
      <p>Thank you for choosing InvoiceBook!</p>
      <p style="margin-top: 10px;">For queries, contact: support@invoicebook.com</p>
    </div>
  </div>
</body>
</html>
      `;

      await base44.integrations.Core.SendEmail({
        from_name: "InvoiceBook",
        to: "manan.burjwings@gmail.com",
        subject: `Invoice ${invoice.invoice_number} - ${invoice.customer_name} - AED ${(invoice.total_amount || 0).toFixed(2)}`,
        body: htmlBody,
      });

      alert("Invoice sent successfully to manan.burjwings@gmail.com!");
    } catch (error) {
      console.error("Error sending email:", error);
      alert("Failed to send email. Please try again.");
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

  const selectedTransportation = {};
  const transportDates = {};
  (invoice.selected_transportation || []).forEach((trans) => {
    selectedTransportation[trans.id] = trans;
    // Get the transport_dates array from the saved invoice data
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
              className="bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600"
            >
              <Send className="w-4 h-4 mr-2" />
              Send Email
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
            selectedTransportation,
            transportDates,
            selectedHotels,
            hotelDates,
            total: invoice.total_amount,
          }}
          invoiceNumber={invoice.invoice_number}
        />
      </div>
    </div>
  );
}
