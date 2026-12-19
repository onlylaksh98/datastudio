import React, { useContext, useState, useEffect } from 'react';
import { DataContext } from '../context/DataContext';
import EmptyState from '../components/EmptyState';
import { HiWrench } from 'react-icons/hi2';
import { cleanData, getSummary, getColumns } from '../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';

const DataCleaning = () => {
  const { datasetInfo, setDatasetInfo, isDataLoaded } = useContext(DataContext);
  const [activeTab, setActiveTab] = useState('missing');
  const [selectedCol, setSelectedCol] = useState('');
  const [method, setMethod] = useState('');
  const [colInfo, setColInfo] = useState([]);
  const [loading, setLoading] = useState(false);
  const [outlierResult, setOutlierResult] = useState(null);

  useEffect(() => {
    if (!isDataLoaded) return;
    getColumns().then(res => {
      if (res.data.success) setColInfo(res.data.data || []);
    }).catch(() => {});
  }, [isDataLoaded, datasetInfo]);

  if (!isDataLoaded) return <EmptyState icon={HiWrench} title="No Data" message="Upload a dataset first." />;

  const columnNames = datasetInfo?.column_names || [];
  const numCols = colInfo.filter(c => c.dtype && (c.dtype.includes('int') || c.dtype.includes('float'))).map(c => c.name);
  const colsWithMissing = colInfo.filter(c => c.missing > 0);

  const refreshData = async () => {
    const res = await getSummary();
    if (res.data.success) setDatasetInfo(res.data.data);
    const colRes = await getColumns();
    if (colRes.data.success) setColInfo(colRes.data.data || []);
  };

  const handleClean = async (action, params) => {
    setLoading(true);
    try {
      const res = await cleanData(action, params);
      if (res.data.success) {
        await refreshData();
        toast.success('Operation successful!');
      } else {
        toast.error(res.data.error || 'Operation failed');
      }
    } catch (e) {
      toast.error(e.response?.data?.error || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDetectOutliers = async () => {
    if (!selectedCol || !method) return toast.error('Select column and method');
    setLoading(true);
    try {
      const res = await cleanData('detect_outliers', { column: selectedCol, method });
      if (res.data.success) {
        setOutlierResult(res.data.data.outliers_info);
        toast.success(`Found ${res.data.data.outliers_info.count} outliers`);
      } else {
        toast.error(res.data.error || 'Detection failed');
      }
    } catch (e) {
      toast.error(e.response?.data?.error || 'Detection failed');
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'missing', label: 'Missing Values' },
    { id: 'duplicates', label: 'Duplicates' },
    { id: 'types', label: 'Data Types' },
    { id: 'outliers', label: 'Outliers' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Data Cleaning</h1>
      
      <div className="flex space-x-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg w-fit">
        {tabs.map(tab => (
          <button 
            key={tab.id}
            onClick={() => { setActiveTab(tab.id); setOutlierResult(null); }}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab.id 
                ? 'bg-white dark:bg-gray-700 shadow-sm text-blue-600' 
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        {loading && <LoadingSpinner message="Processing..." />}

        {!loading && activeTab === 'missing' && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">Handle Missing Values</h3>
            
            {colsWithMissing.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm mb-4">
                  <thead><tr className="bg-gray-50 dark:bg-gray-900"><th className="p-3 text-left">Column</th><th className="p-3 text-left">Missing Count</th><th className="p-3 text-left">Type</th></tr></thead>
                  <tbody>
                    {colsWithMissing.map(c => (
                      <tr key={c.name} className="border-t dark:border-gray-700">
                        <td className="p-3 font-medium">{c.name}</td>
                        <td className="p-3 text-red-500 font-medium">{c.missing}</td>
                        <td className="p-3 text-gray-500">{c.dtype}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-green-600 font-medium">✓ No missing values found!</p>
            )}

            <div className="flex flex-wrap gap-4 items-end">
              <div>
                <label className="block text-sm font-medium mb-1">Column</label>
                <select className="border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg w-48" value={selectedCol} onChange={e => setSelectedCol(e.target.value)}>
                  <option value="">Select Column</option>
                  {colsWithMissing.map(c => <option key={c.name} value={c.name}>{c.name} ({c.missing} missing)</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Method</label>
                <select className="border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg w-48" value={method} onChange={e => setMethod(e.target.value)}>
                  <option value="">Select Method</option>
                  <option value="remove">Remove Rows</option>
                  <option value="mean">Fill with Mean</option>
                  <option value="median">Fill with Median</option>
                  <option value="mode">Fill with Mode</option>
                  <option value="ffill">Forward Fill</option>
                  <option value="bfill">Backward Fill</option>
                </select>
              </div>
              <button 
                onClick={() => handleClean('handle_missing', { column: selectedCol, method })}
                disabled={!selectedCol || !method}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50 hover:bg-blue-700 font-medium"
              >
                Apply
              </button>
              <button 
                onClick={() => { if (method) handleClean('handle_missing_all', { method }); else toast.error('Select a method'); }}
                disabled={!method || colsWithMissing.length === 0}
                className="px-4 py-2 bg-green-600 text-white rounded-lg disabled:opacity-50 hover:bg-green-700 font-medium"
              >
                Fix All Columns
              </button>
            </div>
          </div>
        )}

        {!loading && activeTab === 'duplicates' && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Remove Duplicates</h3>
            <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
              <p className="text-lg">Duplicate Rows: <span className={`font-bold ${datasetInfo.duplicates > 0 ? 'text-red-500' : 'text-green-500'}`}>{datasetInfo.duplicates}</span></p>
            </div>
            <button 
              onClick={() => handleClean('remove_duplicates', {})}
              disabled={datasetInfo.duplicates === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50 hover:bg-blue-700 font-medium"
            >
              Remove Duplicates
            </button>
          </div>
        )}

        {!loading && activeTab === 'types' && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Convert Data Types</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="bg-gray-50 dark:bg-gray-900"><th className="p-3 text-left">Column</th><th className="p-3 text-left">Current Type</th><th className="p-3 text-left">Convert To</th><th className="p-3 text-left">Action</th></tr></thead>
                <tbody>
                  {colInfo.map(c => (
                    <tr key={c.name} className="border-t dark:border-gray-700">
                      <td className="p-3 font-medium">{c.name}</td>
                      <td className="p-3"><span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded text-xs">{c.dtype}</span></td>
                      <td className="p-3">
                        <select
                          className="border dark:border-gray-600 dark:bg-gray-700 p-1.5 rounded text-sm"
                          id={`type-${c.name}`}
                          defaultValue=""
                        >
                          <option value="">Select</option>
                          <option value="int">Integer</option>
                          <option value="float">Float</option>
                          <option value="str">String</option>
                          <option value="bool">Boolean</option>
                          <option value="datetime">Date</option>
                        </select>
                      </td>
                      <td className="p-3">
                        <button
                          onClick={() => {
                            const sel = document.getElementById(`type-${c.name}`);
                            if (sel.value) handleClean('convert_type', { column: c.name, target_type: sel.value });
                            else toast.error('Select a target type');
                          }}
                          className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                        >
                          Convert
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loading && activeTab === 'outliers' && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Detect & Remove Outliers</h3>
            <div className="flex flex-wrap gap-4 items-end">
              <div>
                <label className="block text-sm font-medium mb-1">Numerical Column</label>
                <select className="border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg w-48" value={selectedCol} onChange={e => setSelectedCol(e.target.value)}>
                  <option value="">Select Column</option>
                  {numCols.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Method</label>
                <select className="border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg w-48" value={method} onChange={e => setMethod(e.target.value)}>
                  <option value="">Select Method</option>
                  <option value="iqr">IQR</option>
                  <option value="zscore">Z-Score</option>
                </select>
              </div>
              <button onClick={handleDetectOutliers} disabled={!selectedCol || !method} className="px-4 py-2 bg-amber-600 text-white rounded-lg disabled:opacity-50 hover:bg-amber-700 font-medium">
                Detect
              </button>
              <button 
                onClick={() => handleClean('remove_outliers', { column: selectedCol, method })}
                disabled={!selectedCol || !method}
                className="px-4 py-2 bg-red-600 text-white rounded-lg disabled:opacity-50 hover:bg-red-700 font-medium"
              >
                Remove Outliers
              </button>
            </div>
            {outlierResult && (
              <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                <p className="font-medium">Found <span className="text-amber-600 font-bold text-lg">{outlierResult.count}</span> outliers in column "{selectedCol}" using {method.toUpperCase()} method.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default DataCleaning;
