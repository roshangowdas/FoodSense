import React, { useState, useEffect } from 'react';
import Button from './Button';

const StudentForm = ({ initialData = null, onSubmit, onCancel, isLoading = false }) => {
  const [formData, setFormData] = useState({
    usn: '',
    firstName: '',
    lastName: '',
    department: '',
    academicYear: '',
    messType: '',
    mealPlan: '',
    status: 'Active'
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialData) {
      const nameParts = (initialData.name || '').trim().split(' ');
      const fName = initialData.firstName || nameParts[0] || '';
      const lName = initialData.lastName || nameParts.slice(1).join(' ') || nameParts[0] || '';
      let mType = initialData.messType || '';
      if (!mType && initialData.foodPreference) {
        mType = (initialData.foodPreference === 'Veg' || initialData.foodPreference === 'Vegetarian') ? 'Vegetarian' : 'Non-Vegetarian';
      }

      setFormData({
        usn: initialData.usn || '',
        firstName: fName,
        lastName: lName,
        department: initialData.department || '',
        academicYear: initialData.academicYear || String(initialData.year || ''),
        messType: mType,
        mealPlan: initialData.mealPlan || 'All Meals',
        status: initialData.status || 'Active'
      });
    }
  }, [initialData]);

  const validate = () => {
    const newErrors = {};
    if (!formData.usn.trim()) newErrors.usn = 'USN is required';
    if (!formData.firstName.trim()) newErrors.firstName = 'First Name is required';
    if (!formData.lastName.trim()) newErrors.lastName = 'Last Name is required';
    if (!formData.department) newErrors.department = 'Department is required';
    if (!formData.academicYear) newErrors.academicYear = 'Academic Year is required';
    if (!formData.messType) newErrors.messType = 'Mess Type is required';
    if (!formData.mealPlan) newErrors.mealPlan = 'Meal Plan is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      const normalizedData = {
        ...formData,
        usn: formData.usn.toUpperCase().trim(),
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim()
      };
      onSubmit(normalizedData);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium">USN <span className="text-red-600">*</span></label>
        <input 
          type="text" 
          name="usn"
          value={formData.usn}
          onChange={handleChange}
          className={`p-2 border rounded-md uppercase ${errors.usn ? 'border-red-600' : 'border-gray-300'}`} 
          placeholder="e.g. 1JB20CS001" 
          disabled={!!initialData || isLoading}
        />
        {errors.usn && <p className="text-xs text-red-600">{errors.usn}</p>}
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">First Name <span className="text-red-600">*</span></label>
          <input 
            type="text" 
            name="firstName"
            value={formData.firstName}
            onChange={handleChange}
            className={`p-2 border rounded-md ${errors.firstName ? 'border-red-600' : 'border-gray-300'}`} 
            placeholder="John" 
            disabled={isLoading}
          />
          {errors.firstName && <p className="text-xs text-red-600">{errors.firstName}</p>}
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">Last Name <span className="text-red-600">*</span></label>
          <input 
            type="text" 
            name="lastName"
            value={formData.lastName}
            onChange={handleChange}
            className={`p-2 border rounded-md ${errors.lastName ? 'border-red-600' : 'border-gray-300'}`} 
            placeholder="Doe" 
            disabled={isLoading}
          />
          {errors.lastName && <p className="text-xs text-red-600">{errors.lastName}</p>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">Department <span className="text-red-600">*</span></label>
          <select
            name="department"
            value={formData.department}
            onChange={handleChange}
            className={`p-2 border rounded-md ${errors.department ? 'border-red-600' : 'border-gray-300'}`}
            disabled={isLoading}
          >
            <option value="">Select Department</option>
            <option value="CS">Computer Science (CS)</option>
            <option value="IS">Information Science (IS)</option>
            <option value="EC">Electronics (EC)</option>
            <option value="AIML">Artificial Intelligence (AIML)</option>
            <option value="DS">Data Science (DS)</option>
          </select>
          {errors.department && <p className="text-xs text-red-600">{errors.department}</p>}
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">Academic Year <span className="text-red-600">*</span></label>
          <select
            name="academicYear"
            value={formData.academicYear}
            onChange={handleChange}
            className={`p-2 border rounded-md ${errors.academicYear ? 'border-red-600' : 'border-gray-300'}`}
            disabled={isLoading}
          >
            <option value="">Select Year</option>
            <option value="2023">2023</option>
            <option value="2024">2024</option>
            <option value="2025">2025</option>
            <option value="2026">2026</option>
          </select>
          {errors.academicYear && <p className="text-xs text-red-600">{errors.academicYear}</p>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">Mess Type <span className="text-red-600">*</span></label>
          <select
            name="messType"
            value={formData.messType}
            onChange={handleChange}
            className={`p-2 border rounded-md ${errors.messType ? 'border-red-600' : 'border-gray-300'}`}
            disabled={isLoading}
          >
            <option value="">Select Mess Type</option>
            <option value="Vegetarian">Vegetarian</option>
            <option value="Non-Vegetarian">Non-Vegetarian</option>
          </select>
            {errors.messType && <p className="text-xs text-red-600">{errors.messType}</p>}
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">Meal Plan <span className="text-red-600">*</span></label>
          <select
            name="mealPlan"
            value={formData.mealPlan}
            onChange={handleChange}
            className={`p-2 border rounded-md ${errors.mealPlan ? 'border-red-600' : 'border-gray-300'}`}
            disabled={isLoading}
          >
            <option value="">Select Meal Plan</option>
            <option value="All Meals">All Meals</option>
            <option value="Breakfast & Lunch">Breakfast & Lunch</option>
            <option value="Lunch & Dinner">Lunch & Dinner</option>
            <option value="Custom">Custom</option>
          </select>
          {errors.mealPlan && <p className="text-xs text-red-600">{errors.mealPlan}</p>}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium">Student Status <span className="text-red-600">*</span></label>
        <select
          name="status"
          value={formData.status}
          onChange={handleChange}
          className="p-2 border border-gray-300 rounded-md"
          disabled={isLoading}
        >
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      <div className="flex justify-end gap-3 mt-4">
        <Button variant="outline" type="button" onClick={onCancel} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Saving...' : (initialData ? 'Update Student' : 'Save Student')}
        </Button>
      </div>
    </form>
  );
};

export default StudentForm;
