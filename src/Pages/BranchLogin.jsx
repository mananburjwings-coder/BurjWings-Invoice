import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Eye, EyeOff, Building2, Loader2 } from "lucide-react"; // Added Loader2
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom"; // Use navigate for smoother routing

export default function BranchLogin() {
  const navigate = useNavigate(); // Initialize navigation
  const [branch, setBranch] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const allowedCredentials = {
    "annum.burjwings@gmail.com": ["@BurjWings@#0110"],
    "richha.burjwings@gmail.com": ["@BurjWings@#0110"],
    "manan.burjwings@gmail.com": ["@BurjWings@#0110"],
    "godubaionline01@gmail.com": ["@BurjWings@#0110"],
    "vikram.burjwings@gmail.com": ["@BurjWings@#0110"],
    "nikunj.burjwings@gmail.com": ["@BurjWings@#0110"],
    
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!branch || !email || !password) {
      setError("Please fill in all fields");
      setLoading(false);
      return;
    }
setTimeout(() => {
  if (
    allowedCredentials[email] &&
    allowedCredentials[email].includes(password)
  ) {
    // DETERMINE ROLE
    // Admin: manangundarniya1110@gmail.com
    // Viewer: bsparmar1221@gmail.com
    const userRole =
      email === "manan.burjwings@gmail.com" 
        ? "admin"
        : "viewer";

    // Store session data
    localStorage.setItem("burjInvoice_loggedIn", "true");
    localStorage.setItem("burjInvoice_email", email);
    localStorage.setItem("burjInvoice_branch", branch);
    localStorage.setItem("burjInvoice_role", userRole); // <-- NEW: Store the role

    navigate("/dashboard");
  } else {
    setError("Invalid email or password");
    setLoading(false);
  }
}, 600);
    // Small timeout to simulate network request for better UX
    setTimeout(() => {
      if (
        allowedCredentials[email] &&
        allowedCredentials[email].includes(password)
      ) {
        // Store session data
        localStorage.setItem("burjInvoice_loggedIn", "true");
        localStorage.setItem("burjInvoice_email", email);
        localStorage.setItem("burjInvoice_branch", branch);

        // Use SPA navigation instead of hard reload
        navigate("/dashboard");
      } else {
        setError("Invalid email or password");
        setLoading(false);
      }
    }, 600);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        {/* Logo/Title Section */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-900 to-blue-700 rounded-2xl mb-4 shadow-lg"
          >
            <Building2 className="w-8 h-8 text-white" />
          </motion.div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2 font-display">
            Purchase order
          </h1>
          <p className="text-slate-600">Professional Invoicing Solution</p>
        </div>

        {/* Login Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="bg-white/80 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200 p-8"
        >
          <form onSubmit={handleLogin} className="space-y-6">
            {/* Branch Selection */}
            <div className="space-y-2">
              <Label htmlFor="branch" className="text-slate-700 font-medium">
                Select Branch
              </Label>
              <Select value={branch} onValueChange={setBranch}>
                <SelectTrigger className="h-12 border-slate-300 focus:border-blue-500 focus:ring-blue-500 bg-white">
                  <SelectValue placeholder="Choose your branch" />
                </SelectTrigger>
                {/* Change values from lowercase to exact Title Case strings */}
                {/* In your BranchLogin.jsx file, update the SelectItem values */}
                <SelectContent>
                  <SelectItem value="Surat Branch">Surat Branch</SelectItem>
                  <SelectItem value="Dubai Branch">Dubai Branch</SelectItem>
                  <SelectItem value="Mehsana Branch">Mehsana Branch</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Email Input */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-slate-700 font-medium">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 border-slate-300 focus:border-blue-500 focus:ring-blue-500 bg-white"
              />
            </div>

            {/* Password Input */}
            <div className="space-y-2">
              <Label
                htmlFor="password"
                size="sm"
                className="text-slate-700 font-medium"
              >
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 pr-12 border-slate-300 focus:border-blue-500 focus:ring-blue-500 bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm"
              >
                {error}
              </motion.div>
            )}

            {/* Login Button */}
            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-gradient-to-r from-blue-900 to-blue-700 hover:from-blue-800 hover:to-blue-600 text-white font-medium text-base shadow-lg hover:shadow-xl transition-all duration-300"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Logging in...
                </div>
              ) : (
                "Login"
              )}
            </Button>
          </form>
        </motion.div>

        <p className="text-center text-slate-500 text-sm mt-6">
          © {new Date().getFullYear()} Purchase order. All rights reserved.
        </p>
      </motion.div>
    </div>
  );
}
