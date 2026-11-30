import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { userAPI, projectAPI, invitationAPI } from '../services/api';
import SidebarLayout from '../components/SidebarLayout';
import Avatar from '../components/Avatar';
import StatusBadge from '../components/StatusBadge';
import ReportModal from '../components/ReportModal';

const StudentsPage = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [myLedProjects, setMyLedProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    skill: '',
    interest: '',
    availability: '',
  });

  const [inviteTarget, setInviteTarget] = useState(null);
  const [inviteForm, setInviteForm] = useState({
    projectId: '',
    roleOffered: 'Team Member',
    message: '',
  });
  const [inviteStatus, setInviteStatus] = useState({ type: '', text: '' });
  const [sendingInvite, setSendingInvite] = useState(false);

  const [reportTarget, setReportTarget] = useState(null);
  const [toast, setToast] = useState('');

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.skill.trim()) params.skill = filters.skill.trim();
      if (filters.interest.trim()) params.interest = filters.interest.trim();
      if (filters.availability) params.availability = filters.availability;

      const { data } = await userAPI.getAll(params);
      setStudents(data.users.filter((u) => u._id !== user?._id));
    } catch (err) {
      console.error('Fetch students error:', err);
    } finally {
      setLoading(false);
    }
  }, [filters, user?._id]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  useEffect(() => {
    const loadLedProjects = async () => {
      if (user?.role !== 'leader' && user?.role !== 'admin') return;
      try {
        const { data } = await projectAPI.getAll({ mine: 'true' });
        const led = data.projects.filter((p) => p.leader?._id === user._id);
        setMyLedProjects(led);
        if (led.length > 0) {
          setInviteForm((prev) => ({ ...prev, projectId: led[0]._id }));
        }
      } catch (err) {
        console.error(err);
      }
    };
    loadLedProjects();
  }, [user?._id, user?.role]);

  const openInviteModal = (student) => {
    setInviteTarget(student);
    setInviteStatus({ type: '', text: '' });
    if (myLedProjects.length > 0 && !inviteForm.projectId) {
      setInviteForm((prev) => ({ ...prev, projectId: myLedProjects[0]._id }));
    }
  };

  const handleSendInvite = async (e) => {
    e.preventDefault();
    if (!inviteForm.projectId) {
      setInviteStatus({ type: 'danger', text: 'Create a project first before inviting students.' });
      return;
    }
    setSendingInvite(true);
    setInviteStatus({ type: '', text: '' });
    try {
      await invitationAPI.send({
        projectId: inviteForm.projectId,
        recipientId: inviteTarget._id,
        roleOffered: inviteForm.roleOffered,
        message: inviteForm.message,
      });
      setInviteTarget(null);
      setInviteForm((prev) => ({ ...prev, message: '' }));
      setToast(`Invitation sent to ${inviteTarget.name}!`);
    } catch (err) {
      setInviteStatus({
        type: 'danger',
        text: err.response?.data?.message || 'Could not send invitation.',
      });
    } finally {
      setSendingInvite(false);
    }
  };

  const canInvite = user?.role === 'leader' || user?.role === 'admin';

  return (
    <SidebarLayout
      title="Student Directory"
      subtitle="Discover teammates by skills, domain interests, and availability"
    >
      {toast && (
        <div className="alert alert-success alert-dismissible fade show py-2 small" role="alert">
          {toast}
          <button type="button" className="btn-close" onClick={() => setToast('')} />
        </div>
      )}

      <div className="tu-card p-3 mb-4">
        <div className="row g-2">
          <div className="col-md-4">
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Search name, department, bio..."
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            />
          </div>
          <div className="col-sm-4 col-md-3">
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Filter by skill (e.g. Python)"
              value={filters.skill}
              onChange={(e) => setFilters((f) => ({ ...f, skill: e.target.value }))}
            />
          </div>
          <div className="col-sm-4 col-md-3">
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Filter by interest (e.g. AI)"
              value={filters.interest}
              onChange={(e) => setFilters((f) => ({ ...f, interest: e.target.value }))}
            />
          </div>
          <div className="col-sm-4 col-md-2">
            <select
              className="form-select form-select-sm"
              value={filters.availability}
              onChange={(e) => setFilters((f) => ({ ...f, availability: e.target.value }))}
            >
              <option value="">All Availability</option>
              <option value="Available">Available</option>
              <option value="Open to Collaborate">Open to Collaborate</option>
              <option value="Busy">Busy</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" />
        </div>
      ) : students.length === 0 ? (
        <div className="tu-card p-5 text-center">
          <p className="text-muted mb-0">No students match the selected filters.</p>
        </div>
      ) : (
        <div className="row g-3">
          {students.map((student) => (
            <div key={student._id} className="col-md-6 col-xl-4">
              <div className="tu-card tu-card-hover p-3 p-md-4 h-100 d-flex flex-column">
                <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                  <div className="d-flex align-items-center gap-3">
                    <Avatar name={student.name} src={student.avatar} size="md" />
                    <div>
                      <h6 className="fw-bold mb-0">{student.name}</h6>
                      <div className="text-muted small">
                        {student.department} • {student.academicYear}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={student.role} />
                </div>

                <p className="small text-muted mb-3 flex-grow-1">
                  {student.bio || 'Student collaborator ready to build impactful projects.'}
                </p>

                <div className="mb-2">
                  <div className="small fw-semibold text-dark mb-1">Skills</div>
                  <div className="d-flex flex-wrap gap-1">
                    {(student.skills || []).slice(0, 5).map((s) => (
                      <span key={s} className="tu-skill-pill">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                {(student.interests || []).length > 0 && (
                  <div className="mb-3">
                    <div className="small fw-semibold text-dark mb-1">Interests</div>
                    <div className="d-flex flex-wrap gap-1">
                      {student.interests.slice(0, 4).map((i) => (
                        <span key={i} className="tu-interest-pill">
                          {i}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="d-flex justify-content-between align-items-center pt-2 border-top mt-auto">
                  <span className="badge bg-light text-primary border">{student.availability}</span>
                  <div className="d-flex gap-1">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      title="Report user"
                      onClick={() => setReportTarget(student)}
                    >
                      <i className="bi bi-flag" />
                    </button>
                    {canInvite && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary fw-medium"
                        onClick={() => openInviteModal(student)}
                      >
                        <i className="bi bi-send me-1" /> Invite
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {inviteTarget && (
        <div
          className="modal d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)', zIndex: 1055 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold text-primary">
                  Invite {inviteTarget.name}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setInviteTarget(null)}
                />
              </div>
              <form onSubmit={handleSendInvite}>
                <div className="modal-body">
                  {inviteStatus.text && (
                    <div className={`alert alert-${inviteStatus.type} py-2 small`}>
                      {inviteStatus.text}
                    </div>
                  )}
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Select Project *</label>
                    <select
                      className="form-select"
                      value={inviteForm.projectId}
                      onChange={(e) => setInviteForm({ ...inviteForm, projectId: e.target.value })}
                      required
                    >
                      {myLedProjects.length === 0 ? (
                        <option value="">No led projects available</option>
                      ) : (
                        myLedProjects.map((p) => (
                          <option key={p._id} value={p._id}>
                            {p.title}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Offered Team Role</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Frontend Developer, ML Engineer"
                      value={inviteForm.roleOffered}
                      onChange={(e) =>
                        setInviteForm({ ...inviteForm, roleOffered: e.target.value })
                      }
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label small fw-semibold">Invitation Note</label>
                    <textarea
                      className="form-control"
                      rows="3"
                      placeholder="Explain why they would be a great fit..."
                      value={inviteForm.message}
                      onChange={(e) => setInviteForm({ ...inviteForm, message: e.target.value })}
                    />
                  </div>
                </div>
                <div className="modal-footer border-top">
                  <button
                    type="button"
                    className="btn btn-light"
                    onClick={() => setInviteTarget(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={sendingInvite || myLedProjects.length === 0}
                  >
                    {sendingInvite ? 'Sending...' : 'Send Invitation'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <ReportModal
        show={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType="User"
        targetId={reportTarget?._id}
        targetLabel={reportTarget?.name}
        onSubmitted={(msg) => setToast(msg)}
      />
    </SidebarLayout>
  );
};

export default StudentsPage;
