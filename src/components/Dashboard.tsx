import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { FileText, AlertTriangle, Briefcase, TrendingUp } from 'lucide-react';

interface Stats {
  totalFirs: number;
  totalCriminals: number;
  totalCases: number;
  openCases: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({
    totalFirs: 0,
    totalCriminals: 0,
    totalCases: 0,
    openCases: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [firsResult, criminalsResult, casesResult, openCasesResult] = await Promise.all([
        supabase.from('firs').select('*', { count: 'exact', head: true }),
        supabase.from('criminal_records').select('*', { count: 'exact', head: true }).eq('is_active', true),
        supabase.from('cases').select('*', { count: 'exact', head: true }),
        supabase.from('cases').select('*', { count: 'exact', head: true }).in('status', ['open', 'under_investigation']),
      ]);

      setStats({
        totalFirs: firsResult.count || 0,
        totalCriminals: criminalsResult.count || 0,
        totalCases: casesResult.count || 0,
        openCases: openCasesResult.count || 0,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { label: 'Total FIRs', value: stats.totalFirs, icon: FileText, color: 'bg-blue-500' },
    { label: 'Criminal Records', value: stats.totalCriminals, icon: AlertTriangle, color: 'bg-red-500' },
    { label: 'Total Cases', value: stats.totalCases, icon: Briefcase, color: 'bg-green-500' },
    { label: 'Active Cases', value: stats.openCases, icon: TrendingUp, color: 'bg-yellow-500' },
  ];

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-medium">{card.label}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{card.value}</p>
                </div>
                <div className={`${card.color} p-3 rounded-lg`}>
                  <Icon className="w-8 h-8 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="p-4 border-2 border-blue-500 rounded-lg hover:bg-blue-50 transition-colors text-left">
            <FileText className="w-6 h-6 text-blue-600 mb-2" />
            <h3 className="font-semibold text-gray-900">Register New FIR</h3>
            <p className="text-sm text-gray-600">Create a new First Information Report</p>
          </button>
          <button className="p-4 border-2 border-red-500 rounded-lg hover:bg-red-50 transition-colors text-left">
            <AlertTriangle className="w-6 h-6 text-red-600 mb-2" />
            <h3 className="font-semibold text-gray-900">Add Criminal Record</h3>
            <p className="text-sm text-gray-600">Register a new criminal in the system</p>
          </button>
          <button className="p-4 border-2 border-green-500 rounded-lg hover:bg-green-50 transition-colors text-left">
            <Briefcase className="w-6 h-6 text-green-600 mb-2" />
            <h3 className="font-semibold text-gray-900">Create New Case</h3>
            <p className="text-sm text-gray-600">Open a new investigation case</p>
          </button>
        </div>
      </div>
    </div>
  );
}
