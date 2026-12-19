import React, { useState, useEffect } from 'react';
import { 
  getUsers, getActiveUsers, getLoginActivity, getAdminStatus, 
  getUserUploads, updateMongoUri, loadHistoryDataset, deleteHistoryDataset 
} from '../services/api';
import toast from 'react-hot-toast';
import { 
  HiUsers, HiShieldCheck, HiArrowPath, HiClock,
  HiSignal, HiGlobeAlt, HiUserCircle, HiCircleStack,
  HiArrowUpTray, HiDocumentText, HiCheck, HiTrash,
  HiMagnifyingGlass, HiComputerDesktop
} from 'react-icons/hi2';

const UserActivity = () => {
  const [activeUsers, setActiveUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [activities, setActivities] = useState([]);
  const [userUploads, setUserUploads] = useState([]);
  const [adminStatus, setAdminStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('online'); // 'online' | 'uploads' | 'directory' | 'audit' | 'mongo'
  const [searchQuery, setSearchQuery] = useState('');
  const [monitorOnlyUsers, setMonitorOnlyUsers] = useState(true);
  
  // MongoDB config state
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

  const fetchData = async () => {
    setLoading(true);
    try {
      const [usersRes, activeRes, activityRes, adminRes, uploadsRes] = await Promise.allSettled([
        getUsers(),
        getActiveUsers(),
        getLoginActivity(60),
        getAdminStatus(),
        getUserUploads()
      ]);

      if (usersRes.status === 'fulfilled' && usersRes.value.data.success) {
        setAllUsers(usersRes.value.data.data || []);
      }
      if (activeRes.status === 'fulfilled' && activeRes.value.data.success) {
        setActiveUsers(activeRes.value.data.data || []);
      }
      if (activityRes.status === 'fulfilled' && activityRes.value.data.success) {
        setActivities(activityRes.value.data.data || []);
      }
      if (adminRes.status === 'fulfilled' && adminRes.value.data.success) {
        setAdminStatus(adminRes.value.data.data);
      }
      if (uploadsRes.status === 'fulfilled' && uploadsRes.value.data.success) {
        setUserUploads(uploadsRes.value.data.data || []);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load user activity data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchData();
      const interval = setInterval(fetchData, 20000);
      return () => clearInterval(interval);
    }
  }, [isAdmin]);

  const handleUpdateMongoUri = async (e) => {
    e.preventDefault();
    if (!mongoUriInput.trim()) {
      toast.error('Please enter a MongoDB connection URI');
      return;
    }
    setSavingMongoUri(true);
    try {
      const res = await updateMongoUri(mongoUriInput.trim());
      if (res.data.success) {
        toast.success('MongoDB connected successfully!');
        setMongoUriInput('');
        fetchData();
      } else {
        toast.error(res.data.error || 'Failed to connect to MongoDB');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Connection error');
    } finally {
      setSavingMongoUri(false);
    }
  };

  const handleDeleteDataset = async (datasetId) => {
    if (!window.confirm('Are you sure you want to remove this dataset from history?')) return;
    try {
      const res = await deleteHistoryDataset(datasetId);
      if (res.data.success) {
        toast.success('Dataset removed from history');
        setUserUploads(prev => prev.filter(d => d.id !== datasetId));
      } else {
        toast.error(res.data.error || 'Failed to delete dataset');
      }
    } catch (err) {
      toast.error('Error deleting dataset');
    }
  };

  const formatDate = (isoString) => {
    if (!isoString) return 'Never';
    try {
      const date = new Date(isoString);
      return date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch (e) {
      return isoString;
    }
  };

  const getRelativeTime = (isoString) => {
    if (!isoString) return 'Inactive';
    try {
      const diffMs = Date.now() - new Date(isoString).getTime();
      const diffSec = Math.floor(diffMs / 1000);
      if (diffSec < 30) return 'Just now';
      if (diffSec < 60) return `${diffSec}s ago`;
      const diffMin = Math.floor(diffSec / 60);
      if (diffMin < 60) return `${diffMin}m ago`;
      const diffHr = Math.floor(diffMin / 60);
      return `${diffHr}h ago`;
    } catch (e) {
      return 'Active';
    }
  };

  const getActionBadge = (action) => {
    switch (action) {
      case 'login':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300">Logged In</span>;
      case 'logout':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300">Logged Out</span>;
      case 'register':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">Registered</span>;
      case 'upload':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">Uploaded File</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300">{action}</span>;
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8">
        <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600 mb-4">
          <HiShieldCheck className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Administrator Access Required</h2>
        <p className="text-gray-600 dark:text-gray-400 max-w-md mb-6">
          Only site administrators can monitor user activity. Regular users are not permitted to view user monitoring logs.
        </p>
        <a
          href="/"
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg shadow-sm transition-colors"
        >
          Return to Dashboard
        </a>
      </div>
    );
  }

  // Filter out admin accounts when monitorOnlyUsers is enabled
  const isExcludedAdmin = (role, email) => {
    if (!monitorOnlyUsers) return false;
    return role === 'admin' || email === 'admin@datasci.com';
  };

  const displayedActiveUsers = activeUsers.filter(u => !isExcludedAdmin(u.role, u.email));

  const displayedUsers = allUsers.filter(u => {
    if (isExcludedAdmin(u.role, u.email)) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q);
  });

  const displayedUploads = userUploads.filter(d => {
    const uploader = d.uploaded_by || {};
    if (isExcludedAdmin(uploader.role, uploader.email)) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      d.filename?.toLowerCase().includes(q) ||
      uploader.email?.toLowerCase().includes(q) ||
      uploader.name?.toLowerCase().includes(q)
    );
  });

  const displayedActivities = activities.filter(a => !isExcludedAdmin(a.role, a.email));

  const mongo = adminStatus?.mongo;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <HiShieldCheck className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Admin &amp; User Monitoring Hub
            </h1>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300 uppercase tracking-wider">
              MongoDB Powered
            </span>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Real-time tracking of active user sessions, dataset upload history per user, and MongoDB database storage
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Exclude Admin / Monitor Users Only Toggle */}
          <label className="flex items-center space-x-2 bg-white dark:bg-gray-800 px-3.5 py-2 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm cursor-pointer select-none text-xs font-medium hover:border-blue-400 transition-colors">
            <input
              type="checkbox"
              checked={monitorOnlyUsers}
              onChange={(e) => setMonitorOnlyUsers(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
            />
            <span className="text-gray-700 dark:text-gray-300 font-semibold">
              Monitor Users Only (Hide Admin)
            </span>
          </label>

          <button
            onClick={fetchData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <HiArrowPath className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Data</span>
          </button>
        </div>
      </div>

      {/* MongoDB Database Health Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-5 rounded-2xl shadow-md border border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <HiCircleStack className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-base">MongoDB Database Status:</span>
              {mongo?.connected ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  Live Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                  Local Fallback Sync Active
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Database: <span className="font-mono text-emerald-300">{mongo?.database || 'datasci_studio'}</span> • Target URI: <span className="font-mono text-slate-300">{mongo?.uri || 'mongodb://localhost:27017/'}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs">
          {mongo?.latency_ms && (
            <div className="text-right">
              <span className="text-slate-400 block text-[10px] uppercase">Latency</span>
              <span className="font-mono text-emerald-300 font-bold">{mongo.latency_ms} ms</span>
            </div>
          )}
          <div className="text-right">
            <span className="text-slate-400 block text-[10px] uppercase">Datasets Stored</span>
            <span className="font-bold text-white text-sm">{mongo?.counts?.dataset_history ?? userUploads.length}</span>
          </div>
          <div className="text-right">
            <span className="text-slate-400 block text-[10px] uppercase">Total Users</span>
            <span className="font-bold text-white text-sm">{mongo?.counts?.users ?? allUsers.length}</span>
          </div>
        </div>
      </div>

      {/* Overview Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Online Now */}
        <div className="bg-white dark:bg-gray-800 p-5 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 flex items-center justify-center shrink-0">
            <HiSignal className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Online Now</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">{displayedActiveUsers.length}</p>
            <p className="text-xs text-green-600 dark:text-green-400 font-medium">Active user sessions</p>
          </div>
        </div>

        {/* Card 2: User Datasets Uploaded */}
        <div className="bg-white dark:bg-gray-800 p-5 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <HiArrowUpTray className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">User Uploads</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">{displayedUploads.length}</p>
            <p className="text-xs text-purple-600 dark:text-purple-400 font-medium">Datasets saved in DB</p>
          </div>
        </div>

        {/* Card 3: Registered Accounts */}
        <div className="bg-white dark:bg-gray-800 p-5 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <HiUsers className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Registered Users</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">{displayedUsers.length}</p>
            <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">Accounts in MongoDB</p>
          </div>
        </div>

        {/* Card 4: Audit Logs */}
        <div className="bg-white dark:bg-gray-800 p-5 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <HiClock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Activity Logs</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">{displayedActivities.length}</p>
            <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">Audit records tracked</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-200 dark:border-gray-700 gap-3">
        <div className="flex overflow-x-auto space-x-1">
          <button
            onClick={() => setActiveTab('online')}
            className={`px-4 py-3 text-sm font-semibold border-b-2 cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'online'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
            }`}
          >
            Live Online ({displayedActiveUsers.length})
          </button>
          <button
            onClick={() => setActiveTab('uploads')}
            className={`px-4 py-3 text-sm font-semibold border-b-2 cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'uploads'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
            }`}
          >
            User Dataset History ({displayedUploads.length})
          </button>
          <button
            onClick={() => setActiveTab('directory')}
            className={`px-4 py-3 text-sm font-semibold border-b-2 cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'directory'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
            }`}
          >
            User Directory ({displayedUsers.length})
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-4 py-3 text-sm font-semibold border-b-2 cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'audit'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
            }`}
          >
            Audit Trail ({displayedActivities.length})
          </button>
          <button
            onClick={() => setActiveTab('mongo')}
            className={`px-4 py-3 text-sm font-semibold border-b-2 cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'mongo'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
            }`}
          >
            MongoDB Setup
          </button>
        </div>

        {/* Search Bar for Directory & Uploads */}
        {(activeTab === 'directory' || activeTab === 'uploads') && (
          <div className="relative pb-2 sm:pb-0 min-w-[240px]">
            <HiMagnifyingGlass className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by name or email..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}
      </div>

      {/* ================= TAB 1: WHO IS ONLINE NOW ================= */}
      {activeTab === 'online' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-ping"></span>
              Active Website Users (Real-time Live Sessions)
            </h3>
            <span className="text-xs text-gray-500 dark:text-gray-400">Heartbeats monitored automatically</span>
          </div>

          {displayedActiveUsers.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 p-8 rounded-xl border border-gray-200 dark:border-gray-700 text-center text-gray-500 dark:text-gray-400">
              <HiUserCircle className="w-12 h-12 mx-auto mb-2 text-gray-400" />
              <p className="font-semibold">No active user sessions detected right now</p>
              <p className="text-xs text-gray-400 mt-1">Sessions appear automatically as users log into DataSci Studio</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayedActiveUsers.map((user, idx) => (
                <div
                  key={user.email + idx}
                  className="bg-white dark:bg-gray-800 p-5 rounded-xl border border-green-200 dark:border-green-900/60 shadow-sm relative overflow-hidden flex flex-col justify-between"
                >
                  <div className="absolute top-0 right-0 w-2 h-full bg-green-500"></div>
                  
                  <div>
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center font-bold text-lg uppercase shadow-sm">
                        {user.name?.charAt(0) || 'U'}
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="font-bold text-gray-900 dark:text-white text-base">{user.name}</h4>
                          <span className="flex h-2 w-2 relative">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{user.email}</p>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs text-gray-600 dark:text-gray-300 pt-2 border-t border-gray-100 dark:border-gray-700">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Role:</span>
                        <span className={`font-semibold capitalize px-2 py-0.5 rounded text-[11px] ${
                          user.role === 'admin' 
                            ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300' 
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                        }`}>
                          {user.role || 'user'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Heartbeat:</span>
                        <span className="font-semibold text-green-600 dark:text-green-400">
                          {getRelativeTime(user.last_active)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">IP Address:</span>
                        <span className="font-mono bg-gray-50 dark:bg-gray-700 px-1.5 py-0.5 rounded text-gray-600 dark:text-gray-300">
                          {user.ip_address || '127.0.0.1'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Client / Browser:</span>
                        <span className="font-medium text-gray-700 dark:text-gray-300 truncate max-w-[160px]" title={user.user_agent}>
                          {user.user_agent ? (user.user_agent.includes('Chrome') ? 'Chrome' : user.user_agent.includes('Firefox') ? 'Firefox' : 'Browser Client') : 'Web Client'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400">Session Started:</span>
                        <span className="text-gray-500 text-[11px]">{formatDate(user.login_time)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 2: USER DATASET UPLOADS (MONGODB) ================= */}
      {activeTab === 'uploads' && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm space-y-4 p-5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <HiArrowUpTray className="w-5 h-5 text-purple-600" />
                All Dataset Uploads by Users (Persisted in MongoDB)
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Every dataset uploaded by registered users is tracked here with author metadata
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300">
              {displayedUploads.length} Datasets Recorded
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700/50 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="px-4 py-3">Dataset</th>
                  <th className="px-4 py-3">Uploaded By</th>
                  <th className="px-4 py-3">Dimensions</th>
                  <th className="px-4 py-3">File Size</th>
                  <th className="px-4 py-3">Upload Time</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {displayedUploads.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                      No datasets found
                    </td>
                  </tr>
                ) : (
                  displayedUploads.map((ds) => (
                    <tr key={ds.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center space-x-2.5">
                          <HiDocumentText className="w-5 h-5 text-blue-500 shrink-0" />
                          <div>
                            <span className="font-semibold text-gray-900 dark:text-white block">
                              {ds.filename}
                            </span>
                            <span className="inline-block px-1.5 py-0.2 text-[10px] uppercase font-bold rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                              {ds.source}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-xs">
                          <span className="font-semibold text-gray-900 dark:text-white block">
                            {ds.uploaded_by?.name || 'Unknown User'}
                          </span>
                          <span className="text-gray-500 dark:text-gray-400 block font-mono text-[11px]">
                            {ds.uploaded_by?.email || '—'}
                          </span>
                          {ds.uploaded_by?.role && (
                            <span className="inline-block text-[10px] text-blue-600 dark:text-blue-400 capitalize">
                              Role: {ds.uploaded_by.role}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-600 dark:text-gray-300 font-medium">
                        {ds.rows?.toLocaleString()} rows × {ds.columns} cols
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                        {ds.file_size_formatted || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-500 dark:text-gray-400">
                        {formatDate(ds.timestamp)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          onClick={() => handleDeleteDataset(ds.id)}
                          title="Remove from history"
                          className="p-1.5 text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer rounded"
                        >
                          <HiTrash className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= TAB 3: USER DIRECTORY ================= */}
      {activeTab === 'directory' && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700/50 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="px-6 py-3.5">User Account</th>
                  <th className="px-6 py-3.5">Role</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Datasets Uploaded</th>
                  <th className="px-6 py-3.5">Last Login</th>
                  <th className="px-6 py-3.5">Account Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {displayedUsers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                      No matching users found
                    </td>
                  </tr>
                ) : (
                  displayedUsers.map((user) => (
                    <tr key={user.email} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 font-bold flex items-center justify-center uppercase text-sm">
                            {user.name?.charAt(0) || 'U'}
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900 dark:text-white">{user.name}</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">{user.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          user.role === 'admin'
                            ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300'
                            : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                        }`}>
                          {user.role || 'user'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {user.is_online ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                            Online
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
                            Offline
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-gray-800 dark:text-gray-200">
                        {user.datasets_count ?? 0} datasets
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-500 dark:text-gray-400">
                        {formatDate(user.last_login)}
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-500 dark:text-gray-400">
                        {formatDate(user.created_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= TAB 4: AUDIT TRAIL ================= */}
      {activeTab === 'audit' && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700/50 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="px-6 py-3.5">Action</th>
                  <th className="px-6 py-3.5">User</th>
                  <th className="px-6 py-3.5">Timestamp</th>
                  <th className="px-6 py-3.5">IP Address</th>
                  <th className="px-6 py-3.5">Client / Browser</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {displayedActivities.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                      No activity logs recorded yet
                    </td>
                  </tr>
                ) : (
                  displayedActivities.map((act) => (
                    <tr key={act.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="px-6 py-4">
                        {getActionBadge(act.action)}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-900 dark:text-white">{act.name}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{act.email}</div>
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-500 dark:text-gray-400">
                        {formatDate(act.timestamp)}
                      </td>
                      <td className="px-6 py-4 text-xs font-mono text-gray-500 dark:text-gray-400">
                        {act.ip_address}
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-500 dark:text-gray-400 max-w-xs truncate" title={act.user_agent}>
                        {act.user_agent || 'Standard Web Browser'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= TAB 5: MONGODB CONFIG ================= */}
      {activeTab === 'mongo' && (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm space-y-6 max-w-2xl">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 flex items-center justify-center">
              <HiCircleStack className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">MongoDB Connection Setup</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">Configure local MongoDB or MongoDB Atlas cloud cluster</p>
            </div>
          </div>

          <div className="p-4 bg-gray-50 dark:bg-gray-700/40 rounded-xl space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-gray-500 dark:text-gray-400">Current Status:</span>
              <span className={`font-bold ${mongo?.connected ? 'text-emerald-500' : 'text-amber-500'}`}>
                {mongo?.connected ? 'Connected to MongoDB' : 'Fallback Mode (Local Storage)'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500 dark:text-gray-400">Target Database:</span>
              <span className="font-mono text-gray-700 dark:text-gray-300">{mongo?.database || 'datasci_studio'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500 dark:text-gray-400">Connection URI:</span>
              <span className="font-mono text-gray-700 dark:text-gray-300 truncate max-w-xs">{mongo?.uri || 'mongodb://localhost:27017/'}</span>
            </div>
          </div>

          <form onSubmit={handleUpdateMongoUri} className="space-y-3">
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
              Update MongoDB Connection String
            </label>
            <input
              type="text"
              value={mongoUriInput}
              onChange={(e) => setMongoUriInput(e.target.value)}
              placeholder="e.g. mongodb+srv://admin:pass@cluster.mongodb.net/ or mongodb://localhost:27017/"
              className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-gray-600 dark:bg-gray-700 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
            />
            <button
              type="submit"
              disabled={savingMongoUri || !mongoUriInput.trim()}
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
            >
              {savingMongoUri ? 'Testing & Verifying Connection...' : 'Connect to MongoDB Database'}
            </button>
            <p className="text-[11px] text-gray-400">
              Tip: When MongoDB connects, your local user accounts, upload history, and activity logs are automatically synced into MongoDB collections.
            </p>
          </form>
        </div>
      )}
    </div>
  );
};

export default UserActivity;
