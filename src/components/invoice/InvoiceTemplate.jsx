import React from "react";
import { format, parseISO, isValid } from "date-fns";

export default function InvoiceTemplate({ invoiceData, invoiceNumber }) {
  const {
    customerInfo,
    selectedAttractions,
    attractionDates,
    attractionTimes,
    attractionQuantities,
    selectedSicTransports, // Destructured SIC data
    sicTransportQuantities, // Destructured SIC quantities
    sicTransportDates, // ADDED: Destructured SIC dates
    selectedTransportation,
    transportDates,
    selectedHotels,
    hotelDates,
    total,
  } = invoiceData;

  const formatDate = (dateString) => {
    if (!dateString) return null;
    try {
      const date =
        typeof dateString === "string"
          ? parseISO(dateString)
          : new Date(dateString);
      return isValid(date) ? format(date, "MMM d, yyyy") : null;
    } catch (e) {
      return null;
    }
  };

  // Sort attractions by booking date
  const sortedAttractions =
    selectedAttractions && Object.keys(selectedAttractions).length > 0
      ? Object.entries(selectedAttractions).sort(([idA], [idB]) => {
          const dateA = attractionDates[idA];
          const dateB = attractionDates[idB];
          if (!dateA && !dateB) return 0;
          if (!dateA) return 1;
          if (!dateB) return -1;
          return new Date(dateA) - new Date(dateB);
        })
      : [];

  return (
    <div className="bg-white p-8 max-w-4xl mx-auto" id="invoice-template">
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #invoice-template, #invoice-template * {
            visibility: visible;
          }
          #invoice-template {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>

      <div className="border-b-4 border-blue-600 pb-6 mb-6">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-4">
            <img
              src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/68fc9498749965b6d9de5a72/877fb554b_WhatsAppImage2025-10-25at44624PM.jpg"
              alt="Go Dubai Online Logo"
              className="h-16 object-contain"
            />
            <div>
              <h1 className="text-4xl font-bold text-blue-600">
                Purchase order
              </h1>
              <p className="text-gray-600 mt-2">Invoice Management</p>
            </div>
          </div>
          <div className="text-right">
            <h2 className="text-2xl font-bold text-gray-800">Purchase order</h2>
            <p className="text-sm text-gray-600 mt-1">
              Date: {format(new Date(), "MMMM d, yyyy")}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-8 mb-8">
        <div>
          <h3 className="font-bold text-gray-700 mb-3 text-sm uppercase">
            Bill To:
          </h3>
          <p className="font-semibold text-lg">
            {customerInfo.customer_name || "N/A"}
          </p>
          {customerInfo.customer_phone && (
            <p className="text-gray-600">{customerInfo.customer_phone}</p>
          )}
          {customerInfo.number_of_adults !== undefined &&
            customerInfo.number_of_adults > 0 && (
              <p className="text-gray-600 text-sm mt-2">
                Adults: {customerInfo.number_of_adults || 0}
              </p>
            )}
          {customerInfo.number_of_children !== undefined &&
            customerInfo.number_of_children > 0 && (
              <p className="text-gray-600 text-sm">
                Children: {customerInfo.number_of_children || 0}
              </p>
            )}
        </div>
        <div className="text-right">
          <div className="mb-3">
            <p className="text-sm text-gray-600">Invoice Number</p>
            <p className="font-bold text-lg">{invoiceNumber || "N/A"}</p>
          </div>
          {customerInfo.start_tour_date && (
            <div className="mb-2">
              <p className="text-sm text-gray-600">Tour Start</p>
              <p className="font-semibold">
                {formatDate(customerInfo.start_tour_date) || "N/A"}
              </p>
            </div>
          )}
          {customerInfo.end_tour_date && (
            <div>
              <p className="text-sm text-gray-600">Tour End</p>
              <p className="font-semibold">
                {formatDate(customerInfo.end_tour_date) || "N/A"}
              </p>
            </div>
          )}
        </div>
      </div>

      {sortedAttractions.length > 0 && (
        <div className="mb-8">
          <h3 className="font-bold text-gray-800 mb-4 text-lg">
            Attractions (Day-wise Itinerary)
          </h3>
          <table className="w-full">
            <thead className="bg-blue-50">
              <tr>
                <th className="text-left p-3 text-sm font-semibold text-gray-700">
                  Day & Time
                </th>
                <th className="text-left p-3 text-sm font-semibold text-gray-700">
                  Description
                </th>
                <th className="text-center p-3 text-sm font-semibold text-gray-700">
                  Adults
                </th>
                <th className="text-center p-3 text-sm font-semibold text-gray-700">
                  Children
                </th>
                <th className="text-right p-3 text-sm font-semibold text-gray-700">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedAttractions.map(([id, item]) => {
                const qtys = attractionQuantities[id] || {
                  adults: 0,
                  children: 0,
                };
                const adultPrice = parseFloat(item.adult_price) || 0;
                const childPrice = parseFloat(item.child_price) || 0;
                const adultTotal = adultPrice * (qtys.adults || 0);
                const childTotal = childPrice * (qtys.children || 0);
                const totalCost = adultTotal + childTotal;
                const date = attractionDates[id];
                const time = attractionTimes[id];
                return (
                  <tr key={id} className="border-b border-gray-200">
                    <td className="p-3 text-sm">
                      {date && (
                        <div className="font-semibold">
                          {formatDate(date) || date}
                        </div>
                      )}
                      {time && (
                        <div className="text-xs text-gray-600">{time}</div>
                      )}
                      {!date && !time && (
                        <span className="text-gray-400">TBD</span>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="font-semibold">{item.name || "N/A"}</div>
                      {(qtys.adults || 0) > 0 && (
                        <div className="text-xs text-gray-600">
                          Adult: AED {adultPrice.toFixed(2)}
                        </div>
                      )}
                      {(qtys.children || 0) > 0 && (
                        <div className="text-xs text-gray-600">
                          Child: AED {childPrice.toFixed(2)}
                        </div>
                      )}
                    </td>
                    <td className="text-center p-3">{qtys.adults || 0}</td>
                    <td className="text-center p-3">{qtys.children || 0}</td>
                    <td className="text-right p-3 font-semibold">
                      AED {totalCost.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* SIC Transportation Section (UPDATED WITH DATE) */}
      {selectedSicTransports &&
        Object.keys(selectedSicTransports).length > 0 && (
          <div className="mb-8">
            <h3 className="font-bold text-gray-800 mb-4 text-lg">
              SIC Transportation (Seat-in-Coach)
            </h3>
            <table className="w-full">
              <thead className="bg-blue-50">
                <tr>
                  <th className="text-left p-3 text-sm font-semibold text-gray-700">
                    Date
                  </th>
                  <th className="text-left p-3 text-sm font-semibold text-gray-700">
                    Place Name
                  </th>
                  <th className="text-center p-3 text-sm font-semibold text-gray-700">
                    Adults
                  </th>
                  <th className="text-center p-3 text-sm font-semibold text-gray-700">
                    Children
                  </th>
                  <th className="text-right p-3 text-sm font-semibold text-gray-700">
                    Price Info
                  </th>
                  <th className="text-right p-3 text-sm font-semibold text-gray-700">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(selectedSicTransports).map(([id, item]) => {
                  const qtys = sicTransportQuantities[id] || {
                    adults: 0,
                    children: 0,
                  };
                  const adultPrice = parseFloat(item.adult_price) || 0;
                  const childPrice = parseFloat(item.child_price) || 0;
                  const adultTotal = adultPrice * (qtys.adults || 0);
                  const childTotal = childPrice * (qtys.children || 0);
                  const rowTotal = adultTotal + childTotal;

                  // Retrieve the date for the current SIC item
                  const date = sicTransportDates ? sicTransportDates[id] : null;

                  return (
                    <tr key={id} className="border-b border-gray-200">
                      <td className="p-3 text-sm">
                        {date ? (
                          <div className="font-semibold">
                            {formatDate(date) || date}
                          </div>
                        ) : (
                          <span className="text-gray-400">TBD</span>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="font-semibold">
                          {item.place_name || "N/A"}
                        </div>
                      </td>
                      <td className="text-center p-3">{qtys.adults}</td>
                      <td className="text-center p-3">{qtys.children}</td>
                      <td className="text-right p-3 text-xs text-gray-600">
                        Ad: {adultPrice.toFixed(2)} / Ch:{" "}
                        {childPrice.toFixed(2)}
                      </td>
                      <td className="text-right p-3 font-semibold">
                        AED {rowTotal.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      {selectedHotels && Object.keys(selectedHotels).length > 0 && (
        <div className="mb-8">
          <h3 className="font-bold text-gray-800 mb-4 text-lg">Hotels</h3>
          <table className="w-full">
            <thead className="bg-blue-50">
              <tr>
                <th className="text-left p-3 text-sm font-semibold text-gray-700">
                  Hotel Name
                </th>
                <th className="text-center p-3 text-sm font-semibold text-gray-700">
                  Check-in
                </th>
                <th className="text-center p-3 text-sm font-semibold text-gray-700">
                  Check-out
                </th>
                <th className="text-center p-3 text-sm font-semibold text-gray-700">
                  Nights
                </th>
                <th className="text-right p-3 text-sm font-semibold text-gray-700">
                  Price/Night
                </th>
                <th className="text-right p-3 text-sm font-semibold text-gray-700">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(selectedHotels).map(([id, item]) => {
                const dates = hotelDates[id] || {};
                const pricePerNight = parseFloat(item.price_per_night) || 0;
                const nights = item.nights || 0;
                return (
                  <tr key={id} className="border-b border-gray-200">
                    <td className="p-3">{item.name || "N/A"}</td>
                    <td className="text-center p-3 text-sm">
                      {formatDate(dates.check_in) || "-"}
                    </td>
                    <td className="text-center p-3 text-sm">
                      {formatDate(dates.check_out) || "-"}
                    </td>
                    <td className="text-center p-3">{nights}</td>
                    <td className="text-right p-3">
                      AED {pricePerNight.toFixed(2)}
                    </td>
                    <td className="text-right p-3 font-semibold">
                      AED {(pricePerNight * nights).toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selectedTransportation &&
        Object.keys(selectedTransportation).length > 0 && (
          <div className="mb-8">
            <h3 className="font-bold text-gray-800 mb-4 text-lg">
              Transportation
            </h3>
            <table className="w-full">
              <thead className="bg-blue-50">
                <tr>
                  <th className="text-left p-3 text-sm font-semibold text-gray-700">
                    Type
                  </th>
                  <th className="text-left p-3 text-sm font-semibold text-gray-700">
                    Description
                  </th>
                  <th className="text-left p-3 text-sm font-semibold text-gray-700">
                    Dates
                  </th>
                  <th className="text-center p-3 text-sm font-semibold text-gray-700">
                    Days
                  </th>
                  <th className="text-right p-3 text-sm font-semibold text-gray-700">
                    Price/Day
                  </th>
                  <th className="text-right p-3 text-sm font-semibold text-gray-700">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(selectedTransportation).map(([id, item]) => {
                  const dates = transportDates[id] || [];
                  const validDates = Array.isArray(dates)
                    ? dates.filter((d) => d && d !== "")
                    : [];
                  const daysCount = validDates.length;
                  const price = parseFloat(item.price) || 0;
                  const total = price * daysCount;

                  return (
                    <tr key={id} className="border-b border-gray-200">
                      <td className="p-3">
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
                          {item.type || "N/A"}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="font-semibold">
                          {item.name || "N/A"}
                        </div>
                        {item.seater && (
                          <div className="text-xs text-blue-600 font-semibold">
                            {item.seater} Seater
                          </div>
                        )}
                      </td>
                      <td className="p-3">
                        {validDates.length > 0 ? (
                          <div className="space-y-1">
                            {validDates.map((date, idx) => {
                              const formattedDate = formatDate(date);
                              return (
                                <div key={idx} className="text-sm">
                                  {formattedDate || date}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <span className="text-gray-400">
                            No dates selected
                          </span>
                        )}
                      </td>
                      <td className="text-center p-3 font-semibold">
                        {daysCount}
                      </td>
                      <td className="text-right p-3">AED {price.toFixed(2)}</td>
                      <td className="text-right p-3 font-semibold">
                        AED {total.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      {customerInfo.visa_required && (
        <div className="mb-8">
          <h3 className="font-bold text-gray-800 mb-4 text-lg">
            Visa Services
          </h3>
          <table className="w-full">
            <thead className="bg-blue-50">
              <tr>
                <th className="text-left p-3 text-sm font-semibold text-gray-700">
                  Description
                </th>
                <th className="text-center p-3 text-sm font-semibold text-gray-700">
                  Duration
                </th>
                <th className="text-center p-3 text-sm font-semibold text-gray-700">
                  Quantity
                </th>
                <th className="text-right p-3 text-sm font-semibold text-gray-700">
                  Price
                </th>
                <th className="text-right p-3 text-sm font-semibold text-gray-700">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {customerInfo.visa_adult_count > 0 && (
                <tr className="border-b border-gray-200">
                  <td className="p-3">Visa - Adult (18+ years)</td>
                  <td className="text-center p-3">
                    {customerInfo.visa_duration}
                  </td>
                  <td className="text-center p-3">
                    {customerInfo.visa_adult_count}
                  </td>
                  <td className="text-right p-3">
                    AED {(customerInfo.visa_adult_price || 0).toFixed(2)}
                  </td>
                  <td className="text-right p-3 font-semibold">
                    AED{" "}
                    {(
                      (customerInfo.visa_adult_count || 0) *
                      (customerInfo.visa_adult_price || 0)
                    ).toFixed(2)}
                  </td>
                </tr>
              )}
              {customerInfo.visa_child_count > 0 && (
                <tr className="border-b border-gray-200">
                  <td className="p-3">Visa - Child (Below 18 years)</td>
                  <td className="text-center p-3">
                    {customerInfo.visa_duration}
                  </td>
                  <td className="text-center p-3">
                    {customerInfo.visa_child_count}
                  </td>
                  <td className="text-right p-3">
                    AED {(customerInfo.visa_child_price || 0).toFixed(2)}
                  </td>
                  <td className="text-right p-3 font-semibold">
                    AED{" "}
                    {(
                      (customerInfo.visa_child_count || 0) *
                      (customerInfo.visa_child_price || 0)
                    ).toFixed(2)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {customerInfo.notes && (
        <div className="mb-8 p-4 bg-gray-50 rounded">
          <h3 className="font-bold text-gray-700 mb-2">Additional Notes:</h3>
          <p className="text-gray-600">{customerInfo.notes}</p>
        </div>
      )}

      <div className="border-t-2 border-gray-300 pt-4">
        <div className="flex justify-end">
          <div className="w-64">
            <div className="flex justify-between mb-2">
              <span className="text-gray-600">Subtotal:</span>
              <span className="font-semibold">
                AED {(total || 0).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t-2 border-blue-600">
              <span className="font-bold text-lg">Total Amount:</span>
              <span className="font-bold text-2xl text-blue-600">
                AED {(total || 0).toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-12 pt-6 border-t border-gray-300 text-center text-gray-600 text-sm">
        <p>Thank you for booking with Purchase order!</p>
        <p className="mt-2">
          For any queries, please contact us at support@purchaseorder.com
        </p>
      </div>
    </div>
  );
}
