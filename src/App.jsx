import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Layout from "./Layout";

// Import your Pages
import Dashboard from "./Pages/Dashboard";
import BranchLogin from "./Pages/BranchLogin";
import Attractions from "./Pages/Attractions";
import Hotels from "./Pages/Hotels";
import Transportation from "./Pages/Transportation";
import CreateInvoice from "./Pages/CreateInvoice";
import EditInvoice from "./Pages/EditInvoice";
import ViewInvoice from "./Pages/ViewInvoice";
import VisaRates from "./Pages/VisaRates";
import ReceiptBook from "./Pages/ReceiptBook";
import CashBook from "./Pages/CashBook";
import ProfitBook from "./Pages/ProfitBook";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* 1. Public Route */}
          <Route path="/login" element={<BranchLogin />} />

          {/* 2. Protected Routes (Wrapped in Layout) */}
          <Route element={<Layout />}>
            {/* Redirect root to dashboard */}
            <Route index element={<Navigate to="/dashboard" replace />} />
            
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="attractions" element={<Attractions />} />
            <Route path="hotels" element={<Hotels />} />
            <Route path="transportation" element={<Transportation />} />
            <Route path="create-invoice" element={<CreateInvoice />} />
            <Route path="edit-invoice" element={<EditInvoice />} />
            <Route path="view-invoice" element={<ViewInvoice />} />
            <Route path="visa-rates" element={<VisaRates />} />
            <Route path="receipt-book" element={<ReceiptBook />} />
            <Route path="cash-book" element={<CashBook />} />
            <Route path="profit-book" element={<ProfitBook />} />
          </Route>

          {/* 3. Fallback Route */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;