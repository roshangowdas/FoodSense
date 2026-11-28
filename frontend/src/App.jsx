import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import StudentLogin from './pages/student/StudentLogin';
import StudentDashboard from './pages/student/StudentDashboard';
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import Students from './pages/admin/Students';
import Meals from './pages/admin/Meals';
import Waste from './pages/admin/Waste';

function App() {
  return (
    <Router>
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Routes>
          <Route path="/" element={
            <>
              <Navbar />
              <Home />
            </>
          } />
          
          {/* Student Routes */}
          <Route path="/student" element={
            <>
              <Navbar />
              <StudentLogin />
            </>
          } />
          <Route path="/student/dashboard" element={
            <>
              <Navbar />
              <StudentDashboard />
            </>
          } />

          {/* Admin Routes */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="students" element={<Students />} />
            <Route path="meals" element={<Meals />} />
            <Route path="waste" element={<Waste />} />
          </Route>
        </Routes>
      </div>
    </Router>
  );
}

export default App;
