import React from 'react';
import Table from './Table';
import { Edit, Trash, Eye } from 'lucide-react';

const StudentTable = ({ students, onEdit, onDelete, onViewDetails }) => {
  const columns = [
    { header: 'USN', accessor: 'usn' },
    { header: 'Name', accessor: 'name' },
    { header: 'Department', accessor: 'department' },
    { 
      header: 'Academic Year', 
      render: (row) => row.academicYear || row.year || 'N/A' 
    },
    { 
      header: 'Status', 
      render: (row) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${row.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {row.status || 'Active'}
        </span>
      )
    },
    { 
      header: 'Actions', 
      render: (row) => (
        <div className="flex gap-3">
          <button 
            onClick={() => onViewDetails(row)}
            className="text-indigo-600 hover:text-indigo-800 transition-colors"
            title="View Details"
          >
            <Eye size={18} />
          </button>
          <button 
            onClick={() => onEdit(row)}
            className="text-blue-600 hover:text-blue-800 transition-colors"
            title="Edit"
          >
            <Edit size={18} />
          </button>
          <button 
            onClick={() => onDelete(row)}
            className="text-red-600 hover:text-red-800 transition-colors"
            title="Delete"
          >
            <Trash size={18} />
          </button>
        </div>
      ) 
    }
  ];

  return <Table columns={columns} data={students} keyField="usn" />;
};

export default StudentTable;
