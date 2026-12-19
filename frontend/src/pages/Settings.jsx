import React, { useContext, useState, useEffect } from 'react';
import { DataContext } from '../context/DataContext';
import { getAiStatus, setAiKey, getAdminStatus, updateMongoUri } from '../services/api';
import toast from 'react-hot-toast';
import { 
  HiSparkles, HiKey, HiCheckCircle, HiExclamationTriangle, HiArrowTopRightOnSquare,
  HiSun, HiMoon, HiComputerDesktop, HiSwatch, HiCircleStack, HiArrowPath, HiShieldCheck
} from 'react-icons/hi2';

const Settings = () => {
  const { theme, setTheme, darkMode, toggleDarkMode, setDatasetInfo, setModelResults } = useContext(DataContext);
  const [keyInput, setKeyInput] = useState('');
  const [keyStatus, setKeyStatus] = useState(null);
  const [savingKey, setSavingKey] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(true);

  // MongoDB state for Admin
  const [mongoInfo, setMongoInfo] = useState(null);
  const [loadingMongo, setLoadingMongo] = useState(false);
  const [mongoUriInput, setMongoUriInput] = useState('');
  const [savingMongoUri, setSavingMongoUri] = useState(false);

  // Check if current user is admin
  const currentUser = (() => {
    try {
      const stored = localStorage.getItem('datasci_user');
      return stored ? JSON.parse(stored) : null;
    } catch (e) {
      return null;
    }
  })();
  const isAdmin = currentUser?.role === 'admin' || currentUser?.email === 'admin@datasci.com';

  const fetchStatus = async () => {
    try {
      setLoadingStatus(true);
      const res = await getAiStatus();
      if (res.data.success) {
        setKeyStatus(res.data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingStatus(false);
    }
  };

  const fetchMongoStatus = async () => {
    try {
      setLoadingMongo(true);
      const res = await getAdminStatus();
      if (res.data.success) {
        setMongoInfo(res.data.data.mongo);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingMongo(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    fetchMongoStatus();
  }, []);

  const handleSaveKey = async (e) => {
    e.preventDefault();
    if (!keyInput.trim()) {
      toast.error('Please enter an API key');
      return;
    }
    setSavingKey(true);
    try {
      const res = await setAiKey(keyInput.trim());
      if (res.data.success) {
        toast.success('Gemini API key saved successfully!');
        setKeyInput('');
        setKeyStatus(res.data.data.status);
      } else {
        toast.error(res.data.error || 'Failed to save API key');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save API key');
    } finally {
      setSavingKey(false);
    }
  };

  const handleSaveMongoUri = async (e) => {
    e.preventDefault();
    if (!mongoUriInput.trim()) {
      toast.error('Please enter a MongoDB connection URI');
      return;
    }
    setSavingMongoUri(true);
    try {
      const res = await updateMongoUri(mongoUriInput.trim());
      if (res.data.success) {
        toast.success('MongoDB connection updated & verified successfully!');
        setMongoInfo(res.data.data);
        setMongoUriInput('');
      } else {
        toast.error(res.data.error || 'Failed to connect to MongoDB');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to connect to MongoDB');
    } finally {
      setSavingMongoUri(false);
    }
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to clear the current dataset and all models?')) {
      setDatasetInfo(null);
      setModelResults([]);
      toast.success('Dataset and models reset.');
    }
  };

  const themeOptions = [
    {
      id: 'light',
      label: 'Light Mode',
      desc: 'Clean & crisp interface for bright environments',
      icon: HiSun,
      iconColor: 'text-amber-500 bg-amber-100 dark:bg-amber-900/30',
      activeBorder: 'border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/50 dark:bg-blue-950/20'
    },
    {
      id: 'dark',
      label: 'Dark Mode',
      desc: 'High contrast dark theme, comfortable on the eyes',
      icon: HiMoon,
      iconColor: 'text-indigo-400 bg-indigo-100 dark:bg-indigo-900/40',
      activeBorder: 'border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/50 dark:bg-blue-950/20'
    },
    {
      id: 'system',
      label: 'System Sync',
      desc: 'Automatically synchronizes with your device theme',
      icon: HiComputerDesktop,
      iconColor: 'text-gray-500 bg-gray-100 dark:bg-gray-700',
      activeBorder: 'border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/50 dark:bg-blue-950/20'
    }
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings &amp; Preferences</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manage appearance, theme display, database connections, and workspace options</p>
      </div>

      {/* 1. Theme & Appearance Configuration (Highlighted Requirement) */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <HiSwatch className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Theme &amp; Appearance</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">Choose between Light Mode, Dark Mode, or System Synchronized Theme</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 capitalize">
              Current: {theme} Mode {darkMode ? '(Dark Active)' : '(Light Active)'}
            </span>
          </div>
        </div>

        {/* Quick Mode Switcher Bar */}
        <div className="flex items-center justify-center p-1.5 bg-gray-100 dark:bg-gray-700/60 rounded-xl max-w-md mx-auto">
          <button
            type="button"
            onClick={() => {
              setTheme('light');
              toast.success('Switched to Light Mode');
            }}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              theme === 'light'
                ? 'bg-white dark:bg-gray-800 text-amber-600 shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <HiSun className="w-4 h-4 text-amber-500" />
            <span>Light</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTheme('dark');
              toast.success('Switched to Dark Mode');
            }}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              theme === 'dark'
                ? 'bg-white dark:bg-gray-800 text-indigo-500 shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <HiMoon className="w-4 h-4 text-indigo-400" />
            <span>Dark</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTheme('system');
              toast.success('Switched to System Mode');
            }}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              theme === 'system'
                ? 'bg-white dark:bg-gray-800 text-blue-600 shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <HiComputerDesktop className="w-4 h-4 text-gray-500" />
            <span>Auto</span>
          </button>
        </div>

        {/* Visual Theme Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const isSelected = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setTheme(opt.id);
                  toast.success(`Switched to ${opt.label}`);
                }}
                className={`flex flex-col text-left p-4 rounded-xl border transition-all duration-200 cursor-pointer relative ${
                  isSelected
                    ? opt.activeBorder
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 bg-white dark:bg-gray-800'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-2">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${opt.iconColor}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  {isSelected && (
                    <span className="flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/40 px-2 py-0.5 rounded-full">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
                      Active
                    </span>
                  )}
                </div>
                <h4 className="font-semibold text-sm text-gray-900 dark:text-white">{opt.label}</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">{opt.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Quick Toggle Row */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-700/60">
          <div className="flex items-center space-x-2">
            {darkMode ? <HiMoon className="w-4 h-4 text-indigo-400" /> : <HiSun className="w-4 h-4 text-amber-500" />}
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Quick Dark Mode Switch ({darkMode ? 'On' : 'Off'})
            </span>
          </div>
          <button 
            type="button"
            onClick={toggleDarkMode}
            className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 cursor-pointer ${
              darkMode ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-600'
            }`}
          >
            <div className={`w-4 h-4 bg-white rounded-full transition-transform duration-200 ${
              darkMode ? 'translate-x-6' : ''
            }`}></div>
          </button>
        </div>
      </div>

      {/* 2. MongoDB Database & Storage (For Admin & System Persistence) */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-emerald-200 dark:border-emerald-800/60 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <HiCircleStack className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">MongoDB Database Connection</h3>
                {isAdmin && (
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300 flex items-center gap-1">
                    <HiShieldCheck className="w-3 h-3" /> Admin Config
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Stores user dataset upload history, online user activity, and accounts
              </p>
            </div>
          </div>
          <button
            onClick={fetchMongoStatus}
            disabled={loadingMongo}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-900/30 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer"
          >
            <HiArrowPath className={`w-3.5 h-3.5 ${loadingMongo ? 'animate-spin' : ''}`} />
            <span>Check Connection</span>
          </button>
        </div>

        {/* MongoDB Status Box */}
        <div className="p-4 bg-gray-50 dark:bg-gray-700/40 rounded-xl space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center space-x-2">
              <span className="flex h-2.5 w-2.5 relative">
                {mongoInfo?.connected ? (
                  <>
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </>
                ) : (
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
                )}
              </span>
              <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                {mongoInfo?.connected ? 'Connected to MongoDB' : 'Persistent Storage Active (Local Fallback)'}
              </span>
            </div>
            {mongoInfo?.latency_ms && (
              <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                Ping: {mongoInfo.latency_ms} ms
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
            <div className="p-2 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
              <span className="text-gray-400 block">Database:</span>
              <span className="font-semibold text-gray-800 dark:text-gray-200">{mongoInfo?.database || 'datasci_studio'}</span>
            </div>
            <div className="p-2 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
              <span className="text-gray-400 block">Datasets:</span>
              <span className="font-semibold text-gray-800 dark:text-gray-200">{mongoInfo?.counts?.dataset_history ?? 0} saved</span>
            </div>
            <div className="p-2 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
              <span className="text-gray-400 block">Users:</span>
              <span className="font-semibold text-gray-800 dark:text-gray-200">{mongoInfo?.counts?.users ?? 0} accounts</span>
            </div>
            <div className="p-2 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
              <span className="text-gray-400 block">Activity Logs:</span>
              <span className="font-semibold text-gray-800 dark:text-gray-200">{mongoInfo?.counts?.login_activity ?? 0} events</span>
            </div>
          </div>
        </div>

        {/* MongoDB URI Input (Admin Only) */}
        {isAdmin && (
          <form onSubmit={handleSaveMongoUri} className="space-y-3 pt-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Update MongoDB Connection URI (Local or MongoDB Atlas)
            </label>
            <div className="flex space-x-2">
              <input
                type="text"
                value={mongoUriInput}
                onChange={(e) => setMongoUriInput(e.target.value)}
                placeholder="e.g. mongodb+srv://username:password@cluster.mongodb.net/ or mongodb://localhost:27017/"
                className="flex-1 px-4 py-2 text-xs border border-gray-300 dark:border-gray-600 dark:bg-gray-700 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
              />
              <button
                type="submit"
                disabled={savingMongoUri || !mongoUriInput.trim()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
              >
                {savingMongoUri ? 'Testing...' : 'Test & Connect'}
              </button>
            </div>
            <p className="text-xs text-gray-500">
              Current URI: <code className="font-mono text-[11px] bg-gray-100 dark:bg-gray-700 px-1 py-0.5 rounded">{mongoInfo?.uri || 'mongodb://localhost:27017/'}</code>.
            </p>
          </form>
        )}
      </div>
      
      {/* 3. Gemini AI Configuration */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-purple-200 dark:border-purple-800 space-y-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center text-purple-600">
            <HiSparkles className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Google Gemini AI Configuration</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Configure your API key to enable AI dataset insights and natural language Q&amp;A</p>
          </div>
        </div>

        {/* Status Indicator */}
        <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {loadingStatus ? (
                <span className="text-sm text-gray-500">Checking API key status...</span>
              ) : keyStatus?.valid_format ? (
                <>
                  <HiCheckCircle className="w-5 h-5 text-green-500" />
                  <span className="text-sm font-medium text-green-700 dark:text-green-400">
                    Active &amp; Ready: {keyStatus.masked}
                  </span>
                </>
              ) : keyStatus?.configured ? (
                <>
                  <HiExclamationTriangle className="w-5 h-5 text-amber-500" />
                  <span className="text-sm font-medium text-amber-700 dark:text-amber-400">
                    Invalid Key Format: {keyStatus.message}
                  </span>
                </>
              ) : (
                <>
                  <HiExclamationTriangle className="w-5 h-5 text-red-500" />
                  <span className="text-sm font-medium text-red-600 dark:text-red-400">
                    No API Key Configured
                  </span>
                </>
              )}
            </div>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1 text-xs text-purple-600 dark:text-purple-400 hover:underline font-medium"
            >
              <span>Get Free Key</span>
              <HiArrowTopRightOnSquare className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSaveKey} className="space-y-3">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
            {keyStatus?.configured ? 'Update Gemini API Key' : 'Enter Gemini API Key'}
          </label>
          <div className="flex space-x-2">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                <HiKey className="w-4 h-4" />
              </div>
              <input
                type="password"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 dark:border-gray-600 dark:bg-gray-700 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={savingKey || !keyInput.trim()}
              className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
            >
              {savingKey ? 'Saving...' : 'Save Key'}
            </button>
          </div>
        </form>
      </div>

      {/* 4. Data Management & About */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 space-y-6">
        <div>
          <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Workspace Management</h3>
          <div className="flex items-center justify-between">
            <div>
              <span className="text-gray-700 dark:text-gray-300 font-medium block">Reset Active Session</span>
              <span className="text-xs text-gray-500">Clears current active in-memory dataset and trained models</span>
            </div>
            <button 
              onClick={handleReset}
              className="bg-red-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-red-700 transition-colors cursor-pointer text-sm"
            >
              Reset Session
            </button>
          </div>
        </div>

        <hr className="border-gray-200 dark:border-gray-700" />

        <div>
          <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">About DataSci Studio</h3>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Version 1.3.0 • Data Science Workspace with MongoDB Persistence</p>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Equipped with MongoDB dataset upload tracking, real-time admin monitoring, and dark/light mode customization.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Settings;
