import { useState } from 'react';
import { AlertCircle, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AuthBrandPanel } from '../components/AuthBrandPanel';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../services/api';
import { validateSignupForm } from '../utils/validation';

export const SignupPage = () => {
  const { isAuthenticated, initializing, signup } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!initializing && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (serverError) setServerError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validateSignupForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setServerError('');
    try {
      const user = await signup({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password
      });
      showToast(`Account created. Welcome, ${user.username}!`, 'success', 2800);
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(extractApiError(err, 'Could not create your account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <AuthBrandPanel />

      <main className="auth-form-panel">
        <div className="auth-card">
          <Link to="/" className="auth-mobile-brand">
            <BrandLogo size={32} />
            <span className="navbar-brand-text">3W Social</span>
          </Link>

          <div className="auth-heading">
            <h1 className="auth-title">Create your account</h1>
            <p className="auth-subtitle">Join 3W Social to publish updates and connect with others.</p>
          </div>

          {serverError && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{serverError}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="signup-username" className="field-label">
                Username
              </label>
              <input
                id="signup-username"
                type="text"
                autoComplete="username"
                className={`input ${fieldErrors.username ? 'input-error' : ''}`}
                placeholder="your_username"
                value={form.username}
                onChange={handleChange('username')}
                disabled={submitting}
              />
              {fieldErrors.username && <span className="field-error">{fieldErrors.username}</span>}
            </div>

            <div className="field">
              <label htmlFor="signup-email" className="field-label">
                Email address
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                className={`input ${fieldErrors.email ? 'input-error' : ''}`}
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange('email')}
                disabled={submitting}
              />
              {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
            </div>

            <div className="field">
              <label htmlFor="signup-password" className="field-label">
                Password
              </label>
              <div className="input-wrap">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={`input input-with-toggle ${fieldErrors.password ? 'input-error' : ''}`}
                  placeholder="At least 6 characters"
                  value={form.password}
                  onChange={handleChange('password')}
                  disabled={submitting}
                />
                <button
                  type="button"
                  className="input-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="spinner" />
                  <span>Creating account...</span>
                </>
              ) : (
                <span>Create account</span>
              )}
            </button>
          </form>

          <p className="auth-footer">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>

          <Link to="/" className="auth-back-link">
            <ArrowLeft size={14} />
            <span>Browse public feed</span>
          </Link>
        </div>
      </main>
    </div>
  );
};
