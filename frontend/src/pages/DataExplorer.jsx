import React, { useContext, useState, useEffect } from 'react';
import { DataContext } from '../context/DataContext';
import DataTable from '../components/DataTable';
import EmptyState from '../components/EmptyState';
import { HiTableCells } from 'react-icons/hi2';
import { getData, getColumns } from '../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';

const DataExplorer = () => {
  const { datasetInfo, isDataLoaded } = useContext(DataContext);
  const [rows, setRows] = useState([]);
  const [columns, setColumns] = useState([]);
  const [colInfo, setColInfo] = useState([]);
  const [totalRows, setTotalRows] = useState(0);
  const [page, setPage] = useState(1);
  const [perPage] = useState(25);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('');
  const [sortOrder, setSortOrder] = useState('asc');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isDataLoaded) return;
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await getData({ page, per_page: perPage, search, sort_by: sortBy, sort_order: sortOrder });
        if (res.data.success) {
          const d = res.data.data;
          setRows(d.data || []);
          setTotalRows(d.pagination?.total_rows || 0);
          if (d.data && d.data.length > 0) {
            setColumns(Object.keys(d.data[0]));
          }
        }
      } catch (e) {
        toast.error('Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isDataLoaded, page, perPage, search, sortBy, sortOrder]);

  useEffect(() => {
    if (!isDataLoaded) return;
    getColumns().then(res => {
      if (res.data.success) setColInfo(res.data.data || []);
    }).catch(() => {});
  }, [isDataLoaded]);

  if (!isDataLoaded) {
    return <EmptyState icon={HiTableCells} title="No Data" message="Upload a dataset to explore it." />;
  }

  const handleSort = (col) => {
    if (sortBy === col) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(col);
      setSortOrder('asc');
    }
  };

  const totalPages = Math.ceil(totalRows / perPage);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Data Explorer</h1>
        <span className="text-sm text-gray-500">{totalRows.toLocaleString()} total rows</span>
      </div>

      {/* Column Info Panel */}
      {colInfo.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-900 text-left">
                <th className="p-3 font-semibold">Column</th>
                <th className="p-3 font-semibold">Data Type</th>
                <th className="p-3 font-semibold">Missing</th>
                <th className="p-3 font-semibold">Unique</th>
                <th className="p-3 font-semibold">Mean</th>
                <th className="p-3 font-semibold">Median</th>
                <th className="p-3 font-semibold">Min</th>
                <th className="p-3 font-semibold">Max</th>
              </tr>
            </thead>
            <tbody>
              {colInfo.map(ci => (
                <tr key={ci.name} className="border-t dark:border-gray-700">
                  <td className="p-3 font-medium">{ci.name}</td>
                  <td className="p-3"><span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded text-xs">{ci.dtype}</span></td>
                  <td className="p-3">{ci.missing > 0 ? <span className="text-red-500 font-medium">{ci.missing}</span> : <span className="text-green-500">0</span>}</td>
                  <td className="p-3">{ci.unique}</td>
                  <td className="p-3">{ci.mean != null ? Number(ci.mean).toFixed(2) : '—'}</td>
                  <td className="p-3">{ci.median != null ? Number(ci.median).toFixed(2) : '—'}</td>
                  <td className="p-3">{ci.min != null ? Number(ci.min).toFixed(2) : '—'}</td>
                  <td className="p-3">{ci.max != null ? Number(ci.max).toFixed(2) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Search */}
      <div className="flex items-center space-x-4">
        <input
          type="text"
          placeholder="Search data..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="flex-1 max-w-md px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 outline-none"
        />
      </div>

      {/* Data Table */}
      {loading ? <LoadingSpinner /> : (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-900">
                {columns.map(col => (
                  <th
                    key={col}
                    onClick={() => handleSort(col)}
                    className="p-3 text-left cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 whitespace-nowrap"
                  >
                    {col} {sortBy === col ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} className="border-t dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  {columns.map(col => (
                    <td key={col} className="p-3 whitespace-nowrap max-w-[200px] truncate">
                      {row[col] != null ? String(row[col]) : <span className="text-gray-400 italic">null</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          <div className="flex items-center justify-between p-4 border-t dark:border-gray-700">
            <span className="text-sm text-gray-500">
              Page {page} of {totalPages} ({totalRows} rows)
            </span>
            <div className="flex space-x-2">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page <= 1}
                className="px-3 py-1 border rounded disabled:opacity-50 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Previous
              </button>
              {[...Array(Math.min(5, totalPages))].map((_, i) => {
                const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
                if (p > totalPages) return null;
                return (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`px-3 py-1 border rounded ${p === page ? 'bg-blue-600 text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                  >
                    {p}
                  </button>
                );
              })}
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page >= totalPages}
                className="px-3 py-1 border rounded disabled:opacity-50 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DataExplorer;
