import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logoUrl from '../assets/teamup-logo.svg';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'member',
    department: 'Computer Science',
    academicYear: 'Junior',
    skillsText: '',
    interestsText: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim() || !form.email.trim()) {
      setError('Full name and email are required.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    const skills = form.skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const interests = form.interestsText
      .split(',')
      .map((i) => i.trim())
      .filter(Boolean);

    setLoading(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
        department: form.department,
        academicYear: form.academicYear,
        skills,
        interests,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="tu-auth-bg d-flex align-items-center justify-content-center p-3 p-md-4">
      <div className="container" style={{ maxWidth: '720px' }}>
        <div className="tu-card p-4 p-md-5 shadow-sm">
          <div className="d-flex align-items-center gap-2 mb-3">
            <img src={logoUrl} alt="TeamUp" width="38" height="38" />
            <div>
              <h3 className="fw-bold mb-0">Join TeamUp</h3>
              <div className="text-muted small">Create your student collaboration profile</div>
            </div>
          </div>

          {error && (
            <div className="alert alert-danger py-2 small">
              <i className="bi bi-exclamation-circle-fill me-2" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Full Name *</label>
                <input
                  type="text"
                  name="name"
                  className="form-control"
                  placeholder="Alex Johnson"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">University Email *</label>
                <input
                  type="email"
                  name="email"
                  className="form-control"
                  placeholder="alex@university.edu"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label small fw-semibold">Password *</label>
                <input
                  type="password"
                  name="password"
                  className="form-control"
                  placeholder="Min 6 characters"
                  value={form.password}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Confirm Password *</label>
                <input
                  type="password"
                  name="confirmPassword"
                  className="form-control"
                  placeholder="Re-enter password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-4">
                <label className="form-label small fw-semibold">Account Role *</label>
                <select
                  name="role"
                  className="form-select"
                  value={form.role}
                  onChange={handleChange}
                >
                  <option value="member">Student / Team Member</option>
                  <option value="leader">Student / Team Leader</option>
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-semibold">Department</label>
                <input
                  type="text"
                  name="department"
                  className="form-control"
                  value={form.department}
                  onChange={handleChange}
                />
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-semibold">Academic Year</label>
                <select
                  name="academicYear"
                  className="form-select"
                  value={form.academicYear}
                  onChange={handleChange}
                >
                  <option value="Freshman">Freshman</option>
                  <option value="Sophomore">Sophomore</option>
                  <option value="Junior">Junior</option>
                  <option value="Senior">Senior</option>
                  <option value="Graduate">Graduate</option>
                </select>
              </div>

              <div className="col-md-6">
                <label className="form-label small fw-semibold">Skills (comma separated)</label>
                <input
                  type="text"
                  name="skillsText"
                  className="form-control"
                  placeholder="React, Python, MongoDB, UI/UX"
                  value={form.skillsText}
                  onChange={handleChange}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Interests (comma separated)</label>
                <input
                  type="text"
                  name="interestsText"
                  className="form-control"
                  placeholder="AI, EdTech, Sustainability"
                  value={form.interestsText}
                  onChange={handleChange}
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary w-100 py-2 fw-semibold mt-4"
              disabled={loading}
            >
              {loading ? 'Creating Account...' : 'Register & Enter TeamUp'}
            </button>
          </form>

          <div className="text-center mt-3 small text-muted">
            Already have an account?{' '}
            <Link to="/login" className="fw-semibold text-primary text-decoration-none">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
