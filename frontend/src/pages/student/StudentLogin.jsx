import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardBody } from '../../components/Card';
import Button from '../../components/Button';
import ErrorMessage from '../../components/ErrorMessage';
import { Utensils, ArrowRight } from 'lucide-react';
import { studentService } from '../../services/api';
import { StudentContext } from '../../context/StudentContext';

const StudentLogin = () => {
  const [usn, setUsn] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const { login } = useContext(StudentContext);

  const handleLogin = async (e) => {
    e.preventDefault();
    
    // Basic validation
    if (!usn.trim()) {
      setError('Please enter your USN');
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await studentService.verifyStudent(usn.trim().toUpperCase());
      
      // Store student info in Context
      login(response.data);
      
      // Navigate to dashboard
      navigate('/student/dashboard');
    } catch (err) {
      if (err.response) {
        if (err.response.status === 404) {
          setError('Student not found. Please check your USN.');
        } else if (err.response.status === 400) {
          setError('Invalid USN format.');
        } else {
          setError('Server error. Please try again later.');
        }
      } else if (err.request) {
        setError('Network error. Unable to reach the server.');
      } else {
        setError('An unexpected error occurred.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container flex items-center justify-center min-h-[80vh] px-4">
      <div className="w-full max-w-md animate-fade-in">
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="p-4 bg-indigo-100 rounded-full mb-4" style={{backgroundColor: 'rgba(79, 70, 229, 0.1)'}}>
            <Utensils size={40} className="text-primary-color" style={{color: 'var(--primary-color)'}} />
          </div>
          <h1 className="text-3xl font-bold mb-2 text-primary-color">FoodSense</h1>
          <p className="text-secondary text-lg">Student Portal</p>
        </div>
        
        <Card className="border-t-4" style={{ borderTopColor: 'var(--primary-color)' }}>
          <CardBody className="p-8">
            <h2 className="text-xl font-semibold mb-6 text-center">Enter your USN</h2>
            
            <form onSubmit={handleLogin} className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <input
                  id="usn"
                  type="text"
                  placeholder="e.g. 1JB20CS001"
                  value={usn}
                  onChange={(e) => setUsn(e.target.value)}
                  className="p-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full text-center text-lg uppercase tracking-wider"
                  style={{ borderColor: 'var(--border-color)' }}
                  autoComplete="off"
                  disabled={loading}
                />
              </div>
              
              {error && <ErrorMessage message={error} />}
              
              <Button type="submit" size="lg" className="w-full mt-2 justify-center" disabled={loading}>
                {loading ? 'Verifying...' : (
                  <>
                    Continue
                    <ArrowRight size={20} />
                  </>
                )}
              </Button>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default StudentLogin;
