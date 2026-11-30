import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { teamAPI, taskAPI } from '../services/api';
import SidebarLayout from '../components/SidebarLayout';
import Avatar from '../components/Avatar';
import StatusBadge from '../components/StatusBadge';

const TeamsTasksPage = () => {
  const [teams, setTeams] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [teamRes, taskRes] = await Promise.all([teamAPI.getMyTeams(), taskAPI.getMyTasks()]);
      setTeams(teamRes.data.teams);
      setTasks(taskRes.data.tasks);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load teams and tasks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTaskStatusChange = async (taskId, nextStatus) => {
    setError('');
    try {
      await taskAPI.update(taskId, { status: nextStatus });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update task status.');
    }
  };

  const filteredTasks =
    statusFilter === 'All' ? tasks : tasks.filter((t) => t.status === statusFilter);

  return (
    <SidebarLayout
      title="My Teams & Task Tracker"
      subtitle="View your collaborating project squads and update assigned tasks"
    >
      {error && (
        <div className="alert alert-danger alert-dismissible py-2 small">
          {error}
          <button type="button" className="btn-close" onClick={() => setError('')} />
        </div>
      )}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" />
        </div>
      ) : (
        <div className="row g-4">
          <div className="col-lg-5">
            <h5 className="fw-bold mb-3">Active Teams ({teams.length})</h5>
            {teams.length === 0 ? (
              <div className="tu-card p-4 text-center">
                <p className="text-muted small mb-2">You are not in any teams yet.</p>
                <Link to="/projects" className="btn btn-sm btn-primary">
                  Find a Project
                </Link>
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {teams.map((team) => (
                  <div key={team._id} className="tu-card p-3 p-md-4">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <div>
                        <h6 className="fw-bold mb-0">{team.name}</h6>
                        <Link
                          to={`/projects/${team.project?._id}`}
                          className="small text-primary text-decoration-none fw-medium"
                        >
                          {team.project?.title}
                        </Link>
                      </div>
                      <StatusBadge status={team.project?.status || 'Open'} />
                    </div>

                    <div className="mb-3">
                      <div className="d-flex justify-content-between small mb-1">
                        <span className="text-muted">Progress</span>
                        <span className="fw-semibold text-primary">
                          {team.project?.progress || 0}%
                        </span>
                      </div>
                      <div className="progress tu-progress">
                        <div
                          className="progress-bar"
                          style={{ width: `${team.project?.progress || 0}%` }}
                        />
                      </div>
                    </div>

                    <div className="small fw-semibold mb-2">
                      Members ({team.members?.length}/{team.maxSize})
                    </div>
                    <div className="d-flex flex-column gap-2 mb-3">
                      {team.members?.map((m) => (
                        <div
                          key={m.user?._id}
                          className="d-flex align-items-center justify-content-between bg-light rounded-2 px-2 py-1"
                        >
                          <div className="d-flex align-items-center gap-2">
                            <Avatar name={m.user?.name} src={m.user?.avatar} size="xs" />
                            <span className="small fw-medium">{m.user?.name}</span>
                          </div>
                          <span className="badge bg-white text-secondary border">
                            {m.roleInTeam}
                          </span>
                        </div>
                      ))}
                    </div>

                    <Link
                      to={`/projects/${team.project?._id}`}
                      className="btn btn-sm btn-outline-primary w-100"
                    >
                      Open Workspace & Chat
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="col-lg-7">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h5 className="fw-bold mb-0">My Tasks ({filteredTasks.length})</h5>
              <select
                className="form-select form-select-sm w-auto"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="Todo">Todo</option>
                <option value="In Progress">In Progress</option>
                <option value="Review">Review</option>
                <option value="Done">Done</option>
              </select>
            </div>

            {filteredTasks.length === 0 ? (
              <div className="tu-card p-4 text-center text-muted small">
                No tasks match this filter.
              </div>
            ) : (
              <div className="tu-card overflow-hidden">
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr className="small text-muted">
                        <th>Task</th>
                        <th>Project</th>
                        <th>Priority</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTasks.map((task) => (
                        <tr key={task._id}>
                          <td>
                            <div className="fw-semibold small">{task.title}</div>
                            {task.dueDate && (
                              <div className="text-muted" style={{ fontSize: '0.73rem' }}>
                                Due {new Date(task.dueDate).toLocaleDateString()}
                              </div>
                            )}
                          </td>
                          <td>
                            <Link
                              to={`/projects/${task.project?._id}`}
                              className="small text-decoration-none"
                            >
                              {task.project?.title}
                            </Link>
                          </td>
                          <td>
                            <StatusBadge status={task.priority} />
                          </td>
                          <td style={{ minWidth: '140px' }}>
                            <select
                              className="form-select form-select-sm"
                              value={task.status}
                              onChange={(e) => handleTaskStatusChange(task._id, e.target.value)}
                            >
                              <option value="Todo">Todo</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Review">Review</option>
                              <option value="Done">Done</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </SidebarLayout>
  );
};

export default TeamsTasksPage;
