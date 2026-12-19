import React, { useContext, useState, useRef } from 'react';
import { DataContext } from '../context/DataContext';
import EmptyState from '../components/EmptyState';
import { HiPresentationChartLine, HiArrowDownTray } from 'react-icons/hi2';
import { getVisualization } from '../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  BarChart, Bar, LineChart, Line, ScatterChart, Scatter,
  PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#6366f1', '#84cc16'];

const Visualization = () => {
  const { datasetInfo, isDataLoaded } = useContext(DataContext);
  const [chartType, setChartType] = useState('bar');
  const [xCol, setXCol] = useState('');
  const [yCol, setYCol] = useState('');
  const [colorCol, setColorCol] = useState('');
  const [chartData, setChartData] = useState(null);
  const [chartFormat, setChartFormat] = useState('json');
  const [base64Img, setBase64Img] = useState('');
  const [loading, setLoading] = useState(false);
  const chartRef = useRef(null);

  if (!isDataLoaded) return <EmptyState icon={HiPresentationChartLine} title="No Data" message="Upload a dataset first." />;

  const columnNames = datasetInfo?.column_names || [];

  const handleGenerate = async () => {
    if (!xCol && !['heatmap', 'pairplot'].includes(chartType)) {
      return toast.error('Please select X axis column');
    }
    if (['bar', 'line', 'scatter', 'area'].includes(chartType) && !yCol) {
      return toast.error('Please select Y axis column');
    }

    setLoading(true);
    setChartData(null);
    setBase64Img('');
    try {
      const res = await getVisualization({
        chart_type: chartType,
        x_column: xCol,
        y_column: yCol,
        color_column: colorCol || null,
      });
      if (res.data.success) {
        const d = res.data.data;
        if (d.type === 'base64') {
          setBase64Img(d.data);
          setChartFormat('base64');
        } else {
          setChartData(d.data);
          setChartFormat('json');
        }
        toast.success('Chart generated!');
      } else {
        toast.error(res.data.error || 'Failed to generate chart');
      }
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to generate chart');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (base64Img) {
      const link = document.createElement('a');
      link.href = `data:image/png;base64,${base64Img}`;
      link.download = `chart_${chartType}.png`;
      link.click();
    } else if (chartRef.current) {
      const svg = chartRef.current.querySelector('svg');
      if (svg) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const data = new XMLSerializer().serializeToString(svg);
        const img = new Image();
        img.onload = () => {
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.fillStyle = 'white';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
          const link = document.createElement('a');
          link.href = canvas.toDataURL('image/png');
          link.download = `chart_${chartType}.png`;
          link.click();
        };
        img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(data)));
      }
    }
  };

  const renderChart = () => {
    if (!chartData || chartFormat !== 'json') return null;

    const commonProps = { width: '100%', height: '100%' };

    switch (chartType) {
      case 'bar':
        return (
          <ResponsiveContainer {...commonProps}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={xCol} tick={{fontSize: 11}} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey={yCol} fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        );
      case 'line':
        return (
          <ResponsiveContainer {...commonProps}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={xCol} tick={{fontSize: 11}} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey={yCol} stroke="#3b82f6" dot={chartData.length < 100} />
            </LineChart>
          </ResponsiveContainer>
        );
      case 'scatter':
        return (
          <ResponsiveContainer {...commonProps}>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={xCol} name={xCol} type="number" />
              <YAxis dataKey={yCol} name={yCol} type="number" />
              <Tooltip cursor={{strokeDasharray: '3 3'}} />
              <Legend />
              <Scatter name={`${xCol} vs ${yCol}`} data={chartData} fill="#3b82f6" />
            </ScatterChart>
          </ResponsiveContainer>
        );
      case 'pie':
        return (
          <ResponsiveContainer {...commonProps}>
            <PieChart>
              <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={120} label={({name, percent}) => `${name}: ${(percent*100).toFixed(0)}%`}>
                {chartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        );
      case 'histogram':
        return (
          <ResponsiveContainer {...commonProps}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="bin_start" tick={{fontSize: 11}} tickFormatter={v => Number(v).toFixed(1)} />
              <YAxis />
              <Tooltip labelFormatter={v => `Bin: ${Number(v).toFixed(2)}`} />
              <Bar dataKey="count" fill="#8b5cf6" />
            </BarChart>
          </ResponsiveContainer>
        );
      case 'area':
        return (
          <ResponsiveContainer {...commonProps}>
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={xCol} tick={{fontSize: 11}} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Area type="monotone" dataKey={yCol} stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
            </AreaChart>
          </ResponsiveContainer>
        );
      case 'box':
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-900">
                  <th className="p-3 text-left">Group</th>
                  <th className="p-3 text-right">Min</th>
                  <th className="p-3 text-right">Q1</th>
                  <th className="p-3 text-right">Median</th>
                  <th className="p-3 text-right">Q3</th>
                  <th className="p-3 text-right">Max</th>
                </tr>
              </thead>
              <tbody>
                {chartData.map((d, i) => (
                  <tr key={i} className="border-t dark:border-gray-700">
                    <td className="p-3 font-medium">{d.name}</td>
                    <td className="p-3 text-right font-mono">{Number(d.min).toFixed(2)}</td>
                    <td className="p-3 text-right font-mono">{Number(d.q1).toFixed(2)}</td>
                    <td className="p-3 text-right font-mono font-bold text-blue-600">{Number(d.median).toFixed(2)}</td>
                    <td className="p-3 text-right font-mono">{Number(d.q3).toFixed(2)}</td>
                    <td className="p-3 text-right font-mono">{Number(d.max).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      default:
        return null;
    }
  };

  const chartTypes = [
    { value: 'bar', label: 'Bar Chart' },
    { value: 'line', label: 'Line Chart' },
    { value: 'scatter', label: 'Scatter Plot' },
    { value: 'pie', label: 'Pie Chart' },
    { value: 'histogram', label: 'Histogram' },
    { value: 'box', label: 'Box Plot' },
    { value: 'area', label: 'Area Chart' },
    { value: 'heatmap', label: 'Correlation Heatmap' },
    { value: 'pairplot', label: 'Pair Plot' },
    { value: 'distribution', label: 'Distribution Plot' },
    { value: 'violin', label: 'Violin Plot' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Visualization Studio</h1>

      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium mb-1">Chart Type</label>
            <select className="w-full border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg" value={chartType} onChange={e => setChartType(e.target.value)}>
              {chartTypes.map(ct => <option key={ct.value} value={ct.value}>{ct.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">X Axis</label>
            <select className="w-full border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg" value={xCol} onChange={e => setXCol(e.target.value)}>
              <option value="">Select Column</option>
              {columnNames.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Y Axis</label>
            <select className="w-full border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg" value={yCol} onChange={e => setYCol(e.target.value)}>
              <option value="">Select Column</option>
              {columnNames.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Color / Group</label>
            <select className="w-full border dark:border-gray-600 dark:bg-gray-700 p-2 rounded-lg" value={colorCol} onChange={e => setColorCol(e.target.value)}>
              <option value="">None</option>
              {columnNames.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium h-[42px]"
          >
            {loading ? 'Generating...' : '📊 Generate Chart'}
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 min-h-[500px]">
        {(chartData || base64Img) && (
          <div className="flex justify-end mb-2">
            <button onClick={handleDownload} className="flex items-center space-x-1 px-3 py-1 text-sm border rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
              <HiArrowDownTray className="w-4 h-4" />
              <span>Download PNG</span>
            </button>
          </div>
        )}

        {loading && <div className="flex items-center justify-center h-96"><LoadingSpinner message="Generating chart..." /></div>}

        {!loading && chartFormat === 'base64' && base64Img && (
          <div className="flex justify-center">
            <img src={`data:image/png;base64,${base64Img}`} alt="Chart" className="max-w-full max-h-[600px] object-contain" />
          </div>
        )}

        {!loading && chartFormat === 'json' && chartData && (
          <div ref={chartRef} className="h-[450px]">
            {renderChart()}
          </div>
        )}

        {!loading && !chartData && !base64Img && (
          <div className="flex items-center justify-center h-96 text-gray-400">
            <div className="text-center">
              <HiPresentationChartLine className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg">Select chart options and click "Generate Chart"</p>
              <p className="text-sm mt-2">Supports interactive Recharts for basic charts and Matplotlib for advanced visualizations</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Visualization;
