import React, { useState, useEffect } from 'react';
import { Card, CardBody, CardHeader } from '../../components/Card';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import { adminService } from '../../services/api';
import { Trash2, TrendingDown, Scale } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  PieChart as RechartsPieChart, Pie, Cell, AreaChart, Area
} from 'recharts';

const COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];

const Waste = () => {
  const [wasteData, setWasteData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dateFilter, setDateFilter] = useState('7days'); // '7days', '30days', 'all'

  useEffect(() => {
    fetchWasteData();
  }, [dateFilter]);

  const fetchWasteData = async () => {
    try {
      setLoading(true);
      const res = await adminService.getWasteData({ period: dateFilter });
      setWasteData(res.data);
    } catch (err) {
      setError('Failed to fetch waste analytics');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !wasteData) return <Loading message="Loading waste analytics..." />;

  // Destructure with fallbacks
  const {
    kpis = { totalWaste: 0, avgDailyWaste: 0, highestWasteItem: 'N/A' },
    charts = { dailyWaste: [], wasteByItem: [], wasteByMeal: [] }
  } = wasteData || {};

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Food Waste Analytics</h1>
          <p className="text-secondary">Track and analyze food waste to optimize cooking quantities</p>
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardBody className="flex items-center gap-4 py-4">
            <div className="p-4 bg-red-50 rounded-full text-red-600">
              <Trash2 size={28} />
            </div>
            <div>
              <p className="text-sm text-secondary font-medium uppercase tracking-wider mb-1">Total Waste</p>
              <h3 className="text-2xl font-bold">{kpis.totalWaste.toLocaleString()} kg</h3>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex items-center gap-4 py-4">
            <div className="p-4 bg-amber-50 rounded-full text-amber-600">
              <TrendingDown size={28} />
            </div>
            <div>
              <p className="text-sm text-secondary font-medium uppercase tracking-wider mb-1">Avg Daily Waste</p>
              <h3 className="text-2xl font-bold">{kpis.avgDailyWaste.toLocaleString()} kg/day</h3>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex items-center gap-4 py-4">
            <div className="p-4 bg-blue-50 rounded-full text-blue-600">
              <Scale size={28} />
            </div>
            <div>
              <p className="text-sm text-secondary font-medium uppercase tracking-wider mb-1">Highest Waste Item</p>
              <h3 className="text-2xl font-bold">{kpis.highestWasteItem}</h3>
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Daily Waste Chart */}
        <Card className="lg:col-span-2">
          <CardHeader title="Daily Waste Timeline" />
          <CardBody>
            <div className="h-72 w-full">
              {charts.dailyWaste.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.dailyWaste} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorDailyWaste" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} />
                    <RechartsTooltip />
                    <Area type="monotone" dataKey="amount" name="Waste (kg)" stroke="#ef4444" fillOpacity={1} fill="url(#colorDailyWaste)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-secondary">No data available for this period</div>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Waste by Food Item */}
        <Card>
          <CardHeader title="Waste by Food Item" />
          <CardBody>
            <div className="h-72 w-full">
              {charts.wasteByItem.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={charts.wasteByItem}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      dataKey="value"
                      nameKey="name"
                      label={({name, percent}) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {charts.wasteByItem.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip />
                  </RechartsPieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-secondary">No data available</div>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Waste by Meal */}
        <Card>
          <CardHeader title="Waste by Meal Session" />
          <CardBody>
            <div className="h-72 w-full">
              {charts.wasteByMeal.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.wasteByMeal} layout="vertical" margin={{ top: 10, right: 10, left: 20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" axisLine={false} tickLine={false} />
                    <YAxis dataKey="meal" type="category" axisLine={false} tickLine={false} />
                    <RechartsTooltip cursor={{fill: '#f3f4f6'}} />
                    <Bar dataKey="amount" name="Waste (kg)" fill="#f59e0b" radius={[0, 4, 4, 0]}>
                      {charts.wasteByMeal.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-secondary">No data available</div>
              )}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default Waste;
