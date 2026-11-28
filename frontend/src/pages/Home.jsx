import React from 'react';
import { Link } from 'react-router-dom';
import { Utensils, Users, ShieldCheck } from 'lucide-react';
import Button from '../components/Button';
import { Card, CardBody } from '../components/Card';

const Home = () => {
  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-white py-20 px-4 sm:px-6 lg:px-8 border-b border-gray-200">
          <div className="max-w-4xl mx-auto text-center animate-fade-in">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6 tracking-tight">
              Welcome to <span className="text-indigo-600" style={{color: 'var(--primary-color)'}}>FoodSense</span>
            </h1>
            <p className="text-xl text-gray-500 mb-10 max-w-2xl mx-auto">
              Intelligent college mess management system to track meals, reduce food waste, and streamline dining operations.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/student">
                <Button size="lg" className="w-full sm:w-auto">
                  <Users size={20} />
                  Student Portal
                </Button>
              </Link>
              <Link to="/admin">
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  <ShieldCheck size={20} />
                  Admin Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gray-50">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-3xl font-bold text-center mb-12">Core Features</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <Card>
                <CardBody className="flex flex-col items-center text-center p-8">
                  <div className="p-4 bg-indigo-100 rounded-full mb-4" style={{backgroundColor: 'rgba(79, 70, 229, 0.1)'}}>
                    <Utensils size={32} style={{color: 'var(--primary-color)'}} />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Meal Tracking</h3>
                  <p className="text-gray-500">Efficiently track and manage daily meal consumption for all registered students.</p>
                </CardBody>
              </Card>
              <Card>
                <CardBody className="flex flex-col items-center text-center p-8">
                  <div className="p-4 rounded-full mb-4" style={{backgroundColor: 'rgba(16, 185, 129, 0.1)'}}>
                    <ShieldCheck size={32} style={{color: 'var(--secondary-color)'}} />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Smart Verification</h3>
                  <p className="text-gray-500">Quick and secure USN-based verification system at mess entrances.</p>
                </CardBody>
              </Card>
              <Card>
                <CardBody className="flex flex-col items-center text-center p-8">
                  <div className="p-4 bg-amber-100 rounded-full mb-4" style={{backgroundColor: 'rgba(245, 158, 11, 0.1)'}}>
                    <Users size={32} style={{color: 'var(--warning-color)'}} />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Waste Reduction</h3>
                  <p className="text-gray-500">Monitor and analyze food waste data to optimize cooking quantities and reduce costs.</p>
                </CardBody>
              </Card>
            </div>
          </div>
        </section>
      </main>
      
      <footer className="bg-white py-8 border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-4 text-center text-gray-500">
          <p>&copy; {new Date().getFullYear()} FoodSense. A College Project.</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;
