import { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { projectAPI } from '../services/api';
import SidebarLayout from '../components/SidebarLayout';
import ProjectCard from '../components/ProjectCard';

const CATEGORIES = [
  'All',
  'Web Development',
  'AI / ML',
  'Mobile App',
  'Developer Tools',
  'Healthcare Tech',
  'IoT & Hardware',
  'Cybersecurity',
  'Data Analytics',
];

const ProjectsPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    category: 'All',
    status: 'All',
    skill: '',
    mine: false,
  });

  const [showCreate, setShowCreate] = useState(searchParams.get('create') === '1');
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    category: 'Web Development',
    teamName: '',
    maxTeamSize: 4,
    deadline: '',
    requiredSkillsText: '',
    interestsText: '',
  });
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.category !== 'All') params.category = filters.category;
      if (filters.status !== 'All') params.status = filters.status;
      if (filters.skill.trim()) params.skill = filters.skill.trim();
      if (filters.mine) params.mine = 'true';
      const { data } = await projectAPI.getAll(params);
      setProjects(data.projects);
    } catch (err) {
      console.error('Fetch projects error:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    if (searchParams.get('create') === '1' && (user?.role === 'leader' || user?.role === 'admin')) {
      setShowCreate(true);
    }
  }, [searchParams, user?.role]);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreateError('');
    if (!createForm.title.trim() || !createForm.description.trim()) {
      setCreateError('Project title and description are required.');
      return;
    }

    setCreating(true);
    try {
      const payload = {
        title: createForm.title.trim(),
        description: createForm.description.trim(),
        category: createForm.category,
        teamName: createForm.teamName.trim() || `${createForm.title.trim()} Team`,
        maxTeamSize: Number(createForm.maxTeamSize),
        deadline: createForm.deadline || undefined,
        requiredSkills: createForm.requiredSkillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        interests: createForm.interestsText
          .split(',')
          .map((i) => i.trim())
          .filter(Boolean),
      };

      const { data } = await projectAPI.create(payload);
      setShowCreate(false);
      setSearchParams({});
      navigate(`/projects/${data.project._id}`);
    } catch (err) {
      setCreateError(err.response?.data?.message || 'Failed to create project.');
    } finally {
      setCreating(false);
    }
  };

  const canCreate = user?.role === 'leader' || user?.role === 'admin';

  return (
    <SidebarLayout
      title="Explore Student Projects"
      subtitle="Search by skills, category, or status to join a team or manage your own"
      actions={
        canCreate && (
          <button
            className="btn btn-primary btn-sm fw-semibold"
            onClick={() => setShowCreate(true)}
          >
            <i className="bi bi-plus-circle me-1" /> Create Project
          </button>
        )
      }
    >
      <div className="tu-card p-3 mb-4">
        <div className="row g-2 align-items-end">
          <div className="col-md-4">
            <label className="form-label small fw-semibold mb-1">Search Projects</label>
            <div className="input-group input-group-sm">
              <span className="input-group-text bg-white">
                <i className="bi bi-search text-primary" />
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Title, description, skill..."
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              />
            </div>
          </div>

          <div className="col-sm-6 col-md-2">
            <label className="form-label small fw-semibold mb-1">Category</label>
            <select
              className="form-select form-select-sm"
              value={filters.category}
              onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="col-sm-6 col-md-2">
            <label className="form-label small fw-semibold mb-1">Status</label>
            <select
              className="form-select form-select-sm"
              value={filters.status}
              onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            >
              <option value="All">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div className="col-sm-6 col-md-2">
            <label className="form-label small fw-semibold mb-1">Skill Filter</label>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="e.g. React"
              value={filters.skill}
              onChange={(e) => setFilters((f) => ({ ...f, skill: e.target.value }))}
            />
          </div>

          <div className="col-sm-6 col-md-2 d-flex align-items-center gap-2">
            <div className="form-check form-switch mb-0">
              <input
                className="form-check-input"
                type="checkbox"
                id="mineSwitch"
                checked={filters.mine}
                onChange={(e) => setFilters((f) => ({ ...f, mine: e.target.checked }))}
              />
              <label className="form-check-label small fw-medium" htmlFor="mineSwitch">
                My Projects
              </label>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" />
        </div>
      ) : projects.length === 0 ? (
        <div className="tu-card p-5 text-center">
          <i className="bi bi-kanban fs-1 text-muted mb-2 d-block" />
          <h5 className="fw-semibold">No matching projects found</h5>
          <p className="text-muted small mb-3">
            Try clearing some filters or search keywords.
          </p>
          <button
            className="btn btn-outline-primary btn-sm"
            onClick={() =>
              setFilters({ search: '', category: 'All', status: 'All', skill: '', mine: false })
            }
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="row g-3">
          {projects.map((proj) => (
            <div key={proj._id} className="col-md-6 col-xl-4">
              <ProjectCard project={proj} />
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <div
          className="modal d-block"
          tabIndex="-1"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)', zIndex: 1055 }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header border-bottom">
                <h5 className="modal-title fw-bold text-primary">
                  <i className="bi bi-rocket-takeoff-fill me-2" />
                  Launch New Student Project
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => {
                    setShowCreate(false);
                    setSearchParams({});
                  }}
                />
              </div>
              <form onSubmit={handleCreateSubmit}>
                <div className="modal-body">
                  {createError && <div className="alert alert-danger py-2 small">{createError}</div>}
                  <div className="row g-3">
                    <div className="col-md-8">
                      <label className="form-label small fw-semibold">Project Title *</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Smart Campus Shuttle Tracker"
                        value={createForm.title}
                        onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">Category *</label>
                      <select
                        className="form-select"
                        value={createForm.category}
                        onChange={(e) =>
                          setCreateForm({ ...createForm, category: e.target.value })
                        }
                      >
                        {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Description *</label>
                      <textarea
                        className="form-control"
                        rows="3"
                        placeholder="Outline project goals, deliverables, and ideal collaborators..."
                        value={createForm.description}
                        onChange={(e) =>
                          setCreateForm({ ...createForm, description: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="col-md-5">
                      <label className="form-label small fw-semibold">Team Name</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Optional custom team name"
                        value={createForm.teamName}
                        onChange={(e) =>
                          setCreateForm({ ...createForm, teamName: e.target.value })
                        }
                      />
                    </div>
                    <div className="col-md-3">
                      <label className="form-label small fw-semibold">Max Team Size *</label>
                      <input
                        type="number"
                        min="2"
                        max="20"
                        className="form-control"
                        value={createForm.maxTeamSize}
                        onChange={(e) =>
                          setCreateForm({ ...createForm, maxTeamSize: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-semibold">Target Deadline</label>
                      <input
                        type="date"
                        className="form-control"
                        value={createForm.deadline}
                        onChange={(e) =>
                          setCreateForm({ ...createForm, deadline: e.target.value })
                        }
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">
                        Required Skills (comma separated)
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="React, Node.js, MongoDB, Bootstrap"
                        value={createForm.requiredSkillsText}
                        onChange={(e) =>
                          setCreateForm({ ...createForm, requiredSkillsText: e.target.value })
                        }
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">
                        Topic Interests (comma separated)
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="EdTech, Sustainability, AI"
                        value={createForm.interestsText}
                        onChange={(e) =>
                          setCreateForm({ ...createForm, interestsText: e.target.value })
                        }
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-top">
                  <button
                    type="button"
                    className="btn btn-light"
                    onClick={() => {
                      setShowCreate(false);
                      setSearchParams({});
                    }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary fw-semibold" disabled={creating}>
                    {creating ? 'Creating...' : 'Create Project & Team'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </SidebarLayout>
  );
};

export default ProjectsPage;
