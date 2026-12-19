import React, { useContext, useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { DataProvider, DataContext } from './context/DataContext';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Upload from './pages/Upload';
import DataExplorer from './pages/DataExplorer';
import DataCleaning from './pages/DataCleaning';
import Statistics from './pages/Statistics';
import Visualization from './pages/Visualization';
import MachineLearning from './pages/MachineLearning';
import ModelEvaluation from './pages/ModelEvaluation';
import Export from './pages/Export';
import UserActivity from './pages/UserActivity';
import Settings from './pages/Settings';
import Login from './pages/Login';

const ProtectedContent = ({ user, onLogout }) => {
  const { darkMode } = useContext(DataContext);
  const isAdmin = user?.role === 'admin' || user?.email === 'admin@datasci.com';
  return (
    <div className={`flex h-screen w-full ${darkMode ? 'dark' : ''}`}>
      <Sidebar user={user} onLogout={onLogout} />
      <main className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 p-6">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/explorer" element={<DataExplorer />} />
          <Route path="/cleaning" element={<DataCleaning />} />
          <Route path="/statistics" element={<Statistics />} />
          <Route path="/visualization" element={<Visualization />} />
          <Route path="/ml" element={<MachineLearning />} />
          <Route path="/evaluation" element={<ModelEvaluation />} />
          <Route path="/export" element={<Export />} />
          <Route path="/users" element={isAdmin ? <UserActivity /> : <Navigate to="/" replace />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
      <Toaster position="top-right" />
    </div>
  );
};

function MainApp() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const stored = localStorage.getItem('datasci_user');
    if (stored) {
      setUser(JSON.parse(stored));
      setIsLoggedIn(true);
    }
  }, []);

  const handleLogin = () => {
    const stored = localStorage.getItem('datasci_user');
    if (stored) {
      setUser(JSON.parse(stored));
      setIsLoggedIn(true);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('datasci_user');
    localStorage.removeItem('datasci_token');
    setIsLoggedIn(false);
    setUser(null);
  };

  if (!isLoggedIn) {
    return (
      <>
        <Routes>
          <Route path="*" element={<Login onLogin={handleLogin} />} />
        </Routes>
        <Toaster position="top-right" />
      </>
    );
  }

  return <ProtectedContent user={user} onLogout={handleLogout} />;
}

function App() {
  return (
    <DataProvider>
      <MainApp />
    </DataProvider>
  );
}

export default App;
