function formatSize(bytes) {
  if (!bytes || bytes <= 0) return "0 MB";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function Analytics({ project, analytics, analyticsLoading, analyticsMessage }) {
  const hasActivity =
    analytics &&
    (analytics.totalNotes > 0 ||
      analytics.totalFiles > 0 ||
      analytics.totalTasks > 0);

  const maxContributions = analytics?.memberContributions?.length
    ? Math.max(
        1,
        ...analytics.memberContributions.map((m) => m.totalContributions || 0)
      )
    : 1;

  return (
    <div className="workspace-page">
      <div className="workspace-header">
        <div>
          <p className="section-eyebrow">COLLABSPHERE</p>
          <h1>Contribution Analytics</h1>
          {project ? (
            <p>
              Team activity overview for <strong>{project.name}</strong>.
            </p>
          ) : (
            <p>Team activity overview for the selected project.</p>
          )}
        </div>
      </div>

      {!project?._id && (
        <div className="workspace-empty-state">
          <div className="empty-state-icon">▥</div>
          <h2>No project selected</h2>
          <p>Select a project from your workspace to view its analytics.</p>
        </div>
      )}

      {analyticsMessage && (
        <div className="error-state" role="alert">
          {analyticsMessage}
        </div>
      )}

      {project?._id && analyticsLoading && (
        <div className="loading-state">Loading analytics...</div>
      )}

      {project?._id && !analyticsLoading && analytics && (
        <>
          <div className="analytics-grid">
            <div className="analytics-card">
              <h3>Members</h3>
              <span className="analytics-value">
                {analytics.totalMembers ?? 0}
              </span>
            </div>

            <div className="analytics-card">
              <h3>Notes</h3>
              <span className="analytics-value">
                {analytics.totalNotes ?? 0}
              </span>
            </div>

            <div className="analytics-card">
              <h3>Files</h3>
              <span className="analytics-value">
                {analytics.totalFiles ?? 0}
              </span>
            </div>

            <div className="analytics-card">
              <h3>Storage Used</h3>
              <span className="analytics-value">
                {formatSize(analytics.totalSize)}
              </span>
            </div>

            {analytics.totalTasks > 0 && (
              <div className="analytics-card">
                <h3>Tasks</h3>
                <span className="analytics-value">{analytics.totalTasks}</span>
              </div>
            )}
          </div>

          {!hasActivity ? (
            <div className="workspace-empty-state">
              <div className="empty-state-icon">▥</div>
              <h2>Not enough activity yet</h2>
              <p>
                No notes, files, or tasks have been recorded for this project
                yet. Start collaborating to see contribution distribution and
                activity metrics here.
              </p>
            </div>
          ) : (
            <>
              {analytics.memberContributions?.length > 0 && (
                <section className="members-section">
                  <div className="section-title-row">
                    <div>
                      <p className="section-eyebrow">CONTRIBUTION DISTRIBUTION</p>
                      <h2>Team Contributions</h2>
                      <p>
                        Real contributions across notes, files, and tasks per
                        member.
                      </p>
                    </div>
                  </div>

                  <div className="contribution-list">
                    {analytics.memberContributions.map((member) => {
                      const pct = Math.round(
                        ((member.totalContributions || 0) / maxContributions) *
                          100
                      );
                      return (
                        <div className="contribution-row" key={member.userId}>
                          <div className="contribution-header">
                            <div>
                              <strong>{member.name}</strong>
                              <span className="contribution-role">
                                {member.role}
                              </span>
                            </div>
                            <span className="contribution-total">
                              {member.totalContributions} contribution
                              {member.totalContributions === 1 ? "" : "s"}
                            </span>
                          </div>
                          <div className="contribution-bar-track">
                            <div
                              className="contribution-bar-fill"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="contribution-breakdown">
                            <span>Notes: {member.notesCount}</span>
                            <span>Files: {member.filesCount}</span>
                            {analytics.totalTasks > 0 && (
                              <span>Tasks: {member.tasksCount}</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {analytics.totalTasks > 0 && (
                <section className="members-section">
                  <div className="section-title-row">
                    <div>
                      <p className="section-eyebrow">TASK PROGRESS</p>
                      <h2>Tasks by Status</h2>
                      <p>Real task data from your project.</p>
                    </div>
                  </div>

                  <div className="workspace-project-list">
                    <div className="workspace-project-card">
                      <div className="workspace-project-text">
                        <strong>Todo</strong>
                        <span>{analytics.tasksByStatus.Todo} task(s)</span>
                      </div>
                    </div>
                    <div className="workspace-project-card">
                      <div className="workspace-project-text">
                        <strong>In Progress</strong>
                        <span>
                          {analytics.tasksByStatus["In Progress"]} task(s)
                        </span>
                      </div>
                    </div>
                    <div className="workspace-project-card">
                      <div className="workspace-project-text">
                        <strong>Completed</strong>
                        <span>{analytics.tasksByStatus.Completed} task(s)</span>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {analytics.recentNotes?.length > 0 && (
                <section className="members-section">
                  <div className="section-title-row">
                    <div>
                      <p className="section-eyebrow">RECENT NOTES</p>
                      <h2>Latest Documentation</h2>
                      <p>Most recently created notes in this project.</p>
                    </div>
                  </div>
                  <div className="workspace-project-list">
                    {analytics.recentNotes.map((note) => (
                      <article
                        className="workspace-project-card"
                        key={note._id}
                      >
                        <div className="workspace-project-text">
                          <strong>{note.title}</strong>
                          <span>
                            By {note.createdBy?.name || "Team member"}
                          </span>
                          <span>
                            Created:{" "}
                            {note.createdAt
                              ? new Date(note.createdAt).toLocaleDateString()
                              : "Unknown"}
                          </span>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {analytics.recentFiles?.length > 0 && (
                <section className="members-section">
                  <div className="section-title-row">
                    <div>
                      <p className="section-eyebrow">LATEST UPLOADS</p>
                      <h2>Recent Files</h2>
                      <p>Files recently uploaded to the project.</p>
                    </div>
                  </div>
                  <div className="workspace-project-list">
                    {analytics.recentFiles.map((file) => (
                      <article
                        className="workspace-project-card"
                        key={file._id}
                      >
                        <div className="workspace-project-text">
                          <strong>{file.originalName}</strong>
                          <span>
                            Type: {file.type} • Uploaded by{" "}
                            {file.uploadedBy?.name || "Team member"}
                          </span>
                          <span>
                            Uploaded:{" "}
                            {file.createdAt
                              ? new Date(file.createdAt).toLocaleDateString()
                              : "Not specified"}
                          </span>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

export default Analytics;
