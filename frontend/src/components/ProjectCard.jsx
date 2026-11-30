import { Link } from 'react-router-dom';
import Avatar from './Avatar';
import StatusBadge from './StatusBadge';

const ProjectCard = ({ project }) => {
  const memberCount = project.team?.members?.length || 1;
  const maxSize = project.maxTeamSize || 4;
  const matchedSet = new Set((project.matchedSkills || []).map((s) => s.toLowerCase()));

  return (
    <div className="tu-card tu-card-hover p-3 p-md-4 h-100 d-flex flex-column">
      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
        <div className="d-flex flex-wrap gap-1 align-items-center">
          <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
            {project.category}
          </span>
          {project.isFeatured && (
            <span className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle">
              <i className="bi bi-star-fill me-1" />
              Featured
            </span>
          )}
        </div>
        <StatusBadge status={project.status} />
      </div>

      <h5 className="fw-bold mb-2 text-dark">
        <Link to={`/projects/${project._id}`} className="text-decoration-none text-dark stretched-link-title">
          {project.title}
        </Link>
      </h5>

      <p className="text-muted small mb-3 flex-grow-1" style={{ lineHeight: 1.55 }}>
        {project.description?.length > 130
          ? `${project.description.slice(0, 130)}...`
          : project.description}
      </p>

      <div className="mb-3">
        <div className="d-flex flex-wrap gap-1">
          {(project.requiredSkills || []).slice(0, 4).map((skill) => {
            const isMatch = matchedSet.has(skill.toLowerCase());
            return (
              <span
                key={skill}
                className={`tu-skill-pill ${isMatch ? 'border-primary fw-semibold' : ''}`}
                title={isMatch ? 'Matches your profile skill' : undefined}
              >
                {isMatch && <i className="bi bi-check-circle-fill text-primary" />}
                {skill}
              </span>
            );
          })}
          {(project.requiredSkills || []).length > 4 && (
            <span className="tu-interest-pill">+{project.requiredSkills.length - 4}</span>
          )}
        </div>
      </div>

      <div className="mb-3">
        <div className="d-flex justify-content-between small mb-1">
          <span className="text-muted">Project Progress</span>
          <span className="fw-semibold text-primary">{project.progress || 0}%</span>
        </div>
        <div className="progress tu-progress">
          <div
            className="progress-bar"
            role="progressbar"
            style={{ width: `${project.progress || 0}%` }}
          />
        </div>
      </div>

      <div className="d-flex justify-content-between align-items-center pt-2 border-top mt-auto">
        <div className="d-flex align-items-center gap-2">
          <Avatar name={project.leader?.name} src={project.leader?.avatar} size="sm" />
          <div className="lh-sm">
            <div className="small fw-semibold text-dark">{project.leader?.name || 'Leader'}</div>
            <div className="text-muted" style={{ fontSize: '0.73rem' }}>
              <i className="bi bi-people me-1" />
              {memberCount}/{maxSize} members
            </div>
          </div>
        </div>

        <div className="d-flex align-items-center gap-2">
          {project.matchScore > 0 && (
            <span className="badge bg-success-subtle text-success border border-success-subtle">
              {project.matchScore}% match
            </span>
          )}
          <Link to={`/projects/${project._id}`} className="btn btn-sm btn-outline-primary fw-medium">
            Open <i className="bi bi-arrow-right ms-1" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ProjectCard;
