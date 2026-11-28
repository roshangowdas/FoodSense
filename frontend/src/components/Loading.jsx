import React from 'react';

const Loading = ({ message = 'Loading...' }) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 gap-4">
      <div className="loading-spinner"></div>
      <p className="text-secondary">{message}</p>
    </div>
  );
};

export default Loading;
