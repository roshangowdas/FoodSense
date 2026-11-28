import React, { useState, useEffect } from 'react';
import { Card, CardBody, CardHeader } from '../../components/Card';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import { adminService } from '../../services/api';
import { Coffee, Sun, Moon, UserX } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  BarChart, Bar
} from 'recharts';

const Meals = () => {
  const [mealsData, setMealsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dateFilter, setDateFilter] = useState('7days'); // '7days', '30days', 'all'

  useEffect(() => {
    fetchMealsData();
  }, [dateFilter]);

  const fetchMealsData = async () => {
    try {
      setLoading(true);
      const res = await adminService.getMeals({ period: dateFilter });
      setMealsData(res.data);
    } catch (err) {
      setError('Failed to fetch meals analytics');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !mealsData) return <Loading message="Loading meals analytics..." />;

  // Destructure with fallbacks
  const {
    kpis = { breakfastAvg: 0, lunchAvg: 0, dinnerAvg: 0, skippedTotal: 0 },
    charts = { attendanceTrends: [], consumptionByHostel: [] }
  } = mealsData || {};

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Meal Analytics</h1>
          <p className="text-secondary">Track attendance and consumption patterns</p>
        </div>
        <div>
          <select 
            value={dateFilter} 
            onChange={(e) => setDateFilter(e.target.value)}
            className="p-2 border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
            <option value="all">All Time</option>
          </select>
        </div>
      </div>

      {error && <div className="mb-4"><ErrorMessage message={error} /></div>}

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardBody className="flex items-center gap-4 py-4">
            <div className="p-4 bg-amber-50 rounded-full text-amber-600">
              <Coffee size={28} />
            </div>
            <div>
              <p className="text-sm text-secondary font-medium uppercase tracking-wider mb-1">Avg Breakfast</p>
              <h3 className="text-2xl font-bold">{kpis.breakfastAvg.toLocaleString()} <span className="text-sm font-normal text-secondary">students</span></h3>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex items-center gap-4 py-4">
            <div className="p-4 bg-orange-50 rounded-full text-orange-600" style={{ backgroundColor: '#fff7ed', color: '#ea580c' }}>
              <Sun size={28} />
            </div>
            <div>
              <p className="text-sm text-secondary font-medium uppercase tracking-wider mb-1">Avg Lunch</p>
              <h3 className="text-2xl font-bold">{kpis.lunchAvg.toLocaleString()} <span className="text-sm font-normal text-secondary">students</span></h3>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex items-center gap-4 py-4">
            <div className="p-4 bg-indigo-50 rounded-full text-indigo-600">
              <Moon size={28} />
            </div>
            <div>
              <p className="text-sm text-secondary font-medium uppercase tracking-wider mb-1">Avg Dinner</p>
              <h3 className="text-2xl font-bold">{kpis.dinnerAvg.toLocaleString()} <span className="text-sm font-normal text-secondary">students</span></h3>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex items-center gap-4 py-4">
            <div className="p-4 bg-red-50 rounded-full text-red-600">
              <UserX size={28} />
            </div>
            <div>
              <p className="text-sm text-secondary font-medium uppercase tracking-wider mb-1">Skipped Meals</p>
              <h3 className="text-2xl font-bold">{kpis.skippedTotal.toLocaleString()} <span className="text-sm font-normal text-secondary">total</span></h3>
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Attendance Trends */}
        <Card className="lg:col-span-2">
          <CardHeader title="Meal Attendance Trends" />
          <CardBody>
            <div className="h-72 w-full">
              {charts.attendanceTrends.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={charts.attendanceTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} />
                    <RechartsTooltip />
                    <Legend />
                    <Line type="monotone" dataKey="breakfast" name="Breakfast" stroke="#d97706" strokeWidth={2} dot={{r: 3}} activeDot={{r: 5}} />
                    <Line type="monotone" dataKey="lunch" name="Lunch" stroke="#ea580c" strokeWidth={2} dot={{r: 3}} activeDot={{r: 5}} />
                    <Line type="monotone" dataKey="dinner" name="Dinner" stroke="#4f46e5" strokeWidth={2} dot={{r: 3}} activeDot={{r: 5}} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-secondary">No trend data available for this period</div>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Consumption Patterns by Department/Hostel (Optional interesting chart) */}
        <Card className="lg:col-span-2">
          <CardHeader title="Average Consumption by Department" />
          <CardBody>
            <div className="h-72 w-full">
              {charts.consumptionByHostel && charts.consumptionByHostel.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.consumptionByHostel} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="department" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} />
                    <RechartsTooltip cursor={{fill: '#f3f4f6'}} />
                    <Legend />
                    <Bar dataKey="totalMeals" name="Total Meals Consumed" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-secondary">No department consumption data available</div>
              )}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default Meals;
