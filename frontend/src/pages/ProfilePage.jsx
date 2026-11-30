import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { userAPI } from '../services/api';
import SidebarLayout from '../components/SidebarLayout';
import Avatar from '../components/Avatar';
import StatusBadge from '../components/StatusBadge';

const SUGGESTED_SKILLS = [
  'React',
  'JavaScript',
  'Bootstrap',
  'Node.js',
  'Express',
  'MongoDB',
  'Python',
  'UI/UX Design',
  'REST APIs',
  'Git',
];

const ProfilePage = () => {
  const { user, updateUserState } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    department: user?.department || '',
    academicYear: user?.academicYear || 'Junior',
    availability: user?.availability || 'Open to Collaborate',
    bio: user?.bio || '',
    avatar: user?.avatar || '',
    githubUrl: user?.githubUrl || '',
    portfolioUrl: user?.portfolioUrl || '',
    skills: user?.skills || [],
    interests: user?.interests || [],
  });
  const [skillInput, setSkillInput] = useState('');
  const [interestInput, setInterestInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const addTag = (field, value, clearFn) => {
    const clean = value.trim();
    if (!clean) return;
    if (!form[field].some((item) => item.toLowerCase() === clean.toLowerCase())) {
      setForm((prev) => ({ ...prev, [field]: [...prev[field], clean] }));
    }
    clearFn('');
  };

  const removeTag = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: prev[field].filter((item) => item !== value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      const { data } = await userAPI.updateProfile(form);
      updateUserState(data.user);
      setFeedback({ type: 'success', text: 'Profile updated successfully!' });
    } catch (err) {
      setFeedback({
        type: 'danger',
        text: err.response?.data?.message || 'Failed to save profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SidebarLayout
      title="My Profile & Skills"
      subtitle="Keep your skills, interests, and availability updated so teams can find you"
    >
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="tu-card p-4 text-center">
            <div className="d-flex justify-content-center mb-3">
              <Avatar name={form.name} src={form.avatar} size="xl" />
            </div>
            <h5 className="fw-bold mb-1">{form.name}</h5>
            <div className="text-muted small mb-2">{user?.email}</div>
            <div className="d-flex justify-content-center gap-2 mb-3">
              <StatusBadge status={user?.role} />
              <span className="badge rounded-pill bg-primary-subtle text-primary border border-primary-subtle">
                {form.availability}
              </span>
            </div>
            <p className="small text-muted mb-3">
              {form.bio || 'Add a short bio about what you love building.'}
            </p>
            <div className="text-start border-top pt-3 small">
              <div className="mb-1">
                <i className="bi bi-mortarboard text-primary me-2" />
                {form.department} ({form.academicYear})
              </div>
              {form.githubUrl && (
                <div className="mb-1 text-truncate">
                  <i className="bi bi-github text-dark me-2" />
                  <a href={form.githubUrl} target="_blank" rel="noreferrer">
                    {form.githubUrl}
                  </a>
                </div>
              )}
              {form.portfolioUrl && (
                <div className="text-truncate">
                  <i className="bi bi-globe text-primary me-2" />
                  <a href={form.portfolioUrl} target="_blank" rel="noreferrer">
                    {form.portfolioUrl}
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="tu-card p-4">
            <h5 className="fw-bold mb-3">Edit Profile Details</h5>
            {feedback.text && (
              <div className={`alert alert-${feedback.type} py-2 small`}>{feedback.text}</div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Full Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Availability</label>
                  <select
                    className="form-select"
                    value={form.availability}
                    onChange={(e) => setForm({ ...form, availability: e.target.value })}
                  >
                    <option value="Available">Available</option>
                    <option value="Open to Collaborate">Open to Collaborate</option>
                    <option value="Busy">Busy</option>
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Department</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Academic Year</label>
                  <select
                    className="form-select"
                    value={form.academicYear}
                    onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                  >
                    <option value="Freshman">Freshman</option>
                    <option value="Sophomore">Sophomore</option>
                    <option value="Junior">Junior</option>
                    <option value="Senior">Senior</option>
                    <option value="Graduate">Graduate</option>
                    <option value="Staff">Staff</option>
                  </select>
                </div>

                <div className="col-12">
                  <label className="form-label small fw-semibold">Bio</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    placeholder="Share your technical strengths, coursework, or hackathon experience..."
                  />
                </div>

                <div className="col-md-4">
                  <label className="form-label small fw-semibold">Avatar Image URL</label>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://..."
                    value={form.avatar}
                    onChange={(e) => setForm({ ...form, avatar: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold">GitHub URL</label>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://github.com/username"
                    value={form.githubUrl}
                    onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold">Portfolio URL</label>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://portfolio.dev"
                    value={form.portfolioUrl}
                    onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
                  />
                </div>

                <div className="col-12">
                  <label className="form-label small fw-semibold">Technical Skills</label>
                  <div className="input-group mb-2">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Add a skill (e.g. React, MongoDB)"
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag('skills', skillInput, setSkillInput);
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-primary"
                      onClick={() => addTag('skills', skillInput, setSkillInput)}
                    >
                      Add Skill
                    </button>
                  </div>
                  <div className="d-flex flex-wrap gap-1 mb-2">
                    {form.skills.map((skill) => (
                      <span key={skill} className="tu-skill-pill">
                        {skill}
                        <button
                          type="button"
                          className="btn-close"
                          style={{ fontSize: '0.55rem' }}
                          onClick={() => removeTag('skills', skill)}
                        />
                      </span>
                    ))}
                  </div>
                  <div className="small text-muted">
                    Quick add:{' '}
                    {SUGGESTED_SKILLS.filter((s) => !form.skills.includes(s)).map((s) => (
                      <button
                        key={s}
                        type="button"
                        className="btn btn-link btn-sm p-0 me-2 text-decoration-none"
                        onClick={() => addTag('skills', s, () => {})}
                      >
                        + {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="col-12">
                  <label className="form-label small fw-semibold">Interests & Domains</label>
                  <div className="input-group mb-2">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Add an interest (e.g. EdTech, AI, Sustainability)"
                      value={interestInput}
                      onChange={(e) => setInterestInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag('interests', interestInput, setInterestInput);
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-primary"
                      onClick={() => addTag('interests', interestInput, setInterestInput)}
                    >
                      Add Interest
                    </button>
                  </div>
                  <div className="d-flex flex-wrap gap-1">
                    {form.interests.map((item) => (
                      <span key={item} className="tu-interest-pill">
                        {item}
                        <button
                          type="button"
                          className="btn-close"
                          style={{ fontSize: '0.55rem' }}
                          onClick={() => removeTag('interests', item)}
                        />
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 d-flex justify-content-end">
                <button type="submit" className="btn btn-primary px-4 fw-semibold" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
};

export default ProfilePage;
