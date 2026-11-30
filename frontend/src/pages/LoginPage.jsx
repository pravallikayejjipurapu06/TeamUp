import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logoUrl from '../assets/teamup-logo.svg';

const SHOW_DEMO_ACCOUNTS = import.meta.env.DEV;
const DEMO_ACCOUNTS = SHOW_DEMO_ACCOUNTS
  ? [
      { label: 'Team Leader', email: 'arjun@teamup.edu', pass: 'Student@123', badge: 'primary' },
      { label: 'Team Member', email: 'priya@teamup.edu', pass: 'Student@123', badge: 'info' },
      { label: 'Admin', email: 'admin@teamup.edu', pass: 'Admin@123', badge: 'dark' },
    ]
  : [];

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    try {
      const user = await login({ email: email.trim(), password });
      navigate(user.role === 'admin' ? '/admin' : from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (acc) => {
    setEmail(acc.email);
    setPassword(acc.pass);
    setError('');
  };

  return (
    <div className="tu-auth-bg d-flex align-items-center justify-content-center p-3 p-md-4">
      <div className="container" style={{ maxWidth: '960px' }}>
        <div className="row g-0 tu-card overflow-hidden shadow-sm">
          <div
            className="col-lg-5 p-4 p-md-5 text-white d-flex flex-column justify-content-between"
            style={{ background: 'linear-gradient(160deg, #0f296e 0%, #1d4ed8 100%)' }}
          >
            <div>
              <div className="d-flex align-items-center gap-2 mb-4">
                <img src={logoUrl} alt="TeamUp" width="42" height="42" />
                <span className="fs-4 fw-bold">TeamUp</span>
              </div>
              <h2 className="fw-bold mb-3">Collaborate. Build. Ship Together.</h2>
              <p className="text-white-50 mb-4">
                Connect with talented students across departments, form balanced project teams,
                manage sprint tasks, and ship capstone or hackathon ideas faster.
              </p>
            </div>

            {SHOW_DEMO_ACCOUNTS && DEMO_ACCOUNTS.length > 0 && (
              <div className="bg-white bg-opacity-10 rounded-3 p-3 border border-white border-opacity-25">
                <div className="small fw-semibold mb-2">
                  <i className="bi bi-lightning-charge-fill me-1" />
                  Quick Demo Accounts (Local Dev Only)
                </div>
                <div className="d-flex flex-wrap gap-2">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => fillDemo(acc)}
                      className="btn btn-sm btn-light fw-medium"
                    >
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="col-lg-7 p-4 p-md-5 bg-white">
            <h3 className="fw-bold mb-1">Welcome Back</h3>
            <p className="text-muted small mb-4">Sign in to your TeamUp student or admin account.</p>

            {error && (
              <div className="alert alert-danger py-2 small" role="alert">
                <i className="bi bi-exclamation-triangle-fill me-2" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label className="form-label small fw-semibold">University Email</label>
                <div className="input-group">
                  <span className="input-group-text bg-light">
                    <i className="bi bi-envelope text-primary" />
                  </span>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="you@teamup.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label small fw-semibold">Password</label>
                <div className="input-group">
                  <span className="input-group-text bg-light">
                    <i className="bi bi-lock text-primary" />
                  </span>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary w-100 py-2 fw-semibold"
                disabled={loading}
              >
                {loading ? 'Signing in...' : 'Sign In to TeamUp'}
              </button>
            </form>

            <div className="text-center mt-4 small text-muted">
              New to TeamUp?{' '}
              <Link to="/register" className="fw-semibold text-primary text-decoration-none">
                Create a Student Account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
