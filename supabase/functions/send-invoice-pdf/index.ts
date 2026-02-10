import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function bufferToBase64(buffer: ArrayBuffer) {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { invoiceId } = await req.json();
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // Fetch invoice data
    const { data: inv, error } = await supabase.from("invoices").select("*").eq("id", invoiceId).single();
    if (error || !inv) throw new Error("Invoice not found");

    const fAmt = (amt: any) => Number(amt || 0).toFixed(2);
    const formatDate = (d: any) => d ? new Date(d).toLocaleDateString("en-US", { month: 'short', day: 'numeric', year: 'numeric' }) : "N/A";

    // Replicating frontend sorting for Attractions
    const sortedAttractions = (inv.selected_attractions || []).sort((a: any, b: any) => {
      if (!a.booking_date && !b.booking_date) return 0;
      if (!a.booking_date) return 1;
      if (!b.booking_date) return -1;
      return new Date(a.booking_date).getTime() - new Date(b.booking_date).getTime();
    });

    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <script src="https://cdn.tailwindcss.com"></script>
      <style>
        body { font-family: sans-serif; -webkit-print-color-adjust: exact; }
        .bg-blue-50 { background-color: #eff6ff !important; }
        .text-blue-600 { color: #2563eb !important; }
        .border-blue-600 { border-color: #2563eb !important; }
        table { width: 100%; border-collapse: collapse; }
        th { background-color: #eff6ff !important; }
        /* Fix for page breaking issues */
        .section-block { page-break-inside: avoid; break-inside: avoid; }
      </style>
    </head>
    <body class="p-8 bg-white">
      <div class="max-w-4xl mx-auto">
        <div class="border-b-4 border-blue-600 pb-6 mb-6 flex justify-between items-start">
          <div class="flex items-center gap-4">
            <img src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68fc9498749965b6d9de5a72/877fb554b_WhatsAppImage2025-10-25at44624PM.jpg" class="h-16" />
            <div>
              <h1 class="text-4xl font-bold text-blue-600">Purchase order</h1>
              <p class="text-gray-600 mt-2">Invoice Management</p>
            </div>
          </div>
          <div class="text-right">
            <h2 class="text-2xl font-bold text-gray-800">Purchase order</h2>
            <p class="text-sm text-gray-600 mt-1">Date: ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-8 mb-8">
          <div>
            <h3 class="font-bold text-gray-700 mb-3 text-sm uppercase">Bill To:</h3>
            <p class="font-semibold text-lg">${inv.customer_name || "N/A"}</p>
            <p class="text-gray-600">${inv.customer_phone || ""}</p>
            <p class="text-gray-600 text-sm mt-2">
              Adults: ${inv.number_of_adults || 0} | Children: ${inv.number_of_children || 0}
            </p>
          </div>
          <div class="text-right">
            <div class="mb-3">
              <p class="text-sm text-gray-600">Invoice Number</p>
              <p class="font-bold text-lg">${inv.invoice_number || "N/A"}</p>
            </div>
            ${inv.start_tour_date ? `<p class="text-sm text-gray-600">Tour: ${formatDate(inv.start_tour_date)} - ${formatDate(inv.end_tour_date)}</p>` : ''}
          </div>
        </div>

        ${sortedAttractions.length ? `
        <div class="mb-8 section-block">
          <h3 class="font-bold text-gray-800 mb-4 text-lg">Attractions (Day-wise Itinerary)</h3>
          <table class="text-sm">
            <thead>
              <tr class="border-b text-left">
                <th class="p-3">Day & Time</th>
                <th class="p-3">Description</th>
                <th class="p-3 text-center">Qty</th>
                <th class="p-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              ${sortedAttractions.map((a: any) => `
                <tr class="border-b border-gray-200">
                  <td class="p-3">
                    <div class="font-semibold">${formatDate(a.booking_date)}</div>
                    <div class="text-xs text-gray-500">${a.booking_time || ''}</div>
                  </td>
                  <td class="p-3">
                    <div class="font-semibold">${a.name}</div>
                    <div class="text-xs text-gray-500">Ad: AED ${fAmt(a.adult_price)} | Ch: AED ${fAmt(a.child_price)}</div>
                  </td>
                  <td class="p-3 text-center">${a.adult_quantity}A, ${a.child_quantity}C</td>
                  <td class="p-3 text-right font-semibold">AED ${fAmt((a.adult_price * a.adult_quantity) + (a.child_price * a.child_quantity))}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>` : ''}

        ${inv.selected_sic_transports?.length ? `
        <div class="mb-8 section-block">
          <h3 class="font-bold text-gray-800 mb-4 text-lg">SIC Transportation (Seat-in-Coach)</h3>
          <table class="text-sm">
            <thead>
              <tr class="border-b text-left">
                <th class="p-3">Place Name</th>
                <th class="p-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              ${inv.selected_sic_transports.map((s: any) => `
                <tr class="border-b border-gray-200">
                  <td class="p-3 font-semibold">${s.place_name}</td>
                  <td class="p-3 text-right font-semibold">AED ${fAmt((s.adult_price * (inv.number_of_adults || 1)) + (s.child_price * (inv.number_of_children || 0)))}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>` : ''}

        ${inv.selected_hotels?.length ? `
        <div class="mb-8 section-block">
          <h3 class="font-bold text-gray-800 mb-4 text-lg">Hotels</h3>
          <table class="text-sm">
            <thead>
              <tr class="border-b text-left">
                <th class="p-3">Hotel Name</th>
                <th class="p-3 text-center">Nights/Rooms</th>
                <th class="p-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              ${inv.selected_hotels.map((h: any) => `
                <tr class="border-b border-gray-200">
                  <td class="p-3">
                    <div class="font-semibold">${h.name}</div>
                    <div class="text-xs text-gray-500">${formatDate(h.check_in_date)} - ${formatDate(h.check_out_date)}</div>
                  </td>
                  <td class="p-3 text-center">${h.nights}N / ${h.number_of_rooms || 1}R</td>
                  <td class="p-3 text-right font-semibold">AED ${fAmt(h.price_per_night * h.nights * (h.number_of_rooms || 1))}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>` : ''}

        ${inv.selected_transportation?.length ? `
        <div class="mb-8 section-block">
          <h3 class="font-bold text-gray-800 mb-4 text-lg">Private Transportation</h3>
          <table class="text-sm">
            <thead>
              <tr class="border-b text-left">
                <th class="p-3">Vehicle Details</th>
                <th class="p-3 text-center">Days</th>
                <th class="p-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              ${inv.selected_transportation.map((t: any) => `
                <tr class="border-b border-gray-200">
                  <td class="p-3">
                    <div class="font-semibold">${t.name} (${t.type})</div>
                    <div class="text-xs text-blue-600 font-bold">${t.seater} Seater</div>
                  </td>
                  <td class="p-3 text-center">${t.transport_dates?.length || 1}</td>
                  <td class="p-3 text-right font-semibold">AED ${fAmt(t.price * (t.transport_dates?.length || 1))}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>` : ''}

        ${inv.visa_required ? `
        <div class="mb-8 section-block">
          <h3 class="font-bold text-gray-800 mb-4 text-lg">Visa Services</h3>
          <table class="text-sm">
            <tr class="bg-blue-50 border-b">
              <td class="p-3 font-semibold">${inv.visa_duration} Visa (${inv.visa_adult_count} Pax)</td>
              <td class="p-3 text-right font-bold text-blue-600">AED ${fAmt(inv.visa_total_amount)}</td>
            </tr>
          </table>
        </div>` : ''}

        <div class="flex justify-end mt-12 section-block">
          <div class="w-72 border-t-2 border-blue-600 pt-4">
            <div class="flex justify-between items-center">
              <span class="font-bold text-lg text-gray-700">Total Amount:</span>
              <span class="font-bold text-3xl text-blue-600">AED ${fAmt(inv.selling_price || inv.total_amount)}</span>
            </div>
          </div>
        </div>

        <div class="mt-20 text-center text-gray-500 text-xs border-t pt-6 section-block">
          <p>Thank you for booking with Purchase order!</p>
          <p class="mt-2 text-blue-600">support@purchaseorder.com</p>
        </div>
      </div>
    </body>
    </html>`;

    // 1. Generate PDF via Chrome Browserless
    const browserlessRes = await fetch(`https://chrome.browserless.io/pdf?token=${Deno.env.get("BROWSERLESS_API_KEY")}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        html: htmlContent, 
        options: { 
          format: "A4", 
          printBackground: true,
          margin: { top: '20px', bottom: '20px' } 
        } 
      }),
    });

    if (!browserlessRes.ok) throw new Error("PDF generation failed");
    const pdfBase64 = bufferToBase64(await browserlessRes.arrayBuffer());

    // 2. Send via Resend
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { 
        Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`, 
        "Content-Type": "application/json" 
      },
      body: JSON.stringify({
        from: "Purchase order <onboarding@resend.dev>",
        to: "manan.burjwings@gmail.com",
        subject: `Invoice: ${inv.invoice_number} - ${inv.customer_name}`,
        html: `<p>Please find the attached detailed invoice for ${inv.customer_name}.</p>`,
        attachments: [{ filename: `Invoice_${inv.invoice_number}.pdf`, content: pdfBase64 }],
      }),
    });

    return new Response(JSON.stringify({ success: true }), { 
      headers: { ...corsHeaders, "Content-Type": "application/json" } 
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { 
      status: 400, 
      headers: { ...corsHeaders, "Content-Type": "application/json" } 
    });
  }
});