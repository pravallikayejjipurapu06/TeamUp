import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  projectAPI,
  teamAPI,
  taskAPI,
  invitationAPI,
  joinRequestAPI,
} from '../services/api';
import SidebarLayout from '../components/SidebarLayout';
import ProjectCard from '../components/ProjectCard';
import StatusBadge from '../components/StatusBadge';

const DashboardPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState({
    myProjects: [],
    recommendedProjects: [],
    teams: [],
    tasks: [],
    pendingInvites: 0,
    pendingRequests: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [myProjRes, allProjRes, teamRes, taskRes, invRes, reqRes] = await Promise.all([
          projectAPI.getAll({ mine: 'true' }),
          projectAPI.getAll({}),
          teamAPI.getMyTeams(),
          taskAPI.getMyTasks(),
          invitationAPI.getAll(),
          joinRequestAPI.getAll(),
        ]);

        const myIds = new Set(myProjRes.data.projects.map((p) => p._id));
        const recommended = allProjRes.data.projects
          .filter((p) => !myIds.has(p._id) && p.status !== 'Completed')
          .sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0))
          .slice(0, 3);

        const pendingInvites = (invRes.data.received || []).filter(
          (i) => i.status === 'Pending'
        ).length;
        const pendingRequests =
          user.role === 'leader'
            ? (reqRes.data.incoming || []).filter((r) => r.status === 'Pending').length
            : (reqRes.data.outgoing || []).filter((r) => r.status === 'Pending').length;

        setData({
          myProjects: myProjRes.data.projects,
          recommendedProjects: recommended,
          teams: teamRes.data.teams,
          tasks: taskRes.data.tasks,
          pendingInvites,
          pendingRequests,
        });
      } catch (err) {
        console.error('Dashboard load error:', err);
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [user.role]);

  const activeTasks = data.tasks.filter((t) => t.status !== 'Done');

  return (
    <SidebarLayout
      title={`Welcome back, ${user?.name?.split(' ')[0]}!`}
      subtitle={`${user?.department || 'Student'} • ${user?.academicYear || 'TeamUp Member'}`}
      actions={
        <div className="d-flex gap-2">
          <Link to="/projects" className="btn btn-sm btn-outline-primary fw-medium">
            <i className="bi bi-search me-1" /> Browse Projects
          </Link>
          {(user?.role === 'leader' || user?.role === 'admin') && (
            <Link to="/projects?create=1" className="btn btn-sm btn-primary fw-medium">
              <i className="bi bi-plus-lg me-1" /> New Project
            </Link>
          )}
        </div>
      }
    >
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" />
        </div>
      ) : (
        <>
          <div className="row g-3 mb-4">
            <div className="col-sm-6 col-xl-3">
              <div className="tu-card tu-stat-card p-3">
                <div className="text-muted small fw-medium">My Active Projects</div>
                <div className="fs-3 fw-bold text-primary mt-1">{data.myProjects.length}</div>
                <div className="small text-muted">Projects led or joined</div>
              </div>
            </div>
            <div className="col-sm-6 col-xl-3">
              <div className="tu-card tu-stat-card p-3">
                <div className="text-muted small fw-medium">Collaborating Teams</div>
                <div className="fs-3 fw-bold text-primary mt-1">{data.teams.length}</div>
                <div className="small text-muted">Active project squads</div>
              </div>
            </div>
            <div className="col-sm-6 col-xl-3">
              <div className="tu-card tu-stat-card p-3">
                <div className="text-muted small fw-medium">Open Tasks</div>
                <div className="fs-3 fw-bold text-primary mt-1">{activeTasks.length}</div>
                <div className="small text-muted">{data.tasks.length} total assigned</div>
              </div>
            </div>
            <div className="col-sm-6 col-xl-3">
              <div className="tu-card tu-stat-card p-3">
                <div className="text-muted small fw-medium">Pending Alerts</div>
                <div className="fs-3 fw-bold text-primary mt-1">
                  {data.pendingInvites + data.pendingRequests}
                </div>
                <Link to="/collaborations" className="small text-decoration-none">
                  {data.pendingInvites} invites • {data.pendingRequests} requests
                </Link>
              </div>
            </div>
          </div>

          <div className="row g-4">
            <div className="col-lg-8">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">My Projects</h5>
                <Link to="/projects" className="small fw-semibold text-decoration-none">
                  View all projects <i className="bi bi-arrow-right" />
                </Link>
              </div>
              {data.myProjects.length === 0 ? (
                <div className="tu-card p-4 text-center">
                  <i className="bi bi-folder-plus fs-2 text-primary mb-2 d-block" />
                  <h6 className="fw-semibold">No projects yet</h6>
                  <p className="text-muted small mb-3">
                    {user.role === 'leader'
                      ? 'Create your first student project and start building a team!'
                      : 'Explore open projects that match your skills and request to join.'}
                  </p>
                  <Link to="/projects" className="btn btn-primary btn-sm">
                    Explore Projects
                  </Link>
                </div>
              ) : (
                <div className="row g-3">
                  {data.myProjects.slice(0, 4).map((proj) => (
                    <div key={proj._id} className="col-md-6">
                      <ProjectCard project={proj} />
                    </div>
                  ))}
                </div>
              )}

              {data.recommendedProjects.length > 0 && (
                <div className="mt-4">
                  <h5 className="fw-bold mb-3">
                    <i className="bi bi-stars text-primary me-2" />
                    Recommended For Your Skills
                  </h5>
                  <div className="row g-3">
                    {data.recommendedProjects.map((proj) => (
                      <div key={proj._id} className="col-md-6">
                        <ProjectCard project={proj} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="col-lg-4">
              <div className="tu-card p-3 p-md-4 mb-3">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0">Upcoming Tasks</h6>
                  <Link to="/teams" className="small text-decoration-none">
                    All tasks
                  </Link>
                </div>
                {activeTasks.length === 0 ? (
                  <p className="text-muted small mb-0">No pending tasks right now.</p>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {activeTasks.slice(0, 5).map((task) => (
                      <Link
                        key={task._id}
                        to={`/projects/${task.project?._id}`}
                        className="text-decoration-none border rounded-3 p-2 bg-light-subtle d-block"
                      >
                        <div className="d-flex justify-content-between align-items-start gap-2">
                          <span className="small fw-semibold text-dark">{task.title}</span>
                          <StatusBadge status={task.status} />
                        </div>
                        <div className="text-muted mt-1" style={{ fontSize: '0.75rem' }}>
                          {task.project?.title} • Priority: {task.priority}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="tu-card p-3 p-md-4">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <h6 className="fw-bold mb-0">Your Skills & Interests</h6>
                  <Link to="/profile" className="small text-decoration-none">
                    Edit
                  </Link>
                </div>
                <div className="d-flex flex-wrap gap-1 mb-2">
                  {(user?.skills || []).length > 0 ? (
                    user.skills.map((s) => (
                      <span key={s} className="tu-skill-pill">
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="small text-muted">Add skills in your profile to get matched.</span>
                  )}
                </div>
                <div className="d-flex flex-wrap gap-1">
                  {(user?.interests || []).map((i) => (
                    <span key={i} className="tu-interest-pill">
                      {i}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </SidebarLayout>
  );
};

export default DashboardPage;
