function Dashboard({ user, projects, projectsLoading, onExploreProjects }) {
  const statusColors = {
    Planning: "bg-gradient-primary",
    "In Progress": "bg-gradient-success",
    Completed: "bg-gradient-info",
  };

  return (
    <main className="dashboard-page">
      {/* Welcome Header */}
      <div className="dashboard-header">
        <div className="dashboard-heading">
          <h1>
            Welcome back, {user?.name || "User"}!
          </h1>
          <p>
            Manage your projects and collaborate with your team.
          </p>
        </div>

        <button
          className="dashboard-project-btn"
          onClick={onExploreProjects}
        >
          + Create Project
        </button>
      </div>

      <div className="dashboard-divider"></div>

      {/* Recent Projects */}
      <section className="recent-projects">
        <div className="recent-projects-heading">
          <div>
            <h2>Recent Projects</h2>
            <p>Your latest projects at a glance.</p>
          </div>

          <button
            className="view-all-btn"
            onClick={onExploreProjects}
          >
            View All →
          </button>
        </div>

        {projectsLoading ? (
          <p>Loading projects...</p>
        ) : projects?.length > 0 ? (
          <div className="dashboard-projects-grid">
            {projects.slice(0, 3).map((project) => (
              <div
                className="dashboard-project-card"
                key={project._id}
                onClick={() => onExploreProjects()}
              >
                <h3>{project.name}</h3>
                <p>
                  {project.description || "No description available."}
                </p>
                <span
                  className={`project-status status-${project.status?.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  {project.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-projects">
            <div className="empty-projects-icon">📁</div>
            <h3>No projects yet</h3>
            <p>
              Create your first project to start managing your work.
            </p>

            <button
              className="dashboard-project-btn"
              onClick={onExploreProjects}
            >
              + Create Your First Project
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

export default Dashboard;
