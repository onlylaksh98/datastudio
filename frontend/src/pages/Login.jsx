import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

const Login = ({ onLogin }) => {
  const navigate = useNavigate();
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '' });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.email || !form.password) {
      setError('Email and password are required');
      return;
    }
    if (isSignUp && !form.name) {
      setError('Full name is required');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      const endpoint = isSignUp ? '/auth/register' : '/auth/login';
      const payload = isSignUp
        ? { email: form.email, password: form.password, name: form.name, provider: 'email' }
        : { email: form.email, password: form.password };

      const res = await api.post(endpoint, payload);

      if (res.data.success) {
        const { token, user } = res.data.data;
        localStorage.setItem('datasci_token', token);
        localStorage.setItem('datasci_user', JSON.stringify(user));
        setSuccess(isSignUp ? 'Account created! Redirecting...' : 'Login successful! Redirecting...');
        setTimeout(() => {
          onLogin();
          navigate('/');
        }, 500);
      } else {
        setError(res.data.error || 'Authentication failed');
      }
    } catch (err) {
      if (!err.response) {
        setError('Cannot connect to server. Make sure the backend is running on port 5001.');
      } else {
        const msg = err.response?.data?.error || 'Authentication failed. Please try again.';
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        .login-root {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          background: linear-gradient(135deg, #0f0c29 0%, #1a1a5e 40%, #302b63 70%, #24243e 100%);
          position: relative;
          overflow: hidden;
          padding: 1rem;
        }

        .login-root::before {
          content: '';
          position: absolute;
          width: 600px; height: 600px;
          background: radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%);
          top: -200px; left: -200px;
          animation: float1 8s ease-in-out infinite;
        }
        .login-root::after {
          content: '';
          position: absolute;
          width: 500px; height: 500px;
          background: radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%);
          bottom: -150px; right: -100px;
          animation: float2 10s ease-in-out infinite;
        }
        @keyframes float1 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(30px,20px)} }
        @keyframes float2 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(-20px,30px)} }

        .login-card {
          width: 100%;
          max-width: 440px;
          position: relative;
          z-index: 10;
        }

        .login-header {
          text-align: center;
          margin-bottom: 2rem;
        }
        .login-logo {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 64px; height: 64px;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          border-radius: 18px;
          margin-bottom: 1rem;
          box-shadow: 0 8px 32px rgba(99,102,241,0.4);
          animation: pulse-logo 3s ease-in-out infinite;
        }
        @keyframes pulse-logo { 0%,100%{box-shadow:0 8px 32px rgba(99,102,241,0.4)} 50%{box-shadow:0 8px 48px rgba(99,102,241,0.6)} }
        .login-logo svg { width: 32px; height: 32px; color: white; }
        .login-title { font-size: 2rem; font-weight: 800; color: #fff; letter-spacing: -0.5px; }
        .login-subtitle { font-size: 0.875rem; color: rgba(255,255,255,0.5); margin-top: 0.25rem; }

        .login-box {
          background: rgba(255,255,255,0.06);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 24px;
          padding: 2rem;
          box-shadow: 0 24px 64px rgba(0,0,0,0.4);
        }

        .login-box-title {
          font-size: 1.125rem;
          font-weight: 600;
          color: #fff;
          text-align: center;
          margin-bottom: 1.5rem;
        }

        .alert {
          padding: 0.75rem 1rem;
          border-radius: 12px;
          font-size: 0.875rem;
          margin-bottom: 1rem;
          display: flex;
          align-items: flex-start;
          gap: 0.5rem;
          line-height: 1.4;
        }
        .alert-error {
          background: rgba(239,68,68,0.15);
          border: 1px solid rgba(239,68,68,0.3);
          color: #fca5a5;
        }
        .alert-success {
          background: rgba(34,197,94,0.15);
          border: 1px solid rgba(34,197,94,0.3);
          color: #86efac;
        }

        .form-group { margin-bottom: 1.1rem; }
        .form-label {
          display: block;
          font-size: 0.8125rem;
          font-weight: 500;
          color: rgba(255,255,255,0.7);
          margin-bottom: 0.5rem;
        }
        .input-wrap { position: relative; }
        .form-input {
          width: 100%;
          padding: 0.8rem 1rem;
          background: rgba(255,255,255,0.07);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 12px;
          color: #fff;
          font-size: 0.9375rem;
          font-family: inherit;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
        }
        .form-input::placeholder { color: rgba(255,255,255,0.25); }
        .form-input:focus {
          border-color: rgba(99,102,241,0.6);
          background: rgba(255,255,255,0.1);
          box-shadow: 0 0 0 3px rgba(99,102,241,0.15);
        }
        .form-input.has-icon { padding-right: 3rem; }

        .eye-btn {
          position: absolute;
          right: 0.75rem;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          color: rgba(255,255,255,0.4);
          display: flex;
          align-items: center;
          padding: 0.25rem;
          border-radius: 6px;
          transition: color 0.2s;
        }
        .eye-btn:hover { color: rgba(255,255,255,0.8); }
        .eye-btn svg { width: 18px; height: 18px; }

        .btn-primary {
          width: 100%;
          padding: 0.875rem;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: white;
          border: none;
          border-radius: 12px;
          font-size: 0.9375rem;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          box-shadow: 0 4px 20px rgba(99,102,241,0.35);
          margin-top: 0.5rem;
        }
        .btn-primary:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 8px 28px rgba(99,102,241,0.5);
        }
        .btn-primary:active:not(:disabled) { transform: translateY(0); }
        .btn-primary:disabled { opacity: 0.65; cursor: not-allowed; }

        .spinner {
          width: 18px; height: 18px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        .divider {
          position: relative;
          text-align: center;
          margin: 1.25rem 0;
        }
        .divider::before {
          content: '';
          position: absolute;
          top: 50%;
          left: 0; right: 0;
          height: 1px;
          background: rgba(255,255,255,0.1);
        }
        .divider span {
          position: relative;
          padding: 0 0.75rem;
          background: transparent;
          font-size: 0.75rem;
          color: rgba(255,255,255,0.35);
          font-weight: 500;
          letter-spacing: 0.05em;
        }

        .demo-btn {
          width: 100%;
          padding: 0.7rem;
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 12px;
          color: rgba(255,255,255,0.6);
          font-size: 0.8125rem;
          font-family: inherit;
          cursor: pointer;
          transition: all 0.2s;
          font-weight: 500;
        }
        .demo-btn:hover {
          background: rgba(255,255,255,0.1);
          color: rgba(255,255,255,0.9);
          border-color: rgba(255,255,255,0.2);
        }

        .toggle-row {
          text-align: center;
          margin-top: 1.25rem;
        }
        .toggle-row p { font-size: 0.8125rem; color: rgba(255,255,255,0.45); }
        .toggle-btn {
          background: none;
          border: none;
          color: #818cf8;
          font-size: 0.8125rem;
          font-weight: 600;
          cursor: pointer;
          font-family: inherit;
          transition: color 0.2s;
          margin-left: 0.25rem;
        }
        .toggle-btn:hover { color: #a5b4fc; text-decoration: underline; }

        .login-footer {
          text-align: center;
          margin-top: 1.5rem;
        }
        .login-footer p {
          font-size: 0.75rem;
          color: rgba(255,255,255,0.25);
          line-height: 1.8;
        }
        .footer-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.375rem;
          font-size: 0.6875rem;
          color: rgba(255,255,255,0.3);
          margin-bottom: 0.5rem;
        }
        .footer-badge svg { width: 12px; height: 12px; }
      `}</style>

      <div className="login-root">
        <div className="login-card">
          {/* Header */}
          <div className="login-header">
            <div className="login-logo">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
              </svg>
            </div>
            <h1 className="login-title">DataSci Studio</h1>
            <p className="login-subtitle">Data Science &amp; ML Platform</p>
          </div>

          {/* Card */}
          <div className="login-box">
            <h2 className="login-box-title">
              {isSignUp ? '✨ Create your account' : '👋 Welcome back'}
            </h2>

            {/* Alerts */}
            {error && (
              <div className="alert alert-error">
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="alert alert-success">
                <span>✅</span>
                <span>{success}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit}>
              {isSignUp && (
                <div className="form-group">
                  <label className="form-label" htmlFor="name">Full Name</label>
                  <input
                    id="name"
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="John Doe"
                    className="form-input"
                    autoComplete="name"
                  />
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="email">Email Address</label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="form-input"
                  required
                  autoComplete="email"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="password">Password</label>
                <div className="input-wrap">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className="form-input has-icon"
                    required
                    minLength={6}
                    autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  />
                  <button
                    type="button"
                    className="eye-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                        <line x1="1" y1="1" x2="23" y2="23"/>
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                        <circle cx="12" cy="12" r="3"/>
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? (
                  <>
                    <div className="spinner" />
                    <span>Please wait...</span>
                  </>
                ) : (
                  isSignUp ? '🚀 Create Account' : '🔐 Sign In'
                )}
              </button>
            </form>

            {/* Toggle */}
            <div className="toggle-row">
              <p>
                {isSignUp ? 'Already have an account?' : "Don't have an account?"}
                <button
                  type="button"
                  className="toggle-btn"
                  onClick={() => { setIsSignUp(!isSignUp); setError(''); setSuccess(''); }}
                >
                  {isSignUp ? 'Sign in' : 'Sign up'}
                </button>
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="login-footer">
            <div className="footer-badge">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/></svg>
              Powered by Google Gemini AI
            </div>
            <p>© 2026 DataSci Studio. All rights reserved.</p>
          </div>
        </div>
      </div>
    </>
  );
};

export default Login;
