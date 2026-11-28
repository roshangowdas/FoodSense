import React, { createContext, useState, useEffect } from 'react';

export const StudentContext = createContext();

export const StudentProvider = ({ children }) => {
  const [student, setStudent] = useState(null);

  // On mount, check if there's a student in localStorage
  useEffect(() => {
    const storedStudent = localStorage.getItem('studentData');
    if (storedStudent) {
      try {
        setStudent(JSON.parse(storedStudent));
      } catch (e) {
        console.error('Failed to parse stored student data');
        localStorage.removeItem('studentData');
      }
    }
  }, []);

  const login = (studentData) => {
    setStudent(studentData);
    localStorage.setItem('studentData', JSON.stringify(studentData));
  };

  const logout = () => {
    setStudent(null);
    localStorage.removeItem('studentData');
    localStorage.removeItem('studentUsn'); // Cleanup old data if any
  };

  return (
    <StudentContext.Provider value={{ student, login, logout }}>
      {children}
    </StudentContext.Provider>
  );
};
