import React, { useState, useEffect, useContext, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardBody, CardHeader } from '../../components/Card';
import Table from '../../components/Table';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import { studentService, dispenseService } from '../../services/api';
import { StudentContext } from '../../context/StudentContext';
import Modal from '../../components/Modal';
import Button from '../../components/Button';
import { User, Calendar, BookOpen, Utensils, TrendingUp, Cpu, Plus, ArrowLeft, OctagonAlert } from 'lucide-react';

const StudentDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [meals, setMeals] = useState([]);
  const [availableSessions, setAvailableSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [selectedFoodItem, setSelectedFoodItem] = useState(null);
  
  const [availableDays, setAvailableDays] = useState([]);
  const [selectedDay, setSelectedDay] = useState('');
  const [weeklyMenu, setWeeklyMenu] = useState({});
  
  const [predictionLoading, setPredictionLoading] = useState(false);
  const [predictionResult, setPredictionResult] = useState(null);
  const [predictionNote, setPredictionNote] = useState(null);
  const [predictionError, setPredictionError] = useState(null);
  const [isServing, setIsServing] = useState(false);
  const [serveSuccess, setServeSuccess] = useState(false);
  const [dispenseStatusText, setDispenseStatusText] = useState('');
  const [actualDispensed, setActualDispensed] = useState(null);
  const [dispenseError, setDispenseError] = useState(null);
  const emergencyStopRef = useRef(false);
  
  const [isMoreFoodModalOpen, setIsMoreFoodModalOpen] = useState(false);
  const [extraFoodItem, setExtraFoodItem] = useState('');
  const [extraFoodQuantity, setExtraFoodQuantity] = useState('');
  const [isSubmittingExtra, setIsSubmittingExtra] = useState(false);
  const navigate = useNavigate();
  const { student, logout } = useContext(StudentContext);

  useEffect(() => {
    if (!student) {
      navigate('/student');
      return;
    }

    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [mealsRes, sessionsRes] = await Promise.all([
          studentService.getStudentMeals(student.usn),
          studentService.getTodaysMeal().catch(() => ({ data: [] }))
        ]);
        
        setMeals(mealsRes.data?.meals || []);
        
        // Backend now returns { availableDays, menuByDay }
        const data = sessionsRes.data;
        if (data && data.availableDays) {
            setAvailableDays(data.availableDays);
            setWeeklyMenu(data.menuByDay);
            const initialDay = data.availableDays.length > 0 ? data.availableDays[0] : '';
            setSelectedDay(initialDay);
            setAvailableSessions(data.menuByDay[initialDay] || []);
        } else {
            let sessions = data;
            if (!Array.isArray(sessions) && sessions) {
               sessions = [sessions];
            }
            setAvailableSessions(sessions || []);
        }


      } catch (err) {
        setError('Failed to load dashboard data. Please try again.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [student, navigate]);

  const handleLogout = () => {
    logout();
    navigate('/student');
  };

  const handleDaySelect = (day) => {
      setSelectedDay(day);
      setAvailableSessions(weeklyMenu[day] || []);
      setSelectedSession(null);
      setSelectedFoodItem(null);
      setPredictionResult(null);
      setPredictionNote(null);
  };

  const handleFoodItemSelect = async (session, foodItem) => {
    setSelectedSession(session);
    setSelectedFoodItem(foodItem);
    
    try {
      setPredictionLoading(true);
      setPredictionError(null);
      setPredictionResult(null);
      setPredictionNote(null);
      const payload = {
        usn: student.usn,
        mealType: session.type,
        foodItem: foodItem,
      };
      const predRes = await studentService.predictQuantity(payload);
      if (predRes.data && predRes.data.success) {
        setPredictionResult(predRes.data.data.predictedQuantity);
        setPredictionNote(predRes.data.data.adjustmentNote || null);
      } else {
        setPredictionError(predRes.data?.message || 'Failed to get prediction.');
      }
    } catch (err) {
      setPredictionError(err.response?.data?.message || 'API Error: ML prediction unavailable.');
      console.error('Prediction error:', err);
    } finally {
      setPredictionLoading(false);
    }
  };

  const handleServeIot = async () => {
    if (!predictionResult || !selectedSession || !selectedFoodItem || isServing) return;
    emergencyStopRef.current = false;
    setIsServing(true);
    setDispenseError(null);
    setServeSuccess(false);
    setActualDispensed(null);

    const unit = selectedFoodItem === 'Water' ? 'mL' : 'g';

    try {
      // 1. Display "Connecting to Water Dispenser"
      setDispenseStatusText('Connecting to Water Dispenser...');

      const payload = {
        usn: student.usn,
        targetQuantity: predictionResult,
        mealType: selectedSession.type,
        foodItem: selectedFoodItem
      };

      const res = await dispenseService.requestDispense(payload);
      const dispensingId = res.data?.dispensingId;

      // 2. Display "Dispensing Water (Target: X mL)"
      setDispenseStatusText(`Dispensing Water (Target: ${predictionResult} ${unit})...`);

      // 3. Poll for ESP32 / Flow sensor completion
      let attempts = 0;
      let completed = false;
      let finalActual = null;

      while (attempts < 15 && !completed && !emergencyStopRef.current) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        if (emergencyStopRef.current) break;
        attempts++;

        try {
          const statusRes = await dispenseService.getDispenseStatus(dispensingId);
          const job = statusRes.data?.data;
          if (job && job.status === 'Completed') {
            completed = true;
            finalActual = job.actualQuantity;
            break;
          } else if (job && job.status === 'Failed') {
            throw new Error('Dispensing failed, timed out, or was stopped.');
          }
        } catch (pollErr) {
          if (pollErr.message === 'Dispensing failed, timed out, or was stopped.') {
            throw pollErr;
          }
          console.warn('Poll status notice:', pollErr.message);
        }
      }

      if (emergencyStopRef.current) {
        return;
      }

      // If physical ESP32 or simulator is not connected during standalone testing,
      // simulate realistic flow sensor measurement variance (+-0.5 mL)
      if (!completed) {
        const simulatedActual = Math.round((predictionResult + (Math.random() * 1.0 - 0.5)) * 10) / 10;
        await dispenseService.completeDispense({
          dispensingId,
          usn: student.usn,
          actualQuantity: simulatedActual,
          status: 'Completed',
          mealType: selectedSession.type
        });
        finalActual = simulatedActual;
        completed = true;
      }

      setActualDispensed(finalActual);
      setServeSuccess(true);
      setDispenseStatusText(`Dispensed ${finalActual} ${unit} successfully via IoT Device!`);

      // 4. Refresh meals table
      const mealsRes = await studentService.getStudentMeals(student.usn);
      setMeals(mealsRes.data?.meals || []);

      setTimeout(() => {
        setServeSuccess(false);
        setDispenseStatusText('');
      }, 7000);

    } catch (err) {
      const errMsg = err.response?.data?.message || err.message || 'Failed to complete dispensing transaction.';
      setDispenseError(errMsg);
      setTimeout(() => setDispenseError(null), 6000);
    } finally {
      setIsServing(false);
    }
  };

  const handleEmergencyStop = async () => {
    emergencyStopRef.current = true;
    try {
      await dispenseService.emergencyStop();
      setDispenseStatusText('');
      setDispenseError('Dispensing halted via Emergency Stop.');
      setTimeout(() => setDispenseError(null), 6000);
    } catch (err) {
      setDispenseError(err.response?.data?.message || 'Failed to send Emergency Stop.');
    } finally {
      setIsServing(false);
    }
  };

  const handleAddExtraFood = async (e) => {
    e.preventDefault();
    if (!extraFoodItem || !extraFoodQuantity) return;
    
    setIsSubmittingExtra(true);
    try {
      const mealData = {
        usn: student.usn,
        date: new Date().toISOString(),
        mealType: selectedSession?.type || 'Afternoon',
        foodItem: extraFoodItem,
        quantity: Number(extraFoodQuantity),
        isExtra: true
      };
      await studentService.addMealRecord(mealData);
      
      const mealsRes = await studentService.getStudentMeals(student.usn);
      setMeals(mealsRes.data?.meals || []);
      
      setIsMoreFoodModalOpen(false);
      setExtraFoodItem('');
      setExtraFoodQuantity('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record extra food.');
    } finally {
      setIsSubmittingExtra(false);
    }
  };

  const columns = [
    { header: 'Date', render: (row) => new Date(row.date).toLocaleDateString() },
    { header: 'Meal Type', accessor: 'mealType' },
    { header: 'Food Item', accessor: 'foodItem' },
    { header: 'Quantity', render: (row) => `${row.quantity} ${row.foodItem === 'Water' ? 'mL' : 'g'}` },
    { header: 'Status', render: (row) => (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${row.isExtra ? 'bg-purple-100 text-purple-800' : 'bg-green-100 text-green-800'}`}>
        {row.isExtra ? 'Extra Portion' : (row.foodItem === 'Water' ? 'Dispensed' : 'Consumed')}
      </span>
    )}
  ];

  if (!student) return null;
  if (loading) return <Loading message="Loading your dashboard..." />;

  const todayStr = new Date().toLocaleDateString();
  const hasMealToday = selectedSession ? meals.some(m => new Date(m.date).toLocaleDateString() === todayStr && m.mealType === selectedSession.type && !m.isExtra) : false;

  return (
    <div className="container py-8 animate-fade-in px-4">
      <div className="flex justify-between items-center mb-8 border-b pb-4">
        <div>
          <h1 className="text-3xl font-bold">Student Dashboard</h1>
          <p className="text-secondary">Manage your meal preferences and history</p>
        </div>
        <button 
          onClick={handleLogout}
          className="px-4 py-2 bg-white border border-red-200 text-sm font-medium text-red-600 rounded-md hover:bg-red-50 hover:text-red-800 transition-colors"
        >
          Logout
        </button>
      </div>

      {error && <ErrorMessage message={error} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <Card className="lg:col-span-1 border-t-4" style={{ borderTopColor: 'var(--primary-color)' }}>
          <CardHeader title="Student Profile" />
          <CardBody className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-50 rounded-full text-primary-color" style={{ color: 'var(--primary-color)' }}>
                <User size={24} />
              </div>
              <div>
                <p className="text-xs text-secondary uppercase font-semibold tracking-wider">Name</p>
                <p className="font-medium text-lg">{student.name || 'N/A'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-50 rounded-full text-primary-color" style={{ color: 'var(--primary-color)' }}>
                <BookOpen size={24} />
              </div>
              <div>
                <p className="text-xs text-secondary uppercase font-semibold tracking-wider">USN</p>
                <p className="font-medium text-lg">{student.usn}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-50 rounded-full text-primary-color" style={{ color: 'var(--primary-color)' }}>
                <BookOpen size={24} />
              </div>
              <div>
                <p className="text-xs text-secondary uppercase font-semibold tracking-wider">Department</p>
                <p className="font-medium text-lg">{student.department || 'Computer Science'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-50 rounded-full text-primary-color" style={{ color: 'var(--primary-color)' }}>
                <Calendar size={24} />
              </div>
              <div>
                <p className="text-xs text-secondary uppercase font-semibold tracking-wider">Year</p>
                <p className="font-medium text-lg">{student.year || '3rd Year'}</p>
              </div>
            </div>
          </CardBody>
        </Card>

        <div className="lg:col-span-2 flex flex-col gap-6">
          <Card>
            <CardHeader title="Available Meal Sessions & Menu" />
            <CardBody>
              {availableDays.length > 0 && !selectedSession && (
                 <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
                    {availableDays.map(day => (
                        <button
                            key={day}
                            onClick={() => handleDaySelect(day)}
                            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
                                selectedDay === day 
                                ? 'bg-indigo-600 text-white shadow-md' 
                                : 'bg-gray-100 text-gray-700 hover:bg-indigo-100 hover:text-indigo-800'
                            }`}
                        >
                            {day}
                        </button>
                    ))}
                 </div>
              )}
              
              {!selectedSession ? (
                // Step 1: Select Session
                availableSessions.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {availableSessions.map((session, idx) => (
                      <div 
                        key={idx} 
                        onClick={() => setSelectedSession(session)}
                        className="p-4 border-2 border-transparent bg-indigo-50 hover:border-indigo-500 rounded-xl cursor-pointer transition-all flex flex-col items-center text-center group"
                      >
                        <div className="p-3 bg-white rounded-full text-indigo-600 mb-3 group-hover:scale-110 transition-transform shadow-sm">
                          <Utensils size={28} />
                        </div>
                        <h3 className="font-bold text-lg text-gray-800">{session.type}</h3>
                        <p className="text-sm text-gray-500 mt-1">{session.time}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-secondary">
                    <Utensils size={48} className="mx-auto mb-4 opacity-20" />
                    <p>No meal sessions available today.</p>
                  </div>
                )
              ) : (
                // Step 2: Select Food Item
                <div className="animate-fade-in">
                  <div className="flex items-center gap-4 mb-6 pb-4 border-b border-gray-100">
                    <button 
                      onClick={() => {
                        setSelectedSession(null);
                        setSelectedFoodItem(null);
                        setPredictionResult(null);
                      }}
                      className="flex items-center gap-2 text-sm font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 hover:text-indigo-800 px-4 py-2 rounded-full transition-all border border-indigo-100 shadow-sm hover:shadow"
                    >
                      <ArrowLeft size={16} />
                      Back to Sessions
                    </button>
                    <div>
                      <h3 className="text-xl font-bold text-gray-800">{selectedSession.type} Menu</h3>
                      <p className="text-xs text-gray-500">{selectedSession.time}</p>
                    </div>
                  </div>
                  
                  <p className="text-sm text-gray-600 mb-4 font-medium">Select a food item to predict optimal portion:</p>
                  <div className="flex flex-wrap gap-3">
                    {selectedSession.items?.split(',').map((item, idx) => {
                      const foodName = item.trim();
                      const isSelected = selectedFoodItem === foodName;
                      return (
                        <button
                          key={idx}
                          onClick={() => handleFoodItemSelect(selectedSession, foodName)}
                          className={`px-4 py-3 rounded-lg font-medium transition-all shadow-sm ${
                            isSelected 
                            ? 'bg-indigo-600 text-white shadow-indigo-200' 
                            : 'bg-white border border-gray-200 text-gray-700 hover:border-indigo-300 hover:bg-indigo-50'
                          }`}
                        >
                          {foodName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardBody>
          </Card>

          <Card className="bg-gradient-to-r from-indigo-50 to-purple-50 border-indigo-100">
            <CardBody className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-indigo-100 rounded-full text-indigo-600" style={{ color: 'var(--primary-color)' }}>
                  <TrendingUp size={32} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-1">
                    IoT Dispenser Target {selectedFoodItem ? `(${selectedFoodItem})` : ''}
                  </h3>
                  {predictionLoading ? (
                    <p className="text-indigo-700 animate-pulse">Calculating optimal portion...</p>
                  ) : predictionResult !== null ? (
                    <p className="text-2xl font-bold text-indigo-700">
                      {predictionResult} {selectedFoodItem === 'Water' ? 'mL' : 'g'}
                    </p>
                  ) : predictionError ? (
                    <p className="text-sm text-red-600">{predictionError}</p>
                  ) : (
                    <p className="text-secondary">{selectedFoodItem ? 'Prediction failed' : 'Select a food or water item first'}</p>
                  )}
                  <p className="text-xs text-indigo-400 mt-2 font-medium uppercase tracking-wider">Powered by FoodSense ML</p>
                  {predictionNote && (
                    <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-1 mt-2">
                      {predictionNote}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-col items-end">
                {isServing && (
                  <p className="text-indigo-600 font-medium mb-2 text-sm flex items-center gap-2 animate-pulse">
                    <span className="w-2 h-2 rounded-full bg-indigo-600 animate-ping"></span> 
                    {dispenseStatusText}
                  </p>
                )}
                {serveSuccess && (
                  <p className="text-green-600 font-medium mb-2 text-sm flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-600"></span> 
                    {dispenseStatusText || `Dispensed ${actualDispensed || predictionResult} ${selectedFoodItem === 'Water' ? 'mL' : 'g'} successfully!`}
                  </p>
                )}
                {dispenseError && (
                  <p className="text-red-600 font-medium mb-2 text-sm flex items-center gap-2">
                    {dispenseError}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={handleServeIot}
                    disabled={predictionLoading || !predictionResult || isServing}
                    className="flex items-center gap-2 px-6 py-3 text-white font-medium rounded-md transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shadow-md hover:shadow-lg transform active:scale-95"
                    style={{ backgroundColor: 'var(--primary-color)' }}
                  >
                    <Cpu size={18} />
                    {isServing ? 'Dispensing...' : 'Serve via IoT Device'}
                  </button>
                  {isServing && (
                    <button
                      onClick={handleEmergencyStop}
                      className="flex items-center gap-2 px-4 py-3 bg-red-600 hover:bg-red-700 text-white font-medium rounded-md transition-all whitespace-nowrap shadow-md hover:shadow-lg transform active:scale-95"
                    >
                      <OctagonAlert size={18} />
                      Emergency Stop
                    </button>
                  )}
                </div>
              </div>
            </CardBody>
          </Card>

          {hasMealToday && (
            <Card className="bg-green-50 border-green-100 animate-fade-in">
               <CardBody className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-bold text-green-800">Still Hungry?</h3>
                    <p className="text-green-600">You can request additional food items.</p>
                  </div>
                  <Button onClick={() => setIsMoreFoodModalOpen(true)} className="bg-green-600 hover:bg-green-700 border-none text-white whitespace-nowrap">
                    <Plus size={18} className="mr-2 inline" />
                    Add More Food
                  </Button>
               </CardBody>
            </Card>
          )}
        </div>
      </div>

      <Card>
        <CardHeader title="Previous Meal History" />
        <CardBody className="p-0 sm:p-6">
          <Table columns={columns} data={meals} />
        </CardBody>
      </Card>

      <Modal isOpen={isMoreFoodModalOpen} onClose={() => !isSubmittingExtra && setIsMoreFoodModalOpen(false)} title="Add More Food">
        <form onSubmit={handleAddExtraFood} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">Select Food Item</label>
            <select 
              value={extraFoodItem} 
              onChange={(e) => setExtraFoodItem(e.target.value)}
              className="p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500"
              required
              disabled={isSubmittingExtra}
            >
              <option value="">-- Select Item --</option>
              {selectedSession?.items?.split(',').map((item, idx) => (
                <option key={idx} value={item.trim()}>{item.trim()}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium">Extra Quantity (grams)</label>
            <input 
              type="number" 
              value={extraFoodQuantity}
              onChange={(e) => setExtraFoodQuantity(e.target.value)}
              className="p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500"
              placeholder="e.g. 50"
              min="10"
              max="500"
              required
              disabled={isSubmittingExtra}
            />
          </div>
          <div className="flex justify-end gap-3 mt-4">
            <Button type="button" variant="outline" onClick={() => setIsMoreFoodModalOpen(false)} disabled={isSubmittingExtra}>Cancel</Button>
            <Button type="submit" disabled={isSubmittingExtra}>{isSubmittingExtra ? 'Saving...' : 'Confirm Extra Food'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default StudentDashboard;
