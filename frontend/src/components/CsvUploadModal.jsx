import React, { useState } from 'react';
import { adminService } from '../services/api';
import { UploadCloud, CheckCircle2, AlertCircle, Download, X } from 'lucide-react';
import Button from './Button';
import Loading from './Loading';

const CsvUploadModal = ({ isOpen, onClose, onSuccess }) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [previewData, setPreviewData] = useState(null); // { validRecords: [], invalidRecords: [] }
  const [importing, setImporting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    setError('');
    const selected = e.target.files[0];
    if (selected && selected.type !== 'text/csv' && !selected.name.endsWith('.csv')) {
      setError('Please select a valid CSV file.');
      setFile(null);
      return;
    }
    setFile(selected);
    setPreviewData(null);
  };

  const handleUpload = async () => {
    if (!file) return;
    
    setLoading(true);
    setError('');
    
    try {
      const formData = new FormData();
      formData.append('csvFile', file);
      
      const res = await adminService.uploadStudentCsv(formData);
      setPreviewData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to parse and preview CSV.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!previewData || previewData.validRecords.length === 0) return;
    
    setImporting(true);
    setError('');
    
    try {
      const res = await adminService.importBulkStudents({ students: previewData.validRecords });
      setSuccessMsg(res.data.message);
      
      setTimeout(() => {
        onSuccess();
        handleClose();
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to import students.');
    } finally {
      setImporting(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setPreviewData(null);
    setError('');
    setSuccessMsg('');
    setLoading(false);
    setImporting(false);
    onClose();
  };

  const downloadSample = () => {
    const headers = "usn,firstName,lastName,department,academicYear,messType,mealPlan,status\n";
    const sampleRow = "1NC24CS001,John,Doe,CS,2024,Vegetarian,All Meals,Active\n";
    const blob = new Blob([headers + sampleRow], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample_students.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-fade-in-up">
        
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <UploadCloud className="text-indigo-600" />
            Bulk Upload Students (CSV)
          </h2>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 transition-colors" disabled={importing}>
            <X size={24} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded flex items-center gap-2">
              <AlertCircle size={20} />
              {error}
            </div>
          )}

          {successMsg && (
            <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-500 text-green-700 rounded flex items-center gap-2">
              <CheckCircle2 size={20} />
              {successMsg}
            </div>
          )}

          {!previewData ? (
            <div className="space-y-6">
              <div className="bg-indigo-50/50 p-6 rounded-lg border border-indigo-100">
                <h3 className="font-semibold text-indigo-900 mb-2">Instructions</h3>
                <ul className="list-disc list-inside text-sm text-indigo-800 space-y-1 mb-4">
                  <li>Upload a CSV file containing student records.</li>
                  <li>Ensure the headers exactly match the required schema.</li>
                  <li>Duplicate USNs (both inside the CSV and against the database) will be rejected.</li>
                </ul>
                <button 
                  onClick={downloadSample}
                  className="flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-800 font-medium"
                >
                  <Download size={16} />
                  Download Sample CSV
                </button>
              </div>

              <div className="border-2 border-dashed border-gray-300 rounded-lg p-10 flex flex-col items-center justify-center bg-gray-50 hover:bg-gray-100 transition-colors">
                <UploadCloud size={48} className="text-gray-400 mb-4" />
                <p className="text-gray-600 mb-2">Select a CSV file to upload</p>
                <input 
                  type="file" 
                  accept=".csv"
                  onChange={handleFileChange}
                  className="block w-full max-w-sm text-sm text-gray-500
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-full file:border-0
                    file:text-sm file:font-semibold
                    file:bg-indigo-50 file:text-indigo-700
                    hover:file:bg-indigo-100 cursor-pointer"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="flex-1 bg-green-50 border border-green-200 p-4 rounded-lg flex items-center gap-3">
                  <div className="bg-green-100 p-2 rounded-full text-green-600"><CheckCircle2 size={24} /></div>
                  <div>
                    <p className="text-sm text-green-800 font-medium">Valid Records</p>
                    <p className="text-2xl font-bold text-green-900">{previewData.validRecords.length}</p>
                  </div>
                </div>
                <div className="flex-1 bg-red-50 border border-red-200 p-4 rounded-lg flex items-center gap-3">
                  <div className="bg-red-100 p-2 rounded-full text-red-600"><AlertCircle size={24} /></div>
                  <div>
                    <p className="text-sm text-red-800 font-medium">Invalid Records</p>
                    <p className="text-2xl font-bold text-red-900">{previewData.invalidRecords.length}</p>
                  </div>
                </div>
              </div>

              {previewData.invalidRecords.length > 0 && (
                <div>
                  <h3 className="font-semibold text-red-800 mb-2 border-b pb-2">Issues Found ({previewData.invalidRecords.length})</h3>
                  <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-md bg-white">
                    <table className="min-w-full divide-y divide-gray-200 text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left font-medium text-gray-500">Row</th>
                          <th className="px-4 py-2 text-left font-medium text-gray-500">USN</th>
                          <th className="px-4 py-2 text-left font-medium text-gray-500">Reason</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {previewData.invalidRecords.map((item, idx) => (
                          <tr key={idx} className="bg-red-50/30">
                            <td className="px-4 py-2 font-medium">{item.row}</td>
                            <td className="px-4 py-2">{item.data.usn || 'N/A'}</td>
                            <td className="px-4 py-2 text-red-600">{item.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">These records will be skipped during import.</p>
                </div>
              )}

              {previewData.validRecords.length > 0 && (
                <div>
                  <h3 className="font-semibold text-green-800 mb-2 border-b pb-2">Ready for Import ({previewData.validRecords.length})</h3>
                  <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-md bg-white">
                    <table className="min-w-full divide-y divide-gray-200 text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left font-medium text-gray-500">USN</th>
                          <th className="px-4 py-2 text-left font-medium text-gray-500">Name</th>
                          <th className="px-4 py-2 text-left font-medium text-gray-500">Dept</th>
                          <th className="px-4 py-2 text-left font-medium text-gray-500">Type</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {previewData.validRecords.slice(0, 10).map((record, idx) => (
                          <tr key={idx}>
                            <td className="px-4 py-2 font-medium">{record.usn}</td>
                            <td className="px-4 py-2">{record.firstName} {record.lastName}</td>
                            <td className="px-4 py-2">{record.department}</td>
                            <td className="px-4 py-2">{record.messType}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {previewData.validRecords.length > 10 && (
                      <div className="px-4 py-2 bg-gray-50 text-center text-xs text-gray-500 font-medium border-t">
                        ...and {previewData.validRecords.length - 10} more records.
                      </div>
                    )}
                  </div>
                </div>
              )}

            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
          <Button variant="secondary" onClick={handleClose} disabled={loading || importing}>
            Cancel
          </Button>
          
          {!previewData ? (
            <Button onClick={handleUpload} disabled={!file || loading} className="min-w-[140px]">
              {loading ? <Loading size="sm" color="white" /> : 'Upload & Preview'}
            </Button>
          ) : (
            <Button 
              onClick={handleImport} 
              disabled={importing || previewData.validRecords.length === 0} 
              className="min-w-[140px] bg-green-600 hover:bg-green-700"
            >
              {importing ? <Loading size="sm" color="white" /> : `Import ${previewData.validRecords.length} Records`}
            </Button>
          )}
        </div>

      </div>
    </div>
  );
};

export default CsvUploadModal;
