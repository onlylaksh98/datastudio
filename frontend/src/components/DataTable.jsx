import React from 'react';

const DataTable = ({ columns, data, totalRows, page, perPage, onPageChange, onSort, sortBy, sortOrder, onSearch }) => {
  const totalPages = Math.ceil(totalRows / perPage);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden flex flex-col h-full">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
        <input 
          type="text" 
          placeholder="Search..." 
          onChange={(e) => onSearch && onSearch(e.target.value)}
          className="border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100"
        />
        <span className="text-sm text-gray-500 dark:text-gray-400">Total Rows: {totalRows}</span>
      </div>
      <div className="overflow-x-auto flex-1">
        {data.length === 0 ? (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400">No data available</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400 text-sm">
              <tr>
                {columns.map(col => (
                  <th 
                    key={col} 
                    className="p-3 font-medium cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={() => onSort && onSort(col)}
                  >
                    {col} {sortBy === col ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-gray-200 dark:divide-gray-700">
              {data.map((row, i) => (
                <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  {columns.map(col => (
                    <td key={col} className="p-3 truncate max-w-xs">{row[col]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-900">
        <div className="text-sm text-gray-500 dark:text-gray-400">
          Page {page} of {totalPages}
        </div>
        <div className="space-x-2">
          <button 
            disabled={page <= 1} 
            onClick={() => onPageChange(page - 1)}
            className="px-3 py-1 rounded border border-gray-300 dark:border-gray-600 disabled:opacity-50"
          >
            Prev
          </button>
          <button 
            disabled={page >= totalPages} 
            onClick={() => onPageChange(page + 1)}
            className="px-3 py-1 rounded border border-gray-300 dark:border-gray-600 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};

export default DataTable;
