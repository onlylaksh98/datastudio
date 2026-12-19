import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HiDocumentArrowUp, HiTableCells, HiExclamationCircle, HiDocumentDuplicate, HiCalculator, HiTag, HiCircleStack, HiSparkles, HiPaperAirplane } from 'react-icons/hi2';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { DataContext } from '../context/DataContext';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import { autoAnalyze, aiAnalyze, aiAsk } from '../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

const Dashboard = () => {
  const { datasetInfo, isDataLoaded } = useContext(DataContext);
  const navigate = useNavigate();
  const [analyzing, setAnalyzing] = useState(false);
  const [insights, setInsights] = useState([]);
  // AI state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState('');
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState([]);

  if (!isDataLoaded) {
    return (
      <EmptyState 
        icon={HiDocumentArrowUp} 
        title="Welcome to DataSci Studio" 
        message="Upload a dataset to get started with analysis, visualization, and machine learning."
        actionLabel="Upload Dataset"
        onAction={() => navigate('/upload')}
      />
    );
  }

  const handleAutoAnalyze = async () => {
    setAnalyzing(true);
    try {
      const res = await autoAnalyze();
      if (res.data.success) {
        setInsights(res.data.data.insights || []);
        toast.success('Analysis complete!');
      } else {
        toast.error(res.data.error || 'Analysis failed');
      }
    } catch (error) {
      toast.error('Failed to run auto analysis');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAiAnalyze = async () => {
    setAiLoading(true);
    setAiResult('');
    try {
      const res = await aiAnalyze();
      if (res.data.success) {
        setAiResult(res.data.data.analysis);
        toast.success('AI Analysis complete!');
      } else {
        const errMsg = res.data.error || 'AI analysis failed';
        setAiResult(`⚠️ ${errMsg}\n\nPlease configure a valid Gemini API key in Settings.`);
        toast.error(errMsg);
      }
    } catch (error) {
      const errMsg = error.response?.data?.error || 'Failed to run AI analysis. Check your Gemini API key in Settings.';
      setAiResult(`⚠️ ${errMsg}\n\nYou can set your Gemini API key in the Settings page.`);
      toast.error(errMsg);
    } finally {
      setAiLoading(false);
    }
  };

  const handleAiAsk = async (e) => {
    e?.preventDefault();
    if (!question.trim()) return;
    const q = question.trim();
    setQuestion('');
    setChatHistory(prev => [...prev, { role: 'user', text: q }]);
    setAiLoading(true);
    try {
      const res = await aiAsk(q);
      if (res.data.success) {
        setChatHistory(prev => [...prev, { role: 'ai', text: res.data.data.answer }]);
      } else {
        setChatHistory(prev => [...prev, { role: 'ai', text: `⚠️ ${res.data.error}` }]);
      }
    } catch (error) {
      const errMsg = error.response?.data?.error || 'Failed to get AI response. Check your Gemini API key in Settings.';
      setChatHistory(prev => [...prev, { role: 'ai', text: `⚠️ ${errMsg}` }]);
    } finally {
      setAiLoading(false);
    }
  };

  const info = datasetInfo;
  const memoryKB = ((info.memory_usage || 0) / 1024).toFixed(1);

  const dtypes = info.dtypes || {};
  const typeCountMap = {};
  Object.values(dtypes).forEach(t => {
    const simplified = t.includes('int') ? 'Integer' : t.includes('float') ? 'Float' : t.includes('object') ? 'String' : t.includes('bool') ? 'Boolean' : t.includes('date') ? 'Date' : t;
    typeCountMap[simplified] = (typeCountMap[simplified] || 0) + 1;
  });
  const typeData = Object.entries(typeCountMap).map(([name, value]) => ({ name, value }));
  const columnNames = info.column_names || [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="text-gray-500 dark:text-gray-400">Dataset: <span className="font-medium text-gray-900 dark:text-gray-100">{info.filename || 'Untitled'}</span></p>
      
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4">
        <StatCard icon={HiTableCells} title="Rows" value={info.rows?.toLocaleString()} />
        <StatCard icon={HiTableCells} title="Columns" value={info.columns} />
        <StatCard icon={HiExclamationCircle} title="Missing" value={info.missing_values} />
        <StatCard icon={HiDocumentDuplicate} title="Duplicates" value={info.duplicates} />
        <StatCard icon={HiCalculator} title="Numerical" value={info.numerical_columns} />
        <StatCard icon={HiTag} title="Categorical" value={info.categorical_columns} />
        <StatCard icon={HiCircleStack} title="Memory" value={`${memoryKB} KB`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold mb-4">Data Types Distribution</h3>
          {typeData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={typeData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({name, value}) => `${name}: ${value}`}>
                    {typeData.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="text-gray-500">No type data available</p>}
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold mb-4">Column Overview</h3>
          <div className="max-h-64 overflow-y-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b dark:border-gray-700">
                  <th className="p-2">Column</th>
                  <th className="p-2">Type</th>
                </tr>
              </thead>
              <tbody>
                {columnNames.map(col => (
                  <tr key={col} className="border-b dark:border-gray-700">
                    <td className="p-2 font-medium">{col}</td>
                    <td className="p-2 text-gray-500">{dtypes[col] || 'unknown'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Auto Insights */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Auto Insights</h3>
          <button 
            onClick={handleAutoAnalyze}
            disabled={analyzing}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium"
          >
            {analyzing ? 'Analyzing...' : '✨ Auto Analyze'}
          </button>
        </div>
        {analyzing ? (
          <LoadingSpinner message="Analyzing your dataset..." />
        ) : insights.length > 0 ? (
          <ul className="space-y-3">
            {insights.map((insight, i) => (
              <li key={i} className="flex items-start space-x-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <span className="text-blue-500 font-bold mt-0.5">💡</span>
                <span className="text-gray-700 dark:text-gray-300">{insight}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-gray-500">Click "Auto Analyze" to generate insights from your dataset.</p>
        )}
      </div>

      {/* Gemini AI Analysis */}
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 p-6 rounded-xl shadow-sm border border-purple-200 dark:border-purple-800">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center space-x-2">
            <HiSparkles className="w-6 h-6 text-purple-600" />
            <h3 className="text-lg font-semibold">🤖 Gemini AI Analysis</h3>
          </div>
          <button 
            onClick={handleAiAnalyze}
            disabled={aiLoading}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 font-medium"
          >
            {aiLoading && !chatHistory.length ? 'Thinking...' : '🧠 AI Deep Analysis'}
          </button>
        </div>
        
        {aiLoading && !chatHistory.length && !aiResult && <LoadingSpinner message="Gemini is analyzing your dataset..." />}
        
        {aiResult && (
          <div className="p-4 bg-white dark:bg-gray-800 rounded-lg mb-4 max-h-96 overflow-y-auto">
            <div className="prose dark:prose-invert prose-sm max-w-none whitespace-pre-wrap text-gray-700 dark:text-gray-300">
              {aiResult}
            </div>
          </div>
        )}

        {/* AI Chat Q&A */}
        <div className="mt-4">
          <h4 className="font-medium text-sm text-gray-600 dark:text-gray-400 mb-2">Ask AI about your data:</h4>
          
          {chatHistory.length > 0 && (
            <div className="space-y-3 mb-4 max-h-80 overflow-y-auto p-3 bg-white dark:bg-gray-800 rounded-lg">
              {chatHistory.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-3 rounded-lg text-sm whitespace-pre-wrap ${
                    msg.role === 'user' 
                      ? 'bg-blue-600 text-white rounded-br-none' 
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-bl-none'
                  }`}>
                    {msg.role === 'ai' && <span className="font-semibold text-purple-600 dark:text-purple-400 block mb-1">🤖 Gemini</span>}
                    {msg.text}
                  </div>
                </div>
              ))}
              {aiLoading && (
                <div className="flex justify-start">
                  <div className="p-3 bg-gray-100 dark:bg-gray-700 rounded-lg rounded-bl-none">
                    <span className="animate-pulse text-gray-500">Thinking...</span>
                  </div>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleAiAsk} className="flex space-x-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., What are the most important features? Which columns have outliers?"
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-800 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
              disabled={aiLoading}
            />
            <button
              type="submit"
              disabled={aiLoading || !question.trim()}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
            >
              <HiPaperAirplane className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
