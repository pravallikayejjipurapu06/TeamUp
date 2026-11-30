import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI, projectAPI } from '../services/api';
import SidebarLayout from '../components/SidebarLayout';
import Avatar from '../components/Avatar';
import StatusBadge from '../components/StatusBadge';

const AdminDashboardPage = () => {
  const [tab, setTab] = useState('users');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [reports, setReports] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [reportFilter, setReportFilter] = useState('All');
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, projRes, repRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getUsers(userSearch ? { search: userSearch } : {}),
        adminAPI.getProjects(),
        adminAPI.getReports(reportFilter !== 'All' ? { status: reportFilter } : {}),
      ]);
      setStats(statsRes.data.stats);
      setUsers(usersRes.data.users);
      setProjects(projRes.data.projects);
      setReports(repRes.data.reports);
    } catch (err) {
      setFeedback({
        type: 'danger',
        text: err.response?.data?.message || 'Failed to load admin data',
      });
    } finally {
      setLoading(false);
    }
  }, [userSearch, reportFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleUserUpdate = async (id, payload) => {
    try {
      await adminAPI.updateUser(id, payload);
      setFeedback({ type: 'success', text: 'User updated.' });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Update failed' });
    }
  };

  const handleDeleteUser = async (id, name) => {
    if (!window.confirm(`Delete user "${name}" permanently?`)) return;
    try {
      await adminAPI.deleteUser(id);
      setFeedback({ type: 'info', text: 'User removed.' });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Delete failed' });
    }
  };

  const handleProjectUpdate = async (id, payload) => {
    try {
      await adminAPI.updateProject(id, payload);
      setFeedback({ type: 'success', text: 'Project updated.' });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Update failed' });
    }
  };

  const handleDeleteProject = async (id, title) => {
    if (!window.confirm(`Delete project "${title}" and its team/tasks/messages?`)) return;
    try {
      await projectAPI.remove(id);
      setFeedback({ type: 'info', text: 'Project deleted.' });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Delete failed' });
    }
  };

  const handleResolveReport = async (id, status, action) => {
    try {
      await adminAPI.resolveReport(id, {
        status,
        action,
        adminNotes: action ? `Action taken: ${action}` : `Marked ${status}`,
      });
      setFeedback({ type: 'success', text: `Report marked as ${status}.` });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Moderation failed' });
    }
  };

  return (
    <SidebarLayout
      title="Admin Governance Dashboard"
      subtitle="Manage student accounts, project moderation, and reported content"
    >
      {feedback.text && (
        <div className={`alert alert-${feedback.type} alert-dismissible py-2 small`}>
          {feedback.text}
          <button
            type="button"
            className="btn-close"
            onClick={() => setFeedback({ type: '', text: '' })}
          />
        </div>
      )}

      {stats && (
        <div className="row g-3 mb-4">
          <div className="col-6 col-lg-3">
            <div className="tu-card tu-stat-card p-3">
              <div className="small text-muted">Total Users</div>
              <div className="fs-3 fw-bold text-primary">{stats.totalUsers}</div>
              <div className="small text-muted">{stats.suspendedUsers} suspended</div>
            </div>
          </div>
          <div className="col-6 col-lg-3">
            <div className="tu-card tu-stat-card p-3">
              <div className="small text-muted">Projects</div>
              <div className="fs-3 fw-bold text-primary">{stats.totalProjects}</div>
              <div className="small text-muted">{stats.openProjects} open for joining</div>
            </div>
          </div>
          <div className="col-6 col-lg-3">
            <div className="tu-card tu-stat-card p-3">
              <div className="small text-muted">Teams & Tasks</div>
              <div className="fs-3 fw-bold text-primary">{stats.totalTeams}</div>
              <div className="small text-muted">{stats.totalTasks} tracked tasks</div>
            </div>
          </div>
          <div className="col-6 col-lg-3">
            <div className="tu-card tu-stat-card p-3 border-danger">
              <div className="small text-muted">Open Reports</div>
              <div className="fs-3 fw-bold text-danger">{stats.openReports}</div>
              <div className="small text-muted">Pending review</div>
            </div>
          </div>
        </div>
      )}

      <ul className="nav nav-pills gap-2 mb-3">
        <li className="nav-item">
          <button
            className={`nav-link ${tab === 'users' ? 'active' : 'bg-white border text-dark'}`}
            onClick={() => setTab('users')}
          >
            <i className="bi bi-people me-1" /> Users ({users.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${tab === 'projects' ? 'active' : 'bg-white border text-dark'}`}
            onClick={() => setTab('projects')}
          >
            <i className="bi bi-kanban me-1" /> Projects ({projects.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${tab === 'reports' ? 'active' : 'bg-white border text-dark'}`}
            onClick={() => setTab('reports')}
          >
            <i className="bi bi-flag-fill me-1" /> Reported Content ({reports.length})
          </button>
        </li>
      </ul>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" />
        </div>
      ) : (
        <>
          {tab === 'users' && (
            <div className="tu-card p-3">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold mb-0">Platform Users</h6>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  style={{ maxWidth: '260px' }}
                  placeholder="Search user name or email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                />
              </div>
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light small">
                    <tr>
                      <th>User</th>
                      <th>Department</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u._id}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <Avatar name={u.name} src={u.avatar} size="sm" />
                            <div>
                              <div className="fw-semibold small">{u.name}</div>
                              <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                {u.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="small">{u.department}</td>
                        <td style={{ width: '150px' }}>
                          <select
                            className="form-select form-select-sm"
                            value={u.role}
                            onChange={(e) => handleUserUpdate(u._id, { role: e.target.value })}
                          >
                            <option value="member">member</option>
                            <option value="leader">leader</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                        <td>
                          <StatusBadge status={u.status} />
                        </td>
                        <td className="text-end">
                          <div className="btn-group btn-group-sm">
                            {u.status === 'active' ? (
                              <button
                                className="btn btn-outline-warning"
                                onClick={() => handleUserUpdate(u._id, { status: 'suspended' })}
                              >
                                Suspend
                              </button>
                            ) : (
                              <button
                                className="btn btn-outline-success"
                                onClick={() => handleUserUpdate(u._id, { status: 'active' })}
                              >
                                Activate
                              </button>
                            )}
                            <button
                              className="btn btn-outline-danger"
                              onClick={() => handleDeleteUser(u._id, u.name)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'projects' && (
            <div className="tu-card p-3">
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light small">
                    <tr>
                      <th>Project</th>
                      <th>Leader</th>
                      <th>Team</th>
                      <th>Featured</th>
                      <th>Status</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects.map((p) => (
                      <tr key={p._id}>
                        <td>
                          <Link
                            to={`/projects/${p._id}`}
                            className="fw-semibold small text-decoration-none"
                          >
                            {p.title}
                          </Link>
                          <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                            {p.category} • {p.progress}% done
                          </div>
                        </td>
                        <td className="small">{p.leader?.name}</td>
                        <td className="small">
                          {p.team?.members?.length || 1}/{p.maxTeamSize}
                        </td>
                        <td>
                          <button
                            className={`btn btn-sm ${
                              p.isFeatured ? 'btn-warning' : 'btn-outline-secondary'
                            }`}
                            onClick={() =>
                              handleProjectUpdate(p._id, { isFeatured: !p.isFeatured })
                            }
                          >
                            <i className="bi bi-star-fill" />
                          </button>
                        </td>
                        <td style={{ width: '150px' }}>
                          <select
                            className="form-select form-select-sm"
                            value={p.status}
                            onChange={(e) => handleProjectUpdate(p._id, { status: e.target.value })}
                          >
                            <option value="Open">Open</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                            <option value="Archived">Archived</option>
                          </select>
                        </td>
                        <td className="text-end">
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDeleteProject(p._id, p.title)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'reports' && (
            <div className="tu-card p-3 p-md-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold mb-0">Moderation Queue</h6>
                <select
                  className="form-select form-select-sm w-auto"
                  value={reportFilter}
                  onChange={(e) => setReportFilter(e.target.value)}
                >
                  <option value="All">All Reports</option>
                  <option value="Open">Open</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Dismissed">Dismissed</option>
                </select>
              </div>

              {reports.length === 0 ? (
                <p className="text-muted small mb-0">No reports in this category.</p>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {reports.map((rep) => (
                    <div key={rep._id} className="border rounded-3 p-3 bg-light-subtle">
                      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                        <div>
                          <span className="badge bg-danger-subtle text-danger me-2">
                            {rep.targetType}
                          </span>
                          <strong className="small">{rep.targetSummary}</strong>
                          <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                            Reason: <strong>{rep.reason}</strong> • Reported by{' '}
                            {rep.reporter?.name} ({rep.reporter?.email})
                          </div>
                        </div>
                        <StatusBadge status={rep.status} />
                      </div>
                      {rep.details && <p className="small text-dark mb-2">{rep.details}</p>}
                      {rep.adminNotes && (
                        <div className="small text-primary mb-2">
                          <i className="bi bi-shield-check me-1" />
                          Admin Note: {rep.adminNotes}
                        </div>
                      )}
                      {['Open', 'Under Review'].includes(rep.status) && (
                        <div className="d-flex flex-wrap gap-2">
                          <button
                            className="btn btn-sm btn-success"
                            onClick={() => handleResolveReport(rep._id, 'Resolved')}
                          >
                            Resolve
                          </button>
                          <button
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => handleResolveReport(rep._id, 'Dismissed')}
                          >
                            Dismiss
                          </button>
                          {rep.targetType === 'User' && (
                            <button
                              className="btn btn-sm btn-danger"
                              onClick={() =>
                                handleResolveReport(rep._id, 'Resolved', 'suspend_user')
                              }
                            >
                              Suspend Reported User
                            </button>
                          )}
                          {rep.targetType === 'Project' && (
                            <button
                              className="btn btn-sm btn-warning"
                              onClick={() =>
                                handleResolveReport(rep._id, 'Resolved', 'archive_project')
                              }
                            >
                              Archive Project
                            </button>
                          )}
                          {rep.targetType === 'Message' && (
                            <button
                              className="btn btn-sm btn-danger"
                              onClick={() =>
                                handleResolveReport(rep._id, 'Resolved', 'delete_message')
                              }
                            >
                              Delete Message
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </SidebarLayout>
  );
};

export default AdminDashboardPage;
