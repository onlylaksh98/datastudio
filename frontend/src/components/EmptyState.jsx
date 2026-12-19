import React from 'react';

const EmptyState = ({ icon: Icon, title, message, actionLabel, onAction }) => (
  <div className="flex flex-col items-center justify-center p-12 text-center h-full">
    {Icon && <Icon className="w-16 h-16 text-gray-400 dark:text-gray-600 mb-4" />}
    <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">{title}</h2>
    <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md">{message}</p>
    {actionLabel && onAction && (
      <button 
        onClick={onAction}
        className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export default EmptyState;
