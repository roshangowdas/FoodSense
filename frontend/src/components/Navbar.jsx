import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Utensils } from 'lucide-react';

const Navbar = () => {
  const location = useLocation();

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <Utensils size={24} color="var(--primary-color)" />
        FoodSense
      </Link>
      <div className="navbar-nav">
        <Link 
          to="/student" 
          className={`nav-link ${location.pathname.startsWith('/student') ? 'active' : ''}`}
        >
          Student Portal
        </Link>
        <Link 
          to="/admin" 
          className={`nav-link ${location.pathname.startsWith('/admin') ? 'active' : ''}`}
        >
          Admin Portal
        </Link>
      </div>
    </nav>
  );
};

export default Navbar;
