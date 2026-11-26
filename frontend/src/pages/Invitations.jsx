import { useMemo, useState } from "react";

function Invitations({
  invitations = [],
  invitationsLoading,
  sentInvitations = [],
  sentInvitationsLoading,
  invitationActionLoading,
  invitationMessage,
  handleRespondToInvitation,
  handleRevokeInvitation,
}) {
  const [sentSearch, setSentSearch] = useState("");
  const [sentStatusFilter, setSentStatusFilter] = useState("all");

  const statusCounts = useMemo(() => {
    const counts = { all: sentInvitations.length, pending: 0, accepted: 0, rejected: 0 };
    sentInvitations.forEach((inv) => {
      const s = (inv.status || "").toLowerCase();
      if (s === "pending") counts.pending += 1;
      else if (s === "accepted") counts.accepted += 1;
      else if (s === "rejected") counts.rejected += 1;
    });
    return counts;
  }, [sentInvitations]);

  const filteredSentInvitations = useMemo(() => {
    const query = sentSearch.trim().toLowerCase();
    return sentInvitations.filter((inv) => {
      const status = (inv.status || "").toLowerCase();
      const matchesStatus =
        sentStatusFilter === "all" || status === sentStatusFilter;
      if (!matchesStatus) return false;
      if (!query) return true;
      const recipientName = (inv.invitedUser?.name || "").toLowerCase();
      const recipientEmail = (inv.invitedUser?.email || "").toLowerCase();
      const projectName = (inv.project?.name || "").toLowerCase();
      return (
        recipientName.includes(query) ||
        recipientEmail.includes(query) ||
        projectName.includes(query)
      );
    });
  }, [sentInvitations, sentStatusFilter, sentSearch]);

  return (
    <div className="workspace-page">
      <div className="workspace-header">
        <div>
          <p className="section-eyebrow">COLLABSPHERE</p>
          <h1>Invitations</h1>
          <p>Manage project invitations you receive and send.</p>
        </div>
      </div>

      {invitationMessage && (
        <p className="invite-message" role="status">
          {invitationMessage}
        </p>
      )}



      <section className="members-section">
        <div className="section-title-row">
          <div>
            <p className="section-eyebrow">SENT</p>
            <h2>Sent Invitations</h2>
            <p>Track, filter, and manage all invitations you have sent.</p>
          </div>
          <span className="project-count">
            {sentInvitations.length}{" "}
            {sentInvitations.length === 1 ? "Invitation" : "Invitations"}
          </span>
        </div>

        <div className="invitation-toolbar">
          <div className="filter-tabs">
            {[
              { id: "all", label: "All", count: statusCounts.all },
              { id: "pending", label: "Pending", count: statusCounts.pending },
              { id: "accepted", label: "Accepted", count: statusCounts.accepted },
              { id: "rejected", label: "Rejected", count: statusCounts.rejected },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`filter-tab ${
                  sentStatusFilter === tab.id ? "active" : ""
                }`}
                aria-pressed={sentStatusFilter === tab.id}
                onClick={() => setSentStatusFilter(tab.id)}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          <div className="search-box">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              aria-label="Search sent invitations by recipient name, email, or project"
              placeholder="Search recipient name, email, or project..."
              value={sentSearch}
              onChange={(e) => setSentSearch(e.target.value)}
            />
          </div>
        </div>

        {sentInvitationsLoading ? (
          <div className="loading-state">Loading sent invitations...</div>
        ) : sentInvitations.length === 0 ? (
          <div className="workspace-empty-state">
            <div className="empty-state-icon">📨</div>
            <h3>No sent invitations yet</h3>
            <p>
              Invite teammates from the Project Members section to track their
              invitation status here.
            </p>
          </div>
        ) : filteredSentInvitations.length === 0 ? (
          <div className="workspace-empty-state">
            <div className="empty-state-icon">🔍</div>
            <h3>No matching invitations</h3>
            <p>Try adjusting your search or status filter.</p>
          </div>
        ) : (
          <div className="workspace-project-list">
            {filteredSentInvitations.map((invitation) => {
              const statusLower = (invitation.status || "Pending").toLowerCase();
              const isPending = statusLower === "pending";
              return (
                <article
                  className="workspace-project-card invitation-card"
                  key={invitation._id}
                >
                  <div className="workspace-project-text">
                    <div className="invitation-card-header">
                      <strong>
                        {invitation.invitedUser?.name || "Registered User"}
                      </strong>
                      <span
                        className={`invitation-status-badge status-${statusLower}`}
                      >
                        {invitation.status || "Pending"}
                      </span>
                    </div>

                    <span className="invitation-recipient">
                      {invitation.invitedUser?.email || "Email unavailable"}
                    </span>

                    <div className="invitation-meta-row">
                      <span>
                        Project:{" "}
                        <strong>
                          {invitation.project?.name || "Project"}
                        </strong>
                      </span>
                      <span>
                        Role: <strong>{invitation.role || "Member"}</strong>
                      </span>
                      <span>
                        Sent:{" "}
                        {invitation.createdAt
                          ? new Date(invitation.createdAt).toLocaleDateString()
                          : "Unknown"}
                      </span>
                    </div>
                  </div>

                  {isPending && handleRevokeInvitation && (
                    <div className="project-actions">
                      <button
                        type="button"
                        className="delete-project-btn"
                        disabled={invitationActionLoading === invitation._id}
                        onClick={() => handleRevokeInvitation(invitation._id)}
                      >
                        {invitationActionLoading === invitation._id
                          ? "Revoking..."
                          : "Revoke"}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default Invitations;
