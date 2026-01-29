import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { createPageUrl } from '@/utils';
import { Link } from 'react-router-dom';
import {
  FileText,
  DollarSign,
  TrendingUp,
  Clock,
  LogOut,
  Building2,
  AlertCircle
} from 'lucide-react';
import { motion } from 'framer-motion';

export default function Dashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [userBranch, setUserBranch] = useState('');

  useEffect(() => {
    // Check if user is logged in
    const isLoggedIn = localStorage.getItem('burjInvoice_loggedIn') === 'true';
    if (!isLoggedIn) {
      // Redirect to Home (auth gate) which will send to login
      window.location.href = createPageUrl('Home');
      return;
    }

    // User is authenticated, allow rendering
    setIsAuthenticated(true);

    // Get user info
    const email = localStorage.getItem('burjInvoice_email');
    const branch = localStorage.getItem('burjInvoice_branch');
    setUserEmail(email);
    setUserBranch(branch);
  }, []);

  // Fetch invoices for the branch
  const { data: invoices = [], isLoading: loadingInvoices } = useQuery({
    queryKey: ['invoices', userBranch],
    queryFn: async () => {
      if (!userBranch) return [];
      return await base44.entities.Invoice.filter({ branch: userBranch });
    },
    enabled: !!userBranch,
  });

  // Fetch cashbook entries for the branch
  const { data: cashbookEntries = [], isLoading: loadingCashbook } = useQuery({
    queryKey: ['cashbook', userBranch],
    queryFn: async () => {
      if (!userBranch) return [];
      return await base44.entities.CashBook.filter({ branch: userBranch });
    },
    enabled: !!userBranch,
  });

  // Calculate dashboard metrics from real database data
  const totalDue = cashbookEntries.reduce((sum, entry) => {
    return sum + (parseFloat(entry.amount_due) || 0);
  }, 0);

  const totalPaid = cashbookEntries.reduce((sum, entry) => {
    return sum + (parseFloat(entry.amount_received) || 0);
  }, 0);

  const totalInvoices = invoices.length;

  // Recent invoices (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentInvoices = invoices.filter(invoice => {
    const createdDate = new Date(invoice.created_date);
    return createdDate >= thirtyDaysAgo;
  }).length;

  const isLoading = loadingInvoices || loadingCashbook;

  const handleLogout = () => {
    // Clear all auth data
    localStorage.removeItem('burjInvoice_loggedIn');
    localStorage.removeItem('burjInvoice_email');
    localStorage.removeItem('burjInvoice_branch');
    // Redirect to Home (auth gate) which will send to login
    window.location.href = createPageUrl('Home');
  };

  const getBranchName = (branch) => {
    const branches = {
      surat: 'Surat Branch',
      dubai: 'Dubai Branch',
      mehsana: 'Mehsana Branch'
    };
    return branches[branch] || branch;
  };

  const stats = [
    {
      title: 'Total Due',
      value: isLoading ? '...' : `$${totalDue.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      icon: AlertCircle,
      color: 'from-red-500 to-red-600',
      bgColor: 'bg-red-50',
      textColor: 'text-red-700',
      description: 'Outstanding payments'
    },
    {
      title: 'Total Paid',
      value: isLoading ? '...' : `$${totalPaid.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      icon: DollarSign,
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-50',
      textColor: 'text-green-700',
      description: 'Completed payments'
    },
    {
      title: 'Total Invoices',
      value: isLoading ? '...' : totalInvoices,
      icon: FileText,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-700',
      description: 'All time invoices'
    },
    {
      title: 'Recent Invoices',
      value: isLoading ? '...' : recentInvoices,
      icon: Clock,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-700',
      description: 'Last 30 days'
    }
  ];

  // Prevent any rendering until authentication is verified
  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center justify-center w-12 h-12 bg-gradient-to-br from-blue-900 to-blue-700 rounded-xl shadow-lg">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Burj-Invoice</h1>
                <p className="text-sm text-slate-600">{getBranchName(userBranch)}</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm text-slate-600">Logged in as</p>
                <p className="text-sm font-medium text-slate-900">{userEmail}</p>
              </div>
              <Button
                onClick={handleLogout}
                variant="outline"
                className="border-slate-300 hover:bg-slate-100"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h2 className="text-3xl font-bold text-slate-900 mb-2">
            Welcome back! 👋
          </h2>
          <p className="text-slate-600">
            Here's what's happening with your invoices today.
          </p>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="border-slate-200 shadow-lg hover:shadow-xl transition-all duration-300 bg-white">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`p-3 rounded-xl ${stat.bgColor}`}>
                      <stat.icon className={`w-6 h-6 ${stat.textColor}`} />
                    </div>
                  </div>
                  <h3 className="text-sm font-medium text-slate-600 mb-1">
                    {stat.title}
                  </h3>
                  <p className="text-3xl font-bold text-slate-900 mb-2">
                    {stat.value}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">{stat.description}</span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="border-slate-200 shadow-lg bg-white">
            <CardHeader>
              <CardTitle className="text-xl text-slate-900">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Link to={createPageUrl('CreateInvoice')}>
                  <Button className="w-full h-auto py-4 bg-gradient-to-r from-blue-900 to-blue-700 hover:from-blue-800 hover:to-blue-600 text-white flex flex-col items-center space-y-2">
                    <FileText className="w-6 h-6" />
                    <span>Create Invoice</span>
                  </Button>
                </Link>
                <Link to={createPageUrl('CashBook')}>
                  <Button variant="outline" className="w-full h-auto py-4 border-slate-300 hover:bg-slate-50 flex flex-col items-center space-y-2">
                    <DollarSign className="w-6 h-6" />
                    <span>Record Payment</span>
                  </Button>
                </Link>
                <Link to={createPageUrl('ProfitBook')}>
                  <Button variant="outline" className="w-full h-auto py-4 border-slate-300 hover:bg-slate-50 flex flex-col items-center space-y-2">
                    <TrendingUp className="w-6 h-6" />
                    <span>View Reports</span>
                  </Button>
                </Link>
                <Link to={createPageUrl('ReceiptBook')}>
                  <Button variant="outline" className="w-full h-auto py-4 border-slate-300 hover:bg-slate-50 flex flex-col items-center space-y-2">
                    <FileText className="w-6 h-6" />
                    <span>All Invoices</span>
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}