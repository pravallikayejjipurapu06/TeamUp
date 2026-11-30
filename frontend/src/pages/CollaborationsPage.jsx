import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { invitationAPI, joinRequestAPI } from '../services/api';
import SidebarLayout from '../components/SidebarLayout';
import Avatar from '../components/Avatar';
import StatusBadge from '../components/StatusBadge';

const CollaborationsPage = () => {
  const { user } = useAuth();
  const [invites, setInvites] = useState({ received: [], sent: [] });
  const [requests, setRequests] = useState({ incoming: [], outgoing: [] });
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, reqRes] = await Promise.all([
        invitationAPI.getAll(),
        joinRequestAPI.getAll(),
      ]);
      setInvites(invRes.data);
      setRequests(reqRes.data);
    } catch (err) {
      console.error('Error loading collaborations:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRespondInvite = async (id, status) => {
    try {
      await invitationAPI.respond(id, status);
      setFeedback({ type: 'success', text: `Invitation ${status.toLowerCase()}!` });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Action failed' });
    }
  };

  const handleCancelInvite = async (id) => {
    try {
      await invitationAPI.cancel(id);
      setFeedback({ type: 'info', text: 'Invitation cancelled.' });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Action failed' });
    }
  };

  const handleReviewRequest = async (id, status) => {
    try {
      await joinRequestAPI.review(id, { status });
      setFeedback({ type: 'success', text: `Join request ${status.toLowerCase()}!` });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Action failed' });
    }
  };

  const handleWithdrawRequest = async (id) => {
    try {
      await joinRequestAPI.withdraw(id);
      setFeedback({ type: 'info', text: 'Join request withdrawn.' });
      loadAll();
    } catch (err) {
      setFeedback({ type: 'danger', text: err.response?.data?.message || 'Action failed' });
    }
  };

  return (
    <SidebarLayout
      title="Invitations & Join Requests"
      subtitle="Manage team invitations and project membership applications"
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

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" />
        </div>
      ) : (
        <div className="row g-4">
          <div className="col-lg-6">
            <div className="tu-card p-3 p-md-4 mb-4">
              <h5 className="fw-bold mb-3">
                <i className="bi bi-envelope-check text-primary me-2" />
                Invitations Received ({invites.received.length})
              </h5>
              {invites.received.length === 0 ? (
                <p className="text-muted small mb-0">No invitations received yet.</p>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {invites.received.map((inv) => (
                    <div key={inv._id} className="border rounded-3 p-3 bg-light-subtle">
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <div>
                          <Link
                            to={`/projects/${inv.project?._id}`}
                            className="fw-bold text-decoration-none"
                          >
                            {inv.project?.title}
                          </Link>
                          <div className="small text-muted">
                            Invited by <strong>{inv.sender?.name}</strong> • Role:{' '}
                            <span className="text-primary fw-medium">{inv.roleOffered}</span>
                          </div>
                        </div>
                        <StatusBadge status={inv.status} />
                      </div>
                      {inv.message && <p className="small text-muted mb-2">{inv.message}</p>}
                      {inv.status === 'Pending' && (
                        <div className="d-flex gap-2">
                          <button
                            className="btn btn-sm btn-primary"
                            onClick={() => handleRespondInvite(inv._id, 'Accepted')}
                          >
                            Accept & Join Team
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleRespondInvite(inv._id, 'Declined')}
                          >
                            Decline
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="tu-card p-3 p-md-4">
              <h5 className="fw-bold mb-3">
                <i className="bi bi-send-check text-primary me-2" />
                My Outgoing Join Requests ({requests.outgoing.length})
              </h5>
              {requests.outgoing.length === 0 ? (
                <p className="text-muted small mb-0">
                  You haven&apos;t requested to join any projects yet.
                </p>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {requests.outgoing.map((req) => (
                    <div key={req._id} className="border rounded-3 p-3 bg-light-subtle">
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                        <div>
                          <Link
                            to={`/projects/${req.project?._id}`}
                            className="fw-bold text-decoration-none"
                          >
                            {req.project?.title}
                          </Link>
                          <div className="small text-muted">Leader: {req.leader?.name}</div>
                        </div>
                        <StatusBadge status={req.status} />
                      </div>
                      {req.message && <p className="small text-muted mb-2">{req.message}</p>}
                      {req.status === 'Pending' && (
                        <button
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => handleWithdrawRequest(req._id)}
                        >
                          Withdraw Request
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="col-lg-6">
            {(user?.role === 'leader' || user?.role === 'admin') && (
              <>
                <div className="tu-card p-3 p-md-4 mb-4">
                  <h5 className="fw-bold mb-3">
                    <i className="bi bi-inbox-fill text-primary me-2" />
                    Incoming Join Requests ({requests.incoming.length})
                  </h5>
                  {requests.incoming.length === 0 ? (
                    <p className="text-muted small mb-0">No join requests for your projects.</p>
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      {requests.incoming.map((req) => (
                        <div key={req._id} className="border rounded-3 p-3 bg-light-subtle">
                          <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                            <div className="d-flex align-items-center gap-2">
                              <Avatar
                                name={req.applicant?.name}
                                src={req.applicant?.avatar}
                                size="sm"
                              />
                              <div>
                                <div className="fw-bold small">{req.applicant?.name}</div>
                                <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                  For: <strong>{req.project?.title}</strong>
                                </div>
                              </div>
                            </div>
                            <StatusBadge status={req.status} />
                          </div>
                          {req.message && <p className="small text-muted mb-2">{req.message}</p>}
                          <div className="d-flex flex-wrap gap-1 mb-2">
                            {(req.applicant?.skills || []).slice(0, 4).map((s) => (
                              <span key={s} className="tu-skill-pill">
                                {s}
                              </span>
                            ))}
                          </div>
                          {req.status === 'Pending' && (
                            <div className="d-flex gap-2">
                              <button
                                className="btn btn-sm btn-success"
                                onClick={() => handleReviewRequest(req._id, 'Approved')}
                              >
                                Approve Member
                              </button>
                              <button
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => handleReviewRequest(req._id, 'Rejected')}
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

                <div className="tu-card p-3 p-md-4">
                  <h5 className="fw-bold mb-3">
                    <i className="bi bi-paperplane-fill text-primary me-2" />
                    Invitations Sent ({invites.sent.length})
                  </h5>
                  {invites.sent.length === 0 ? (
                    <p className="text-muted small mb-0">No invitations sent yet.</p>
                  ) : (
                    <div className="d-flex flex-column gap-3">
                      {invites.sent.map((inv) => (
                        <div key={inv._id} className="border rounded-3 p-3 bg-light-subtle">
                          <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                            <div className="d-flex align-items-center gap-2">
                              <Avatar
                                name={inv.recipient?.name}
                                src={inv.recipient?.avatar}
                                size="sm"
                              />
                              <div>
                                <div className="fw-bold small">{inv.recipient?.name}</div>
                                <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                  {inv.project?.title} • {inv.roleOffered}
                                </div>
                              </div>
                            </div>
                            <StatusBadge status={inv.status} />
                          </div>
                          {inv.status === 'Pending' && (
                            <button
                              className="btn btn-sm btn-outline-secondary mt-2"
                              onClick={() => handleCancelInvite(inv._id)}
                            >
                              Cancel Invitation
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {user?.role === 'member' && (
              <div className="tu-card p-4 text-center">
                <i className="bi bi-compass fs-1 text-primary mb-2 d-block" />
                <h5 className="fw-bold">Looking for more teams?</h5>
                <p className="text-muted small mb-3">
                  Browse open projects matching your skills and send a join request to team leaders.
                </p>
                <Link to="/projects" className="btn btn-primary btn-sm">
                  Browse Open Projects
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </SidebarLayout>
  );
};

export default CollaborationsPage;
