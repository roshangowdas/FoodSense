import React from 'react';

export const Card = ({ children, className = '' }) => {
  return <div className={`card ${className}`}>{children}</div>;
};

export const CardHeader = ({ title, action, className = '' }) => {
  return (
    <div className={`card-header flex items-center justify-between ${className}`}>
      <h3 className="card-title">{title}</h3>
      {action && <div>{action}</div>}
    </div>
  );
};

export const CardBody = ({ children, className = '' }) => {
  return <div className={`card-body ${className}`}>{children}</div>;
};
