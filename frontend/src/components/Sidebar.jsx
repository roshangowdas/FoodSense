import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Users, UtensilsCrossed, Trash2, LayoutDashboard } from 'lucide-react';

const Sidebar = () => {
  const location = useLocation();

  const links = [
    { path: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/admin/students', label: 'Students', icon: Users },
    { path: '/admin/meals', label: 'Meal Tracking', icon: UtensilsCrossed },
    { path: '/admin/waste', label: 'Food Waste', icon: Trash2 },
  ];

  return (
    <div className="dashboard-sidebar">
      <h2 className="text-xl font-bold mb-4">Admin Panel</h2>
      <div className="sidebar-nav">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = location.pathname === link.path || 
                           (link.path !== '/admin' && location.pathname.startsWith(link.path));
          
          return (
            <Link 
              key={link.path}
              to={link.path} 
              className={`sidebar-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={20} />
              {link.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default Sidebar;
