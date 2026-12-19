import React, { useContext, useState, useEffect } from 'react';
import { DataContext } from '../context/DataContext';
import EmptyState from '../components/EmptyState';
import { HiChartBar } from 'react-icons/hi2';
import { getStatistics } from '../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const Statistics = () => {
  const { datasetInfo, isDataLoaded } = useContext(DataContext);
  const [activeTab, setActiveTab] = useState('descriptive');
  const [stats, setStats] = useState(null);
  const [corrData, setCorrData] = useState(null);
  const [distData, setDistData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [corrMethod, setCorrMethod] = useState('pearson');
  const [distCol, setDistCol] = useState('');
  const [error, setError] = useState('');

  const numCols = datasetInfo?.column_names?.filter(c => {
    const dt = datasetInfo.dtypes?.[c] || '';
    return dt.includes('int') || dt.includes('float');
  }) || [];

  useEffect(() => {
    if (!isDataLoaded) return;
    setError('');
    if (activeTab === 'descriptive') fetchDescriptive();
    if (activeTab === 'correlation') fetchCorrelation();
  }, [isDataLoaded, activeTab, corrMethod]);

  const fetchDescriptive = async () => {
    setLoading(true);
    setStats(null);
    setError('');
    try {
      const res = await getStatistics('descriptive', {});
      if (res.data.success && res.data.data) {
        const data = res.data.data;
        if (Object.keys(data).length > 0) {
          setStats(data);
        } else {
          setError('No numeric columns found for descriptive statistics.');
        }
      } else {
        setError(res.data.error || 'No statistics returned.');
      }
    } catch (e) {
      const msg = e.response?.data?.error || 'Failed to load statistics. Make sure a dataset is loaded.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const fetchCorrelation = async () => {
    setLoading(true);
    setCorrData(null);
    setError('');
    try {
      const res = await getStatistics('correlation', { method: corrMethod });
      if (res.data.success && res.data.data) {
        const data = res.data.data;
        if (Object.keys(data).length > 0) {
          setCorrData(data);
        } else {
          setError('No numeric columns found for correlation analysis.');
        }
      } else {
        setError(res.data.error || 'No correlation data returned.');
      }
    } catch (e) {
      const msg = e.response?.data?.error || 'Failed to load correlation data.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const fetchDistribution = async (col) => {
    setLoading(true);
    setDistData(null);
    setError('');
    try {
      const res = await getStatistics('distribution', { column: col });
      if (res.data.success && res.data.data) {
        setDistData(res.data.data);
      } else {
        setError(res.data.error || 'No distribution data returned.');
      }
    } catch (e) {
      const msg = e.response?.data?.error || 'Failed to load distribution data.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  if (!isDataLoaded) return <EmptyState icon={HiChartBar} title="No Data" message="Upload a dataset first." />;

  const statKeys = ['mean', 'median', 'mode', 'variance', 'std', 'min', 'max', 'q25', 'q50', 'q75', 'skewness', 'kurtosis'];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Statistical Analysis</h1>
      
      <div className="flex space-x-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg w-fit">
        {['descriptive', 'correlation', 'distribution'].map(tab => (
          <button 
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors capitalize ${
              activeTab === tab ? 'bg-white dark:bg-gray-700 shadow-sm text-blue-600' : 'text-gray-600 dark:text-gray-400'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        {loading ? <LoadingSpinner message="Calculating statistics..." /> : (
          <>
            {error && (
              <div className="text-center py-8">
                <p className="text-red-500 text-lg">{error}</p>
                <button onClick={() => { if (activeTab === 'descriptive') fetchDescriptive(); else if (activeTab === 'correlation') fetchCorrelation(); }} className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  Retry
                </button>
              </div>
            )}

            {activeTab === 'descriptive' && stats && !error && (
              <div className="overflow-x-auto">
                <div className="mb-4">
                  <p className="text-sm text-gray-500">Showing descriptive statistics for <strong>{Object.keys(stats).length}</strong> numeric columns</p>
                </div>
                <table className="w-full text-sm whitespace-nowrap">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-900">
                      <th className="p-3 text-left font-semibold sticky left-0 bg-gray-50 dark:bg-gray-900 z-10">Column</th>
                      {statKeys.map(k => <th key={k} className="p-3 text-right font-semibold capitalize">{k}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(stats).map(([col, vals]) => (
                      <tr key={col} className="border-t dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <td className="p-3 font-medium sticky left-0 bg-white dark:bg-gray-800 z-10">{col}</td>
                        {statKeys.map(k => (
                          <td key={k} className="p-3 text-right font-mono text-sm">
                            {vals[k] != null ? Number(vals[k]).toFixed(4) : '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'correlation' && corrData && !error && (
              <div>
                <div className="mb-4 flex items-center space-x-3">
                  <span className="font-medium text-sm">Method:</span>
                  <select className="border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg" value={corrMethod} onChange={e => setCorrMethod(e.target.value)}>
                    <option value="pearson">Pearson</option>
                    <option value="spearman">Spearman</option>
                    <option value="kendall">Kendall</option>
                  </select>
                </div>
                <div className="overflow-x-auto">
                  <table className="text-sm border-collapse">
                    <thead>
                      <tr>
                        <th className="p-2 border dark:border-gray-600 sticky left-0 bg-white dark:bg-gray-800 z-10"></th>
                        {Object.keys(corrData).map(col => (
                          <th key={col} className="p-2 border dark:border-gray-600 font-medium text-xs" style={{writingMode: 'vertical-lr', maxWidth: '40px'}}>{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Object.keys(corrData).map(row => (
                        <tr key={row}>
                          <th className="p-2 border dark:border-gray-600 font-medium text-left text-xs whitespace-nowrap sticky left-0 bg-white dark:bg-gray-800 z-10">{row}</th>
                          {Object.keys(corrData).map(col => {
                            const val = corrData[row]?.[col];
                            const num = val != null ? Number(val) : 0;
                            const absNum = Math.abs(num);
                            const bg = num > 0
                              ? `rgba(59, 130, 246, ${absNum * 0.8})`
                              : `rgba(239, 68, 68, ${absNum * 0.8})`;
                            const textColor = absNum > 0.5 ? 'white' : undefined;
                            return (
                              <td key={col} className="p-2 border dark:border-gray-600 text-center font-mono text-xs" style={{ backgroundColor: bg, color: textColor, minWidth: '50px' }}>
                                {val != null ? num.toFixed(2) : '—'}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'distribution' && !error && (
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <span className="font-medium text-sm">Column:</span>
                  <select
                    className="border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg min-w-[200px]"
                    value={distCol}
                    onChange={e => { setDistCol(e.target.value); if (e.target.value) fetchDistribution(e.target.value); }}
                  >
                    <option value="">Select a numerical column</option>
                    {numCols.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                {distData && (
                  <div className="space-y-6">
                    {distData.stats && (
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-center">
                          <p className="text-sm text-gray-500">Mean</p>
                          <p className="text-xl font-bold">{Number(distData.stats.mean).toFixed(4)}</p>
                        </div>
                        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg text-center">
                          <p className="text-sm text-gray-500">Std Dev</p>
                          <p className="text-xl font-bold">{Number(distData.stats.std).toFixed(4)}</p>
                        </div>
                        <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg text-center">
                          <p className="text-sm text-gray-500">Min</p>
                          <p className="text-xl font-bold">{Number(distData.stats.min).toFixed(4)}</p>
                        </div>
                        <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg text-center">
                          <p className="text-sm text-gray-500">Max</p>
                          <p className="text-xl font-bold">{Number(distData.stats.max).toFixed(4)}</p>
                        </div>
                      </div>
                    )}
                    {distData.histogram && (
                      <div>
                        <h4 className="font-semibold mb-2">Histogram</h4>
                        <div className="h-72">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={distData.histogram.counts.map((count, i) => ({
                              bin: `${Number(distData.histogram.bins[i]).toFixed(1)}`,
                              count
                            }))}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="bin" tick={{fontSize: 11}} />
                              <YAxis />
                              <Tooltip />
                              <Bar dataKey="count" fill="#3b82f6" />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    )}
                    {distData.boxplot && (
                      <div>
                        <h4 className="font-semibold mb-2">Box Plot Summary</h4>
                        <div className="grid grid-cols-5 gap-3 text-center text-sm">
                          <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded"><p className="text-gray-500">Min (Whisker)</p><p className="font-bold">{Number(distData.boxplot.lower_whisker).toFixed(2)}</p></div>
                          <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded"><p className="text-gray-500">Q1</p><p className="font-bold">{Number(distData.boxplot.q1).toFixed(2)}</p></div>
                          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded"><p className="text-gray-500">Median</p><p className="font-bold text-blue-600">{Number(distData.boxplot.median).toFixed(2)}</p></div>
                          <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded"><p className="text-gray-500">Q3</p><p className="font-bold">{Number(distData.boxplot.q3).toFixed(2)}</p></div>
                          <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded"><p className="text-gray-500">Max (Whisker)</p><p className="font-bold">{Number(distData.boxplot.upper_whisker).toFixed(2)}</p></div>
                        </div>
                        {distData.boxplot.outliers?.length > 0 && (
                          <p className="mt-2 text-sm text-amber-600">⚠ {distData.boxplot.outliers.length} outliers detected</p>
                        )}
                      </div>
                    )}
                    {distData.value_counts && (
                      <div>
                        <h4 className="font-semibold mb-2">Value Counts</h4>
                        <div className="h-72">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={Object.entries(distData.value_counts).map(([name, count]) => ({ name, count }))}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="name" tick={{fontSize: 11}} />
                              <YAxis />
                              <Tooltip />
                              <Bar dataKey="count" fill="#8b5cf6" />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Statistics;
