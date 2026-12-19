import React, { useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataContext } from '../context/DataContext';
import FileDropzone from '../components/FileDropzone';
import { uploadFile, loadSample, getDatasetHistory, loadHistoryDataset, deleteHistoryDataset } from '../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { 
  HiBeaker, HiUsers, HiCube, HiHeart, HiChartBar,
  HiClock, HiTrash, HiArrowPath, HiCheck, HiDocumentText, HiUser, HiCircleStack
} from 'react-icons/hi2';

const sampleInfo = {
  iris: { desc: 'Classic flower classification (150 rows, 5 cols)', icon: HiBeaker },
  titanic: { desc: 'Passenger survival prediction (891 rows, 11 cols)', icon: HiUsers },
  wine: { desc: 'Wine quality classification (178 rows, 14 cols)', icon: HiCube },
  breast_cancer: { desc: 'Cancer diagnosis (569 rows, 31 cols)', icon: HiHeart },
  diabetes: { desc: 'Disease progression regression (442 rows, 11 cols)', icon: HiChartBar },
};

const Upload = () => {
  const { datasetInfo, setDatasetInfo } = useContext(DataContext);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loadingDatasetId, setLoadingDatasetId] = useState(null);

  const fetchHistory = async () => {
    try {
      setLoadingHistory(true);
      const res = await getDatasetHistory();
      if (res.data.success) {
        setHistory(res.data.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleSuccess = (responseData) => {
    const info = responseData.data;
    setDatasetInfo(info);
    setUploadResult(info);
    toast.success(`Dataset loaded! ${info.rows} rows × ${info.columns} columns`);
    fetchHistory();
  };

  const handleFileUpload = async (file) => {
    setLoading(true);
    setUploadResult(null);
    try {
      const res = await uploadFile(file);
      if (res.data.success) {
        handleSuccess(res.data);
      } else {
        toast.error(res.data.error || 'Upload failed');
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to upload file');
    } finally {
      setLoading(false);
    }
  };

  const handleSampleLoad = async (name) => {
    setLoading(true);
    setUploadResult(null);
    try {
      const res = await loadSample(name);
      if (res.data.success) {
        handleSuccess(res.data);
      } else {
        toast.error(res.data.error || 'Failed to load sample');
      }
    } catch (error) {
      toast.error('Failed to load sample dataset');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadFromHistory = async (item) => {
    try {
      setLoadingDatasetId(item.id);
      const res = await loadHistoryDataset(item.id);
      if (res.data.success) {
        setDatasetInfo(res.data.data);
        setUploadResult(res.data.data);
        toast.success(`Loaded "${item.filename}" (${res.data.data.rows} rows)`);
      } else {
        toast.error(res.data.error || 'Failed to load dataset');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load dataset from history');
    } finally {
      setLoadingDatasetId(null);
    }
  };

  const handleDeleteHistory = async (item, e) => {
    e.stopPropagation();
    if (!window.confirm(`Delete "${item.filename}" from history?`)) return;
    try {
      const res = await deleteHistoryDataset(item.id);
      if (res.data.success) {
        toast.success('Dataset removed from history');
        setHistory(prev => prev.filter(h => h.id !== item.id));
      } else {
        toast.error(res.data.error || 'Failed to delete dataset');
      }
    } catch (err) {
      toast.error('Failed to delete dataset');
    }
  };

  const formatDate = (isoString) => {
    if (!isoString) return '';
    try {
      return new Date(isoString).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return isoString;
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Upload Dataset</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Upload CSV datasets, try standard sample datasets, or resume from saved history</p>
      </div>

      {/* Upload Zone */}
      <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Upload a CSV File</h2>
        {loading ? (
          <LoadingSpinner message="Loading dataset..." />
        ) : (
          <FileDropzone onFileSelected={handleFileUpload} />
        )}
      </div>

      {uploadResult && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-6 rounded-xl">
          <div className="flex items-center space-x-2 mb-3">
            <span className="text-green-600 text-xl font-bold">✓</span>
            <h3 className="text-lg font-semibold text-green-700 dark:text-green-400">Dataset loaded successfully</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div><span className="text-gray-500">Rows:</span> <span className="font-bold">{uploadResult.rows?.toLocaleString()}</span></div>
            <div><span className="text-gray-500">Columns:</span> <span className="font-bold">{uploadResult.columns}</span></div>
            <div><span className="text-gray-500">Missing:</span> <span className="font-bold">{uploadResult.missing_values}</span></div>
            <div><span className="text-gray-500">Duplicates:</span> <span className="font-bold">{uploadResult.duplicates}</span></div>
          </div>
          <button onClick={() => navigate('/')} className="mt-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium cursor-pointer">
            Go to Dashboard →
          </button>
        </div>
      )}

      {/* Dataset Upload History */}
      <div className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <HiClock className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Dataset Upload History</h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                  <HiCircleStack className="w-3 h-3" />
                  MongoDB Stored
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">All datasets previously uploaded and who uploaded them</p>
            </div>
          </div>
          <button
            onClick={fetchHistory}
            disabled={loadingHistory}
            className="text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 text-gray-600 dark:text-gray-300 font-medium cursor-pointer"
          >
            <HiArrowPath className={`w-3.5 h-3.5 ${loadingHistory ? 'animate-spin' : ''}`} />
            Refresh History
          </button>
        </div>

        {history.length === 0 ? (
          <div className="text-center py-8 border border-dashed border-gray-200 dark:border-gray-700 rounded-xl text-gray-500 dark:text-gray-400 text-sm">
            <HiDocumentText className="w-10 h-10 mx-auto mb-2 text-gray-400" />
            <p className="font-medium">No datasets uploaded yet</p>
            <p className="text-xs text-gray-400 mt-0.5">Upload a CSV or try a sample above to start recording history</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700/50 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="px-4 py-3">Dataset Name</th>
                  <th className="px-4 py-3">Uploaded By</th>
                  <th className="px-4 py-3">Dimensions</th>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {history.map((item) => {
                  const isActive = datasetInfo?.filename === item.filename || datasetInfo?.filename === item.saved_filename;
                  const isItemLoading = loadingDatasetId === item.id;
                  return (
                    <tr key={item.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center space-x-2.5">
                          <HiDocumentText className="w-5 h-5 text-blue-500 shrink-0" />
                          <div className="min-w-0">
                            <span className="font-semibold text-gray-900 dark:text-white truncate block">
                              {item.filename}
                            </span>
                            <span className="inline-block px-1.5 py-0.2 text-[10px] uppercase font-bold rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                              {item.source}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center space-x-1.5">
                          <HiUser className="w-4 h-4 text-gray-400 shrink-0" />
                          <div className="text-xs">
                            <span className="font-medium text-gray-900 dark:text-gray-100 block">
                              {item.uploaded_by?.name || 'User'}
                            </span>
                            <span className="text-gray-400 truncate block text-[11px]">
                              {item.uploaded_by?.email || ''}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-600 dark:text-gray-300">
                        {item.rows?.toLocaleString()} rows × {item.columns} cols
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                        {item.file_size_formatted || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400">
                        {formatDate(item.timestamp)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center space-x-2">
                          {isActive ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300">
                              <HiCheck className="w-3.5 h-3.5" />
                              Active
                            </span>
                          ) : (
                            <button
                              onClick={() => handleLoadFromHistory(item)}
                              disabled={isItemLoading}
                              className="px-3 py-1 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-600 dark:text-blue-400 font-medium text-xs rounded-md transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {isItemLoading ? 'Loading...' : 'Load'}
                            </button>
                          )}
                          <button
                            onClick={(e) => handleDeleteHistory(item, e)}
                            title="Delete from history"
                            className="p-1 text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer rounded"
                          >
                            <HiTrash className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Sample Datasets */}
      <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Or try a sample dataset</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(sampleInfo).map(([name, info]) => {
            const Icon = info.icon;
            return (
              <button
                key={name}
                onClick={() => handleSampleLoad(name)}
                disabled={loading}
                className="text-left border border-gray-200 dark:border-gray-700 p-5 rounded-lg hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <div className="flex items-center space-x-3 mb-2">
                  <Icon className="w-6 h-6 text-blue-600" />
                  <h3 className="font-semibold text-lg capitalize text-gray-900 dark:text-white">{name.replace('_', ' ')}</h3>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400">{info.desc}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Upload;
