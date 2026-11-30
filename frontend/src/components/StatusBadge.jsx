const BADGE_MAP = {
  // Project statuses
  Open: 'bg-primary-subtle text-primary border border-primary-subtle',
  'In Progress': 'bg-info-subtle text-info-emphasis border border-info-subtle',
  Completed: 'bg-success-subtle text-success border border-success-subtle',
  Archived: 'bg-secondary-subtle text-secondary border border-secondary-subtle',

  // Task statuses
  Todo: 'bg-light text-secondary border',
  Review: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
  Done: 'bg-success-subtle text-success border border-success-subtle',

  // Priorities
  Low: 'bg-light text-secondary border',
  Medium: 'bg-primary-subtle text-primary border border-primary-subtle',
  High: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
  Urgent: 'bg-danger-subtle text-danger border border-danger-subtle',

  // Requests / Invites / Reports
  Pending: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
  Accepted: 'bg-success-subtle text-success border border-success-subtle',
  Approved: 'bg-success-subtle text-success border border-success-subtle',
  Declined: 'bg-danger-subtle text-danger border border-danger-subtle',
  Rejected: 'bg-danger-subtle text-danger border border-danger-subtle',
  Cancelled: 'bg-secondary-subtle text-secondary border',
  Withdrawn: 'bg-secondary-subtle text-secondary border',
  'Under Review': 'bg-info-subtle text-info-emphasis border border-info-subtle',
  Resolved: 'bg-success-subtle text-success border border-success-subtle',
  Dismissed: 'bg-secondary-subtle text-secondary border',

  // Roles & Account statuses
  leader: 'bg-primary text-white',
  member: 'bg-info-subtle text-primary-emphasis border border-info-subtle',
  admin: 'bg-dark text-white',
  active: 'bg-success-subtle text-success border border-success-subtle',
  suspended: 'bg-danger-subtle text-danger border border-danger-subtle',
};

const LABEL_MAP = {
  leader: 'Team Leader',
  member: 'Team Member',
  admin: 'Admin',
  active: 'Active',
  suspended: 'Suspended',
};

const StatusBadge = ({ status, className = '' }) => {
  const style = BADGE_MAP[status] || 'bg-secondary-subtle text-secondary border';
  const label = LABEL_MAP[status] || status;
  return (
    <span className={`badge rounded-pill fw-medium px-2 py-1 ${style} ${className}`}>
      {label}
    </span>
  );
};

export default StatusBadge;
