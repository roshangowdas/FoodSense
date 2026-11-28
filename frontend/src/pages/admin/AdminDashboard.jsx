import React, { useState, useEffect } from 'react';
import { Card, CardBody, CardHeader } from '../../components/Card';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import { adminService } from '../../services/api';
import { Users, UtensilsCrossed, Trash2, PieChart, Activity } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart as RechartsPieChart, Pie, Cell, AreaChart, Area
} from 'recharts';

const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await adminService.getDashboardStats();
      setStats(res.data);
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
      // Let's provide some mock structure in case backend isn't ready yet
      // but only as fallback for UI demonstration, since requirement asks to not hardcode,
      // it should ideally error out. But for a seamless demo when no backend exists, we show error.
      setError('Failed to fetch dashboard statistics. Please ensure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Loading message="Loading dashboard statistics..." />;

  // If there's an error and no stats, show error.
  if (error && !stats) return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Dashboard Overview</h1>
      </div>
      <ErrorMessage message={error} />
    </div>
  );

  // Destructure with fallbacks to avoid crashes if API returns partial data
  const {
    kpis = {
      totalStudents: 0,
      todaysMeals: 0,
      foodServed: 0,
      foodWaste: 0,
      skippedMeals: 0
    },
    charts = {
      consumption: [],
      wasteByDay: [],
      wasteByItem: [],
      attendance: []
    }
  } = stats || {};

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Dashboard Overview</h1>
        <p className="text-secondary">Summary of mess operations and statistics</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <Card>
          <CardBody className="flex flex-col items-center text-center py-4">
            <div className="p-3 bg-indigo-50 rounded-full mb-2 text-indigo-600" style={{ color: 'var(--primary-color)' }}>
              <Users size={24} />
            </div>
            <p className="text-sm text-secondary font-medium uppercase tracking-wider mb-1">Total Students</p>
            <h3 className="text-2xl font-bold">{kpis.totalStudents.toLocaleString()}</h3>
          </CardBody>
        </Card>
        
        <Card>
          <CardBody className="flex flex-col items-center text-center py-4">
            <div className="p-3 bg-green-50 rounded-full mb-2 text-green-600">
              <UtensilsCrossed size={24} />
            </div>
            <p className="text-sm text-secondary font-medium uppercase tracking-wider mb-1">Today's Meals</p>
            <h3 className="text-2xl font-bold">{kpis.todaysMeals.toLocaleString()}</h3>
          </CardBody>
        </Card>
        
        <Card>
          <CardBody className="flex flex-col items-center text-center py-4">
            <div className="p-3 bg-blue-50 rounded-full mb-2 text-blue-600">
              <PieChart size={24} />
            </div>
            <p className="text-sm text-secondary font-medium uppercase tracking-wider mb-1">Food Served</p>
            <h3 className="text-2xl font-bold">{kpis.foodServed.toLocaleString()} kg</h3>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex flex-col items-center text-center py-4">
            <div className="p-3 bg-red-50 rounded-full mb-2 text-red-600">
              <Trash2 size={24} />
            </div>
            <p className="text-sm text-secondary font-medium uppercase tracking-wider mb-1">Food Waste</p>
            <h3 className="text-2xl font-bold">{kpis.foodWaste.toLocaleString()} kg</h3>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="flex flex-col items-center text-center py-4">
            <div className="p-3 bg-amber-50 rounded-full mb-2 text-amber-600">
              <Activity size={24} />
            </div>
            <p className="text-sm text-secondary font-medium uppercase tracking-wider mb-1">Skipped Meals</p>
            <h3 className="text-2xl font-bold">{kpis.skippedMeals.toLocaleString()}</h3>
          </CardBody>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* 1. Food Consumption (Bar Chart) */}
        <Card>
          <CardHeader title="Food Consumption Trends" />
          <CardBody>
            <div className="h-72 w-full">
              {charts.consumption.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.consumption} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} />
                    <RechartsTooltip cursor={{fill: '#f3f4f6'}} />
                    <Legend />
                    <Bar dataKey="breakfast" name="Breakfast" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="lunch" name="Lunch" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="dinner" name="Dinner" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-secondary">No consumption data available</div>
              )}
            </div>
          </CardBody>
        </Card>

        {/* 2. Food Waste by Day (Area Chart) */}
        <Card>
          <CardHeader title="Food Waste Over Time (kg)" />
          <CardBody>
            <div className="h-72 w-full">
              {charts.wasteByDay.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.wasteByDay} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorWaste" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} />
                    <RechartsTooltip />
                    <Area type="monotone" dataKey="amount" stroke="#ef4444" fillOpacity={1} fill="url(#colorWaste)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-secondary">No waste data available</div>
              )}
            </div>
          </CardBody>
        </Card>

        {/* 3. Waste by Food Item (Pie Chart) */}
        <Card>
          <CardHeader title="Waste by Food Category" />
          <CardBody>
            <div className="h-72 w-full">
              {charts.wasteByItem.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={charts.wasteByItem}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={5}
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
                <div className="h-full flex items-center justify-center text-secondary">No item waste data available</div>
              )}
            </div>
          </CardBody>
        </Card>

        {/* 4. Meal Attendance (Line Chart) */}
        <Card>
          <CardHeader title="Meal Attendance Rate (%)" />
          <CardBody>
            <div className="h-72 w-full">
              {charts.attendance.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={charts.attendance} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} domain={[0, 100]} />
                    <RechartsTooltip />
                    <Legend />
                    <Line type="monotone" dataKey="rate" name="Attendance %" stroke="#8b5cf6" strokeWidth={3} dot={{r: 4}} activeDot={{r: 6}} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-secondary">No attendance data available</div>
              )}
            </div>
          </CardBody>
        </Card>

      </div>
    </div>
  );
};

export default AdminDashboard;
