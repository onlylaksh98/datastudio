import React, { useContext } from 'react';
import { DataContext } from '../context/DataContext';
import EmptyState from '../components/EmptyState';
import { HiArrowDownTray, HiTableCells, HiChartBar, HiDocumentText, HiCpuChip } from 'react-icons/hi2';
import { exportData } from '../services/api';
import toast from 'react-hot-toast';

const Export = () => {
  const { isDataLoaded, modelResults } = useContext(DataContext);

  if (!isDataLoaded) return <EmptyState icon={HiArrowDownTray} title="No Data" message="Upload a dataset first." />;

  const handleExport = async (type, filename) => {
    try {
      const res = await exportData(type);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`${filename} downloaded!`);
    } catch (e) {
      toast.error('Export failed');
    }
  };

  const options = [
    { type: 'csv', title: 'Cleaned Dataset', desc: 'Download the current dataset as a CSV file', icon: HiTableCells, file: 'cleaned_data.csv', color: 'green' },
    { type: 'stats', title: 'Statistical Summary', desc: 'Download descriptive statistics as JSON', icon: HiChartBar, file: 'statistics.json', color: 'blue' },
    { type: 'report', title: 'Analysis Report', desc: 'Download a full analysis report as text', icon: HiDocumentText, file: 'analysis_report.txt', color: 'purple' },
    { type: 'model', title: 'Model Results', desc: 'Download trained model metrics as JSON', icon: HiCpuChip, file: 'model_results.json', color: 'amber', disabled: modelResults.length === 0 },
  ];

  const colorClasses = {
    green: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 hover:bg-green-100',
    blue: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 hover:bg-blue-100',
    purple: 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800 hover:bg-purple-100',
    amber: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800 hover:bg-amber-100',
  };

  const iconColors = {
    green: 'text-green-600',
    blue: 'text-blue-600',
    purple: 'text-purple-600',
    amber: 'text-amber-600',
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Export Results</h1>
      <p className="text-gray-500">Download your data, analysis, and model results.</p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {options.map(opt => (
          <div key={opt.type} className={`p-6 rounded-xl border ${colorClasses[opt.color]} transition-colors ${opt.disabled ? 'opacity-50' : ''}`}>
            <div className="flex items-start space-x-4">
              <opt.icon className={`w-10 h-10 ${iconColors[opt.color]} flex-shrink-0`} />
              <div className="flex-1">
                <h3 className="text-lg font-bold mb-1">{opt.title}</h3>
                <p className="text-sm text-gray-500 mb-4">{opt.desc}</p>
                <button 
                  onClick={() => handleExport(opt.type, opt.file)}
                  disabled={opt.disabled}
                  className="flex items-center space-x-2 px-4 py-2 bg-gray-900 dark:bg-white dark:text-gray-900 text-white rounded-lg font-medium hover:bg-gray-700 dark:hover:bg-gray-200 disabled:opacity-50"
                >
                  <HiArrowDownTray className="w-4 h-4" />
                  <span>Download</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Export;
