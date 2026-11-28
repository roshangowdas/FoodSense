import React, { useState, useEffect } from 'react';
import { Card, CardBody, CardHeader } from '../../components/Card';
import Loading from '../../components/Loading';
import ErrorMessage from '../../components/ErrorMessage';
import Button from '../../components/Button';
import Modal from '../../components/Modal';
import { adminService } from '../../services/api';
import { UserPlus, Search, UploadCloud } from 'lucide-react';
import StudentForm from '../../components/StudentForm';
import StudentTable from '../../components/StudentTable';
import CsvUploadModal from '../../components/CsvUploadModal';

const Students = () => {
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [academicYearFilter, setAcademicYearFilter] = useState('');
  const [messTypeFilter, setMessTypeFilter] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  
  const [currentStudent, setCurrentStudent] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [studentMeals, setStudentMeals] = useState([]);
  const [loadingMeals, setLoadingMeals] = useState(false);

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    let filtered = students;

    if (searchQuery.trim()) {
      const lowerQuery = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (s) => 
          (s.usn && s.usn.toLowerCase().includes(lowerQuery)) || 
          (s.name && s.name.toLowerCase().includes(lowerQuery))
      );
    }

    if (academicYearFilter) {
      filtered = filtered.filter(s => String(s.academicYear || s.year) === String(academicYearFilter));
    }

    if (messTypeFilter) {
      filtered = filtered.filter(s => {
        if (s.messType === messTypeFilter) return true;
        if (messTypeFilter === 'Vegetarian' && s.foodPreference === 'Veg') return true;
        if (messTypeFilter === 'Non-Vegetarian' && s.foodPreference === 'Non-Veg') return true;
        return false;
      });
    }

    setFilteredStudents(filtered);
  }, [searchQuery, academicYearFilter, messTypeFilter, students]);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const res = await adminService.getStudents();
      setStudents(res.data || []);
      setError(null);
    } catch (err) {
      setError('Failed to fetch students data. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const displaySuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const handleOpenAdd = () => {
    setCurrentStudent(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (student) => {
    setCurrentStudent(student);
    setIsFormModalOpen(true);
  };

  const handleOpenView = async (student) => {
    setCurrentStudent(student);
    setIsViewModalOpen(true);
    setStudentMeals([]);
    
    try {
      setLoadingMeals(true);
      const res = await adminService.getStudentMeals(student.usn);
      setStudentMeals(res.data.meals || res.data || []);
    } catch (err) {
      console.error('Failed to fetch student meals', err);
    } finally {
      setLoadingMeals(false);
    }
  };

  const handleOpenDelete = (student) => {
    setCurrentStudent(student);
    setIsDeleteModalOpen(true);
  };

  const handleFormSubmit = async (formData) => {
    setIsSubmitting(true);
    setError(null);
    try {
      if (currentStudent) {
        // Edit mode
        await adminService.updateStudent(currentStudent.usn, formData);
        displaySuccess(`Successfully updated student ${formData.usn}`);
      } else {
        // Add mode
        await adminService.addStudent(formData);
        displaySuccess(`Successfully added student ${formData.usn}`);
      }
      setIsFormModalOpen(false);
      fetchStudents();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save student data.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!currentStudent) return;
    
    setIsSubmitting(true);
    try {
      await adminService.deleteStudent(currentStudent.usn);
      displaySuccess(`Successfully deleted student ${currentStudent.usn}`);
      setIsDeleteModalOpen(false);
      fetchStudents();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete student.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading && students.length === 0) return <Loading message="Loading students..." />;

  return (
    <>
      <div className="animate-fade-in">
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Manage Students</h1>
            <p className="text-secondary">View and manage registered students</p>
          </div>
          <div className="flex gap-3">
            <Button onClick={() => setIsCsvModalOpen(true)} variant="secondary" className="flex items-center gap-2">
              <UploadCloud size={18} />
              Bulk Upload CSV
            </Button>
            <Button onClick={handleOpenAdd} className="flex items-center gap-2">
              <UserPlus size={18} />
              Add Student
            </Button>
          </div>
        </div>

        {error && <div className="mb-4"><ErrorMessage message={error} /></div>}
        {successMsg && (
          <div className="mb-4 p-3 bg-green-50 text-green-700 border border-green-200 rounded-md">
            {successMsg}
          </div>
        )}

        <Card>
          <CardHeader 
            title="Student Directory" 
            action={
              <div className="flex flex-col sm:flex-row gap-3">
                <select
                  value={academicYearFilter}
                  onChange={(e) => setAcademicYearFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">All Years</option>
                  <option value="2023">2023</option>
                  <option value="2024">2024</option>
                  <option value="2025">2025</option>
                  <option value="2026">2026</option>
                </select>

                <select
                  value={messTypeFilter}
                  onChange={(e) => setMessTypeFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">All Mess Types</option>
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Non-Vegetarian">Non-Vegetarian</option>
                </select>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search size={16} className="text-gray-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search USN or Name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 pr-4 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full sm:w-48"
                  />
                </div>
              </div>
            }
          />
          <CardBody className="p-0 sm:p-6">
            <StudentTable 
              students={filteredStudents} 
              onEdit={handleOpenEdit} 
              onDelete={handleOpenDelete} 
              onViewDetails={handleOpenView} 
            />
          </CardBody>
        </Card>
      </div>

      {/* Add/Edit Form Modal */}
      <Modal 
        isOpen={isFormModalOpen} 
        onClose={() => !isSubmitting && setIsFormModalOpen(false)}
        title={currentStudent ? "Edit Student" : "Add New Student"}
      >
        <StudentForm 
          initialData={currentStudent} 
          onSubmit={handleFormSubmit}
          onCancel={() => setIsFormModalOpen(false)}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal 
        isOpen={isDeleteModalOpen} 
        onClose={() => !isSubmitting && setIsDeleteModalOpen(false)}
        title="Confirm Deletion"
      >
        <div className="flex flex-col gap-4">
          <p>
            Are you sure you want to delete student <strong>{currentStudent?.name} ({currentStudent?.usn})</strong>? 
            This action cannot be undone and will remove all associated meal history.
          </p>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" onClick={() => setIsDeleteModalOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteConfirm} disabled={isSubmitting}>
              {isSubmitting ? 'Deleting...' : 'Delete Student'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* View Details Modal */}
      <Modal 
        isOpen={isViewModalOpen} 
        onClose={() => setIsViewModalOpen(false)}
        title="Student Details"
      >
        {currentStudent ? (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-xs text-secondary uppercase font-semibold">Name</p>
                <p className="font-medium">{currentStudent.name}</p>
              </div>
              <div>
                <p className="text-xs text-secondary uppercase font-semibold">USN</p>
                <p className="font-medium">{currentStudent.usn}</p>
              </div>
              <div>
                <p className="text-xs text-secondary uppercase font-semibold">Department</p>
                <p className="font-medium">{currentStudent.department || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-secondary uppercase font-semibold">Academic Year</p>
                <p className="font-medium">{currentStudent.academicYear || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-secondary uppercase font-semibold">Mess Type</p>
                <p className="font-medium">{currentStudent.messType || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-secondary uppercase font-semibold">Meal Plan</p>
                <p className="font-medium">{currentStudent.mealPlan || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-secondary uppercase font-semibold">Status</p>
                <p className="font-medium">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${currentStudent.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {currentStudent.status || 'Active'}
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-2 border-t pt-4">
              <h4 className="text-md font-semibold mb-3">Recent Meal History</h4>
              {loadingMeals ? (
                <div className="py-4"><Loading message="Loading meals..." /></div>
              ) : studentMeals && studentMeals.length > 0 ? (
                <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-md">
                  <table className="min-w-full divide-y divide-gray-200 text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left font-medium text-gray-500">Date</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-500">Meal</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-500">Food Item</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-500">Qty (g)</th>
                        <th className="px-4 py-2 text-left font-medium text-gray-500">Type</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {studentMeals.map((meal) => (
                        <tr key={meal._id} className={meal.isExtra ? 'bg-orange-50' : ''}>
                          <td className="px-4 py-2 whitespace-nowrap">{new Date(meal.date).toLocaleDateString()}</td>
                          <td className="px-4 py-2 whitespace-nowrap">{meal.mealType}</td>
                          <td className="px-4 py-2">{meal.foodItem}</td>
                          <td className="px-4 py-2">{meal.quantity}</td>
                          <td className="px-4 py-2">
                            {meal.isExtra ? (
                              <span className="text-xs font-medium text-orange-600 bg-orange-100 px-2 py-1 rounded">Extra</span>
                            ) : (
                              <span className="text-xs text-gray-500">Regular</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-gray-500 italic py-2">No meal history found for this student.</p>
              )}
            </div>
            <div className="flex justify-end mt-4">
              <Button onClick={() => setIsViewModalOpen(false)}>Close</Button>
            </div>
          </div>
        ) : (
          <Loading message="Loading details..." />
        )}
      </Modal>

      {/* CSV Upload Modal */}
      <CsvUploadModal 
        isOpen={isCsvModalOpen} 
        onClose={() => setIsCsvModalOpen(false)} 
        onSuccess={() => {
          displaySuccess('Bulk students imported successfully!');
          fetchStudents();
        }} 
      />
    </>
  );
};

export default Students;
