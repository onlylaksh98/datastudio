import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  HiHome, HiArrowUpTray, HiTableCells, HiWrench, HiChartBar, 
  HiPresentationChartLine, HiCpuChip, HiClipboardDocumentCheck, 
  HiArrowDownTray, HiCog6Tooth, HiArrowRightOnRectangle, HiUsers 
} from 'react-icons/hi2';

const Sidebar = ({ user, onLogout }) => {
  const isAdmin = user?.role === 'admin' || user?.email === 'admin@datasci.com';

  const links = [
    { to: '/', icon: HiHome, label: 'Dashboard' },
    { to: '/upload', icon: HiArrowUpTray, label: 'Upload Dataset' },
    { to: '/explorer', icon: HiTableCells, label: 'Data Explorer' },
    { to: '/cleaning', icon: HiWrench, label: 'Data Cleaning' },
    { to: '/statistics', icon: HiChartBar, label: 'Statistics' },
    { to: '/visualization', icon: HiPresentationChartLine, label: 'Visualization' },
    { to: '/ml', icon: HiCpuChip, label: 'Machine Learning' },
    { to: '/evaluation', icon: HiClipboardDocumentCheck, label: 'Model Evaluation' },
    { to: '/export', icon: HiArrowDownTray, label: 'Export Results' },
    ...(isAdmin ? [{ 
      to: '/users', 
      icon: HiUsers, 
      label: 'Admin Monitoring',
      badge: 'Admin' 
    }] : []),
    { to: '/settings', icon: HiCog6Tooth, label: 'Settings' }
  ];

  const getProviderBadge = (provider) => {
    if (provider === 'google') return { emoji: '🟢', label: 'Google' };
    if (provider === 'github') return { emoji: '⚫', label: 'GitHub' };
    return { emoji: '📧', label: 'Email' };
  };

  const badge = user ? getProviderBadge(user.provider) : null;

  return (
    <div className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 h-full flex flex-col">
      <div className="p-6">
        <h1 className="text-2xl font-bold text-blue-600 dark:text-blue-400">DataSci Studio</h1>
      </div>
      <nav className="flex-1 overflow-y-auto px-4 space-y-1">
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex items-center justify-between px-4 py-3 rounded-lg font-medium transition-colors ${
                isActive 
                  ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/50 dark:text-blue-400' 
                  : 'text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700/50'
              }`
            }
          >
            <div className="flex items-center">
              <link.icon className="w-6 h-6 mr-3" />
              <span>{link.label}</span>
            </div>
            {link.badge && (
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 dark:bg-purple-900/60 dark:text-purple-300">
                {link.badge}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
      {user && (
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-lg">
              {badge?.emoji || '👤'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                {user.name}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                {user.email}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="inline-block px-1.5 py-0.2 text-[10px] font-medium rounded bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 capitalize">
                  {badge?.label}
                </span>
                <span className={`inline-block px-1.5 py-0.2 text-[10px] font-bold rounded capitalize ${
                  isAdmin 
                    ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300' 
                    : 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
                }`}>
                  {user.role || 'user'}
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center space-x-2 px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/30 dark:text-red-400 rounded-lg transition-colors cursor-pointer"
          >
            <HiArrowRightOnRectangle className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default Sidebar;
