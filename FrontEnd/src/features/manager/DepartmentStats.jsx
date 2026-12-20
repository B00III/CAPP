import React, { useState, useEffect } from 'react';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { attendanceService } from '../../services/attendanceService';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { TrendingUp, Award, Clock, Users, Calendar, BarChart2 } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

export const GeneralStats = () => {
  const [records, setRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const data = await attendanceService.getAllAttendanceRecords();
        setRecords(data);
      } catch (err) {
        console.error('Failed to load statistics:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  // Monochromatic Red Palette for company-wide weekly punctuality trend derived from Tailwind primary scale
  const weeklyData = {
    labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
    datasets: [
      {
        label: 'On-Time Punches',
        data: [94, 96, 91, 95],
        backgroundColor: '#dc2626', // Primary Red-600
        borderRadius: 8,
      },
      {
        label: 'Late Arrivals',
        data: [6, 4, 9, 5],
        backgroundColor: '#991b1b', // Deep Crimson Red-800
        borderRadius: 8,
      },
    ],
  };

  // Monochromatic Red Palette for overall company status distribution
  const statusDistribution = {
    labels: ['On Time', 'Late', 'Overtime', 'Absent / Leave'],
    datasets: [
      {
        data: [78, 8, 9, 5],
        backgroundColor: ['#dc2626', '#991b1b', '#f87171', '#fee2e2'], // Red-600, Red-800, Red-400, Red-100
        borderWidth: 2,
        borderColor: '#ffffff',
      },
    ],
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">General Attendance Statistics</h2>
          <p className="text-sm text-slate-500">Company-wide attendance analytics, overall punctuality, and performance metrics</p>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-2 bg-red-50 text-red-700 font-bold rounded-2xl border border-red-200 text-sm shadow-sm">
          <BarChart2 size={16} />
          <span>Overall Company Analytics</span>
        </div>
      </div>

      {/* General Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold">
            <TrendingUp size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Overall Punctuality</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">94.8%</h4>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-12 h-12 rounded-xl bg-red-100 text-red-800 flex items-center justify-center font-bold">
            <Clock size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Avg Shift Duration</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">8.2 Hours</h4>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-12 h-12 rounded-xl bg-red-50 text-red-700 flex items-center justify-center font-bold">
            <Award size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Overtime Hours</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">486.5 Hours</h4>
          </div>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
          <div className="w-12 h-12 rounded-xl bg-red-100 text-red-900 flex items-center justify-center font-bold">
            <Users size={22} />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Workforce</span>
            <h4 className="text-2xl font-black text-slate-900 mt-0.5">44 Employees</h4>
          </div>
        </div>
      </div>

      {/* Visual Analytics Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Trend Bar Chart */}
        <Card title="Company-Wide Attendance Trend" subtitle="Weekly punctuality vs late arrivals overview" className="lg:col-span-2">
          <div className="h-72 flex items-center justify-center pt-2">
            <Bar data={weeklyData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </Card>

        {/* Status Breakdown Doughnut Chart */}
        <Card title="General Status Breakdown" subtitle="Overall shift outcome distribution">
          <div className="h-72 flex items-center justify-center pt-2">
            <Doughnut data={statusDistribution} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </Card>
      </div>

      {/* Top Punctual Employees Across Company */}
      <Card title="Top Punctual Employees" subtitle="Highest attendance reliability across all departments">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-red-50/60 rounded-2xl border border-red-100 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-red-600 to-red-700 text-white font-bold flex items-center justify-center text-sm shadow-sm">
              #1
            </div>
            <div>
              <p className="font-bold text-slate-900">Alex Morgan</p>
              <p className="text-xs text-slate-500">Software Engineering</p>
              <p className="text-xs text-red-700 font-semibold mt-0.5">100% On-Time Record</p>
            </div>
          </div>

          <div className="p-4 bg-red-50/40 rounded-2xl border border-red-100/80 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-red-500 to-red-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
              #2
            </div>
            <div>
              <p className="font-bold text-slate-900">Sarah Jenkins</p>
              <p className="text-xs text-slate-500">Software Engineering</p>
              <p className="text-xs text-red-700 font-semibold mt-0.5">98.5% On-Time Record</p>
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-700 text-white font-bold flex items-center justify-center text-sm shadow-sm">
              #3
            </div>
            <div>
              <p className="font-bold text-slate-900">Michael Brown</p>
              <p className="text-xs text-slate-500">Operations & Logistics</p>
              <p className="text-xs text-slate-700 font-semibold mt-0.5">97.0% On-Time Record</p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default GeneralStats;
