import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  projectAPI,
  teamAPI,
  taskAPI,
  messageAPI,
  joinRequestAPI,
  invitationAPI,
  userAPI,
} from '../services/api';
import SidebarLayout from '../components/SidebarLayout';
import Avatar from '../components/Avatar';
import StatusBadge from '../components/StatusBadge';
import ReportModal from '../components/ReportModal';

const ProjectDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [membership, setMembership] = useState({
    isLeader: false,
    isMember: false,
    pendingJoinRequest: null,
    pendingInvitation: null,
  });
  const [tasks, setTasks] = useState([]);
  const [messages, setMessages] = useState([]);
  const [projectRequests, setProjectRequests] = useState([]);
  const [allStudents, setAllStudents] = useState([]);

  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Forms
  const [joinMessage, setJoinMessage] = useState('');
  const [joining, setJoining] = useState(false);

  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assignedTo: '',
    priority: 'Medium',
    dueDate: '',
  });
  const [creatingTask, setCreatingTask] = useState(false);

  const [chatText, setChatText] = useState('');
  const [isAnnouncement, setIsAnnouncement] = useState(false);
  const [sendingMsg, setSendingMsg] = useState(false);

  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    category: '',
    status: 'Open',
    maxTeamSize: 4,
    requiredSkillsText: '',
  });

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    recipientId: '',
    roleOffered: 'Team Member',
    message: '',
  });

  const [reportTarget, setReportTarget] = useState(null);

  const canCollaborate =
    membership.isLeader || membership.isMember || user?.role === 'admin';

  const loadProject = useCallback(async () => {
    try {
      const { data } = await projectAPI.getById(id);
      setProject(data.project);
      setMembership(data.membership);
      setEditForm({
        title: data.project.title,
        description: data.project.description,
        category: data.project.category,
        status: data.project.status,
        maxTeamSize: data.project.maxTeamSize,
        requiredSkillsText: (data.project.requiredSkills || []).join(', '),
      });

      const isCollab =
        data.membership.isLeader || data.membership.isMember || user?.role === 'admin';
      if (isCollab) {
        const [taskRes, msgRes] = await Promise.all([
          taskAPI.getByProject(id),
          messageAPI.getByProject(id),
        ]);
        setTasks(taskRes.data.tasks);
        setMessages(msgRes.data.messages);
      }

      if (data.membership.isLeader || user?.role === 'admin') {
        const [reqRes, stuRes] = await Promise.all([
          joinRequestAPI.getAll(),
          userAPI.getAll({}),
        ]);
        setProjectRequests(
          (reqRes.data.incoming || []).filter((r) => r.project?._id === id)
        );
        const existingMemberIds = new Set(
          (data.project.team?.members || []).map((m) => m.user?._id)
        );
        const candidates = (stuRes.data.users || []).filter(
          (u) => !existingMemberIds.has(u._id)
        );
        setAllStudents(candidates);
        if (candidates.length > 0 && !inviteForm.recipientId) {
          setInviteForm((prev) => ({ ...prev, recipientId: candidates[0]._id }));
        }
      }
    } catch (err) {
      setFeedback({
        type: 'danger',
        text: err.response?.data?.message || 'Failed to load project.',
      });
    } finally {
      setLoading(false);
    }
  }, [id, user?.role]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  // Poll chat messages every 5 seconds while Chat tab is open
  useEffect(() => {
    if (tab !== 'chat' || !canCollaborate) return undefined;
    const timer = setInterval(async () => {
      try {
        const { data } = await messageAPI.getByProject(id);
        setMessages(data.messages);
      } catch {
        // ignore transient poll errors
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [tab, canCollaborate, id]);

  const handleJoinRequest = async (e) => {
    e.preventDefault();
    setJoining(true);
    try {
      await joinRequestAPI.create({
        projectId: id,
        message: joinMessage,
      });
      setJoinMessage('');
      setFeedback({ type: 'success', text: 'Join request sent to the team leader!' });
      loadProject();
    } catch (err) {
      setFeedback({
        type: 'danger',
        text: err.response?.data?.message || 'Failed to send join request.',
      });
    } finally {
      setJoining(false);
    }
  };

  const handleRespondInvitation = async (status) => {
    if (!membership.pendingInvitation) return;
    try {
      await invitationAPI.respond(membership.pendingInvitation._id, status);
      setFeedback({
        type: 'success',
        text: status === 'Accepted' ? 'Welcome to the team!' : 'Invitation declined.',
      });
      loadProject();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Action failed.' });
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    setCreatingTask(true);
    try {
      await taskAPI.create({
        projectId: id,
        title: taskForm.title.trim(),
        description: taskForm.description.trim(),
        assignedTo: taskForm.assignedTo || undefined,
        priority: taskForm.priority,
        dueDate: taskForm.dueDate || undefined,
      });
      setTaskForm({ title: '', description: '', assignedTo: '', priority: 'Medium', dueDate: '' });
      setFeedback({ type: 'success', text: 'Task assigned!' });
      loadProject();
    } catch (err) {
      setFeedback({
        type: 'danger',
        text: err.response?.data?.message || 'Failed to create task.',
      });
    } finally {
      setCreatingTask(false);
    }
  };

  const handleTaskStatus = async (taskId, status) => {
    try {
      await taskAPI.update(taskId, { status });
      loadProject();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Update failed.' });
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await taskAPI.remove(taskId);
      loadProject();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Delete failed.' });
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    setSendingMsg(true);
    try {
      const { data } = await messageAPI.send({
        projectId: id,
        content: chatText.trim(),
        messageType: isAnnouncement ? 'announcement' : 'text',
      });
      setMessages((prev) => [...prev, data.message]);
      setChatText('');
      setIsAnnouncement(false);
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Failed to send message.' });
    } finally {
      setSendingMsg(false);
    }
  };

  const handleDeleteMessage = async (msgId) => {
    try {
      await messageAPI.remove(msgId);
      setMessages((prev) => prev.filter((m) => m._id !== msgId));
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Cannot delete message.' });
    }
  };

  const handleUpdateMemberRole = async (memberId, roleInTeam) => {
    try {
      await teamAPI.updateMemberRole(project.team._id, memberId, roleInTeam);
      loadProject();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Failed to update role.' });
    }
  };

  const handleRemoveMember = async (memberId, isSelf) => {
    const msg = isSelf ? 'Leave this project team?' : 'Remove this member from the team?';
    if (!window.confirm(msg)) return;
    try {
      await teamAPI.removeMember(project.team._id, memberId);
      setFeedback({ type: 'info', text: isSelf ? 'You left the team.' : 'Member removed.' });
      loadProject();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Action failed.' });
    }
  };

  const handleReviewJoinRequest = async (reqId, status) => {
    try {
      await joinRequestAPI.review(reqId, { status });
      setFeedback({ type: 'success', text: `Join request ${status.toLowerCase()}.` });
      loadProject();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Review failed.' });
    }
  };

  const handleEditProject = async (e) => {
    e.preventDefault();
    try {
      await projectAPI.update(id, {
        title: editForm.title.trim(),
        description: editForm.description.trim(),
        category: editForm.category,
        status: editForm.status,
        maxTeamSize: Number(editForm.maxTeamSize),
        requiredSkills: editForm.requiredSkillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setShowEditModal(false);
      setFeedback({ type: 'success', text: 'Project updated!' });
      loadProject();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Update failed.' });
    }
  };

  const handleDeleteProject = async () => {
    if (!window.confirm('Delete this project and all associated tasks, teams, and chat?')) return;
    try {
      await projectAPI.remove(id);
      navigate('/projects');
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Delete failed.' });
    }
  };

  const handleSendInvite = async (e) => {
    e.preventDefault();
    try {
      await invitationAPI.send({
        projectId: id,
        recipientId: inviteForm.recipientId,
        roleOffered: inviteForm.roleOffered,
        message: inviteForm.message,
      });
      setShowInviteModal(false);
      setInviteForm((prev) => ({ ...prev, message: '' }));
      setFeedback({ type: 'success', text: 'Invitation sent!' });
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Invite failed.' });
    }
  };

  if (loading) {
    return (
      <SidebarLayout title="Project Workspace">
        <div className="text-center py-5">
          <div className="spinner-border text-primary" />
        </div>
      </SidebarLayout>
    );
  }

  if (!project) {
    return (
      <SidebarLayout title="Project Not Found">
        <div className="tu-card p-5 text-center">
          <p className="text-muted">This project may have been removed.</p>
          <Link to="/projects" className="btn btn-primary btn-sm">
            Back to Projects
          </Link>
        </div>
      </SidebarLayout>
    );
  }

  const teamMembers = project.team?.members || [];
  const isLeaderOrAdmin = membership.isLeader || user?.role === 'admin';

  return (
    <SidebarLayout
      title={project.title}
      subtitle={`${project.category} • Led by ${project.leader?.name}`}
      actions={
        <div className="d-flex gap-2 align-items-center">
          <StatusBadge status={project.status} />
          <button
            className="btn btn-sm btn-outline-secondary"
            onClick={() =>
              setReportTarget({
                type: 'Project',
                id: project._id,
                label: project.title,
              })
            }
          >
            <i className="bi bi-flag me-1" /> Report
          </button>
          {isLeaderOrAdmin && (
            <>
              <button
                className="btn btn-sm btn-outline-primary"
                onClick={() => setShowEditModal(true)}
              >
                <i className="bi bi-pencil me-1" /> Edit
              </button>
              <button className="btn btn-sm btn-outline-danger" onClick={handleDeleteProject}>
                <i className="bi bi-trash" />
              </button>
            </>
          )}
        </div>
      }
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

      {membership.pendingInvitation && (
        <div className="alert alert-info d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <i className="bi bi-envelope-paper-fill me-2" />
            You have been invited to join this team as{' '}
            <strong>{membership.pendingInvitation.roleOffered}</strong>!
          </div>
          <div className="d-flex gap-2">
            <button
              className="btn btn-sm btn-primary"
              onClick={() => handleRespondInvitation('Accepted')}
            >
              Accept Invitation
            </button>
            <button
              className="btn btn-sm btn-outline-danger"
              onClick={() => handleRespondInvitation('Declined')}
            >
              Decline
            </button>
          </div>
        </div>
      )}

      <div className="tu-card p-3 p-md-4 mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-md-8">
            <div className="d-flex justify-content-between small mb-1">
              <span className="fw-semibold text-muted">Overall Task Completion Progress</span>
              <span className="fw-bold text-primary">{project.progress || 0}%</span>
            </div>
            <div className="progress tu-progress" style={{ height: '10px' }}>
              <div className="progress-bar" style={{ width: `${project.progress || 0}%` }} />
            </div>
          </div>
          <div className="col-md-4 d-flex justify-content-md-end gap-3 small text-muted">
            <span>
              <i className="bi bi-people-fill text-primary me-1" />
              {teamMembers.length} / {project.maxTeamSize} Members
            </span>
            {project.deadline && (
              <span>
                <i className="bi bi-calendar-event text-primary me-1" />
                Due {new Date(project.deadline).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>
      </div>

      <ul className="nav nav-pills gap-2 mb-3">
        <li className="nav-item">
          <button
            className={`nav-link ${tab === 'overview' ? 'active' : 'bg-white border text-dark'}`}
            onClick={() => setTab('overview')}
          >
            <i className="bi bi-info-circle me-1" /> Overview & Team
          </button>
        </li>
        {canCollaborate && (
          <>
            <li className="nav-item">
              <button
                className={`nav-link ${tab === 'tasks' ? 'active' : 'bg-white border text-dark'}`}
                onClick={() => setTab('tasks')}
              >
                <i className="bi bi-check2-square me-1" /> Tasks ({tasks.length})
              </button>
            </li>
            <li className="nav-item">
              <button
                className={`nav-link ${tab === 'chat' ? 'active' : 'bg-white border text-dark'}`}
                onClick={() => setTab('chat')}
              >
                <i className="bi bi-chat-dots me-1" /> Team Chat ({messages.length})
              </button>
            </li>
          </>
        )}
        {isLeaderOrAdmin && (
          <li className="nav-item">
            <button
              className={`nav-link ${tab === 'requests' ? 'active' : 'bg-white border text-dark'}`}
              onClick={() => setTab('requests')}
            >
              <i className="bi bi-person-plus me-1" /> Join Requests (
              {projectRequests.filter((r) => r.status === 'Pending').length})
            </button>
          </li>
        )}
      </ul>

      {tab === 'overview' && (
        <div className="row g-4">
          <div className="col-lg-7">
            <div className="tu-card p-4 mb-4">
              <h5 className="fw-bold mb-2">Project Description</h5>
              <p className="text-muted mb-4" style={{ whiteSpace: 'pre-line', lineHeight: 1.65 }}>
                {project.description}
              </p>

              <div className="mb-3">
                <div className="small fw-semibold mb-2">Required Skills</div>
                <div className="d-flex flex-wrap gap-1">
                  {(project.requiredSkills || []).map((s) => (
                    <span key={s} className="tu-skill-pill">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {(project.interests || []).length > 0 && (
                <div>
                  <div className="small fw-semibold mb-2">Domain Interests</div>
                  <div className="d-flex flex-wrap gap-1">
                    {project.interests.map((i) => (
                      <span key={i} className="tu-interest-pill">
                        {i}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {!membership.isMember && !membership.isLeader && user?.role !== 'admin' && (
              <div className="tu-card p-4">
                <h5 className="fw-bold mb-2">Interested in Joining This Team?</h5>
                {membership.pendingJoinRequest ? (
                  <div className="alert alert-warning py-2 small mb-0">
                    Your join request is currently <strong>Pending</strong> review by{' '}
                    {project.leader?.name}.
                  </div>
                ) : teamMembers.length >= project.maxTeamSize ? (
                  <div className="alert alert-secondary py-2 small mb-0">
                    This team has reached full capacity ({project.maxTeamSize} members).
                  </div>
                ) : (
                  <form onSubmit={handleJoinRequest}>
                    <textarea
                      className="form-control mb-2"
                      rows="3"
                      placeholder="Introduce yourself and share how your skills can help..."
                      value={joinMessage}
                      onChange={(e) => setJoinMessage(e.target.value)}
                      required
                    />
                    <button type="submit" className="btn btn-primary" disabled={joining}>
                      {joining ? 'Sending Request...' : 'Send Join Request'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          <div className="col-lg-5">
            <div className="tu-card p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">
                  Team Roster ({teamMembers.length}/{project.maxTeamSize})
                </h5>
                {isLeaderOrAdmin && teamMembers.length < project.maxTeamSize && (
                  <button
                    className="btn btn-sm btn-primary"
                    onClick={() => setShowInviteModal(true)}
                  >
                    <i className="bi bi-person-plus me-1" /> Invite
                  </button>
                )}
              </div>

              <div className="d-flex flex-column gap-3">
                {teamMembers.map((m) => {
                  const memberUser = m.user;
                  if (!memberUser) return null;
                  const isTeamLeader = memberUser._id === project.leader?._id;
                  const isSelf = memberUser._id === user?._id;

                  return (
                    <div
                      key={memberUser._id}
                      className="border rounded-3 p-2 p-md-3 d-flex justify-content-between align-items-center gap-2 bg-light-subtle"
                    >
                      <div className="d-flex align-items-center gap-2 min-w-0">
                        <Avatar name={memberUser.name} src={memberUser.avatar} size="sm" />
                        <div className="min-w-0">
                          <div className="fw-semibold small text-truncate">
                            {memberUser.name}
                            {isTeamLeader && (
                              <span className="badge bg-primary ms-2">Leader</span>
                            )}
                          </div>
                          <div className="text-muted text-truncate" style={{ fontSize: '0.75rem' }}>
                            {m.roleInTeam} • {memberUser.department}
                          </div>
                        </div>
                      </div>

                      <div className="d-flex align-items-center gap-1">
                        {isLeaderOrAdmin && !isTeamLeader && (
                          <button
                            className="btn btn-sm btn-outline-primary"
                            title="Edit team role"
                            onClick={() => {
                              const nextRole = window.prompt(
                                `Assign team role for ${memberUser.name}:`,
                                m.roleInTeam
                              );
                              if (nextRole) handleUpdateMemberRole(memberUser._id, nextRole);
                            }}
                          >
                            <i className="bi bi-tag" />
                          </button>
                        )}
                        {(isLeaderOrAdmin || isSelf) && !isTeamLeader && (
                          <button
                            className="btn btn-sm btn-outline-danger"
                            title={isSelf ? 'Leave team' : 'Remove member'}
                            onClick={() => handleRemoveMember(memberUser._id, isSelf)}
                          >
                            <i className="bi bi-person-dash" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'tasks' && canCollaborate && (
        <div className="row g-4">
          {isLeaderOrAdmin && (
            <div className="col-lg-4">
              <div className="tu-card p-4">
                <h5 className="fw-bold mb-3">Assign New Task</h5>
                <form onSubmit={handleCreateTask}>
                  <div className="mb-2">
                    <label className="form-label small fw-semibold">Task Title *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="e.g. Build REST endpoint"
                      value={taskForm.title}
                      onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label small fw-semibold">Description</label>
                    <textarea
                      className="form-control form-control-sm"
                      rows="2"
                      value={taskForm.description}
                      onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label small fw-semibold">Assign To</label>
                    <select
                      className="form-select form-select-sm"
                      value={taskForm.assignedTo}
                      onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}
                    >
                      <option value="">Unassigned</option>
                      {teamMembers.map((m) => (
                        <option key={m.user?._id} value={m.user?._id}>
                          {m.user?.name} ({m.roleInTeam})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Priority</label>
                      <select
                        className="form-select form-select-sm"
                        value={taskForm.priority}
                        onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Urgent">Urgent</option>
                      </select>
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Due Date</label>
                      <input
                        type="date"
                        className="form-control form-control-sm"
                        value={taskForm.dueDate}
                        onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm w-100 fw-semibold"
                    disabled={creatingTask}
                  >
                    {creatingTask ? 'Adding...' : 'Create & Assign Task'}
                  </button>
                </form>
              </div>
            </div>
          )}

          <div className={isLeaderOrAdmin ? 'col-lg-8' : 'col-12'}>
            <div className="tu-card p-3 p-md-4">
              <h5 className="fw-bold mb-3">Project Task Board</h5>
              {tasks.length === 0 ? (
                <p className="text-muted small mb-0">No tasks assigned yet.</p>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {tasks.map((t) => (
                    <div
                      key={t._id}
                      className="border rounded-3 p-3 d-flex flex-wrap justify-content-between align-items-center gap-2 bg-light-subtle"
                    >
                      <div style={{ maxWidth: '520px' }}>
                        <div className="d-flex align-items-center gap-2 mb-1">
                          <span className="fw-bold small">{t.title}</span>
                          <StatusBadge status={t.priority} />
                        </div>
                        {t.description && <div className="small text-muted mb-1">{t.description}</div>}
                        <div className="small text-muted" style={{ fontSize: '0.76rem' }}>
                          Assignee: <strong>{t.assignedTo?.name || 'Unassigned'}</strong>
                          {t.dueDate && ` • Due ${new Date(t.dueDate).toLocaleDateString()}`}
                        </div>
                      </div>

                      <div className="d-flex align-items-center gap-2">
                        <select
                          className="form-select form-select-sm"
                          style={{ width: '135px' }}
                          value={t.status}
                          onChange={(e) => handleTaskStatus(t._id, e.target.value)}
                        >
                          <option value="Todo">Todo</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Review">Review</option>
                          <option value="Done">Done</option>
                        </select>
                        {isLeaderOrAdmin && (
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDeleteTask(t._id)}
                          >
                            <i className="bi bi-trash" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'chat' && canCollaborate && (
        <div className="tu-card p-3 p-md-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold mb-0">Team Communication Channel</h5>
            <span className="small text-muted">
              <i className="bi bi-arrow-repeat me-1" /> Auto-syncing
            </span>
          </div>

          <div className="tu-chat-box mb-3 d-flex flex-column gap-3">
            {messages.length === 0 ? (
              <div className="text-center text-muted small my-auto">
                No messages yet. Say hello to your teammates!
              </div>
            ) : (
              messages.map((msg) => {
                const isOwn = msg.sender?._id === user?._id;
                const isAnnounce = msg.messageType === 'announcement';
                return (
                  <div
                    key={msg._id}
                    className={`d-flex flex-column ${
                      isOwn ? 'align-items-end' : 'align-items-start'
                    }`}
                  >
                    <div className="d-flex align-items-center gap-2 mb-1 small text-muted">
                      {!isOwn && <Avatar name={msg.sender?.name} src={msg.sender?.avatar} size="xs" />}
                      <span className="fw-semibold text-dark">{msg.sender?.name}</span>
                      <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div
                      className={`tu-msg-bubble ${
                        isAnnounce
                          ? 'tu-msg-announcement'
                          : isOwn
                          ? 'tu-msg-own'
                          : 'tu-msg-other'
                      }`}
                    >
                      {isAnnounce && (
                        <div className="fw-bold small mb-1">
                          <i className="bi bi-megaphone-fill me-1" />
                          Team Announcement
                        </div>
                      )}
                      <div>{msg.content}</div>
                      <div className="d-flex justify-content-end gap-2 mt-1 opacity-75" style={{ fontSize: '0.72rem' }}>
                        {!isOwn && (
                          <button
                            type="button"
                            className="btn btn-link btn-sm p-0 text-reset text-decoration-none"
                            onClick={() =>
                              setReportTarget({
                                type: 'Message',
                                id: msg._id,
                                label: `Message from ${msg.sender?.name}`,
                              })
                            }
                          >
                            Report
                          </button>
                        )}
                        {(isOwn || isLeaderOrAdmin) && (
                          <button
                            type="button"
                            className="btn btn-link btn-sm p-0 text-reset text-decoration-none"
                            onClick={() => handleDeleteMessage(msg._id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleSendMessage}>
            <div className="input-group">
              <input
                type="text"
                className="form-control"
                placeholder="Write a message to your team..."
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
              />
              <button type="submit" className="btn btn-primary px-4" disabled={sendingMsg}>
                <i className="bi bi-send-fill me-1" /> Send
              </button>
            </div>
            {membership.isLeader && (
              <div className="form-check mt-2">
                <input
                  className="form-check-input"
                  type="checkbox"
                  id="announceCheck"
                  checked={isAnnouncement}
                  onChange={(e) => setIsAnnouncement(e.target.checked)}
                />
                <label className="form-check-label small text-muted" htmlFor="announceCheck">
                  Send as highlighted Team Announcement
                </label>
              </div>
            )}
          </form>
        </div>
      )}

      {tab === 'requests' && isLeaderOrAdmin && (
        <div className="tu-card p-4">
          <h5 className="fw-bold mb-3">Incoming Join Requests for This Project</h5>
          {projectRequests.length === 0 ? (
            <p className="text-muted small mb-0">No join requests yet.</p>
          ) : (
            <div className="d-flex flex-column gap-3">
              {projectRequests.map((req) => (
                <div key={req._id} className="border rounded-3 p-3 bg-light-subtle">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <div className="d-flex align-items-center gap-2">
                      <Avatar name={req.applicant?.name} src={req.applicant?.avatar} size="sm" />
                      <div>
                        <div className="fw-bold small">{req.applicant?.name}</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {req.applicant?.department} • {req.applicant?.academicYear}
                        </div>
                      </div>
                    </div>
                    <StatusBadge status={req.status} />
                  </div>
                  <p className="small text-muted mb-2">{req.message}</p>
                  {req.status === 'Pending' && (
                    <div className="d-flex gap-2">
                      <button
                        className="btn btn-sm btn-success"
                        onClick={() => handleReviewJoinRequest(req._id, 'Approved')}
                      >
                        Approve & Add to Team
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleReviewJoinRequest(req._id, 'Rejected')}
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showEditModal && (
        <div
          className="modal d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)', zIndex: 1055 }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold">Edit Project</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowEditModal(false)}
                />
              </div>
              <form onSubmit={handleEditProject}>
                <div className="modal-body row g-3">
                  <div className="col-md-8">
                    <label className="form-label small fw-semibold">Title</label>
                    <input
                      type="text"
                      className="form-control"
                      value={editForm.title}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">Status</label>
                    <select
                      className="form-select"
                      value={editForm.status}
                      onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                      <option value="Archived">Archived</option>
                    </select>
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-semibold">Description</label>
                    <textarea
                      className="form-control"
                      rows="3"
                      value={editForm.description}
                      onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-md-4">
                    <label className="form-label small fw-semibold">Max Team Size</label>
                    <input
                      type="number"
                      min={teamMembers.length || 2}
                      max="20"
                      className="form-control"
                      value={editForm.maxTeamSize}
                      onChange={(e) => setEditForm({ ...editForm, maxTeamSize: e.target.value })}
                    />
                  </div>
                  <div className="col-md-8">
                    <label className="form-label small fw-semibold">
                      Required Skills (comma separated)
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={editForm.requiredSkillsText}
                      onChange={(e) =>
                        setEditForm({ ...editForm, requiredSkillsText: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div className="modal-footer border-top">
                  <button
                    type="button"
                    className="btn btn-light"
                    onClick={() => setShowEditModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save Project Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showInviteModal && (
        <div
          className="modal d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)', zIndex: 1055 }}
        >
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold">Invite Student to Team</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowInviteModal(false)}
                />
              </div>
              <form onSubmit={handleSendInvite}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Student</label>
                    <select
                      className="form-select"
                      value={inviteForm.recipientId}
                      onChange={(e) =>
                        setInviteForm({ ...inviteForm, recipientId: e.target.value })
                      }
                      required
                    >
                      {allStudents.length === 0 ? (
                        <option value="">No available students</option>
                      ) : (
                        allStudents.map((s) => (
                          <option key={s._id} value={s._id}>
                            {s.name} — {(s.skills || []).slice(0, 3).join(', ')}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Role Offered</label>
                    <input
                      type="text"
                      className="form-control"
                      value={inviteForm.roleOffered}
                      onChange={(e) =>
                        setInviteForm({ ...inviteForm, roleOffered: e.target.value })
                      }
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label small fw-semibold">Message</label>
                    <textarea
                      className="form-control"
                      rows="3"
                      value={inviteForm.message}
                      onChange={(e) => setInviteForm({ ...inviteForm, message: e.target.value })}
                    />
                  </div>
                </div>
                <div className="modal-footer border-top">
                  <button
                    type="button"
                    className="btn btn-light"
                    onClick={() => setShowInviteModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={allStudents.length === 0}
                  >
                    Send Invitation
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
        targetType={reportTarget?.type}
        targetId={reportTarget?.id}
        targetLabel={reportTarget?.label}
        onSubmitted={(msg) => setFeedback({ type: 'success', text: msg })}
      />
    </SidebarLayout>
  );
};

export default ProjectDetailPage;
