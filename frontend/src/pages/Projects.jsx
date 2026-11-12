import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";

function Projects({
  projects = [],
  projectName,
  setProjectName,
  projectDescription,
  setProjectDescription,
  projectStatus,
  setProjectStatus,
  handleCreateProject,
  projectsLoading,
  projectMessage,
  handleEditClick,
  handleDeleteProject,
  editingProjectId,
  editForm,
  setEditForm,
  handleUpdatedProject,
  setEditingProjectId,
  onBackToDashboard,
  onOpenNotes,
  onOpenProjectNotes,
  onLogout,
  selectedProject: notesProject,
  notes = [],
  notesLoading,
  noteTitle,
  setNoteTitle,
  noteContent,
  setNoteContent,
  noteSaving,
  noteMessage,
  editingNoteId,
  handleCreateNote,
  handleUpdateNote,
  handleEditNote,
  handleDeleteNote,
  setEditingNoteId,
  setNoteMessage,
}) {
  const [activeSection, setActiveSection] = useState("overview");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState(null);

  const selectedProject =
    projects.find((project) => project._id === selectedProjectId) ||
    projects[0] ||
    null;

  useEffect(() => {
    if (!projects.length) {
      setSelectedProjectId(null);
      return;
    }

    const selectedExists = projects.some(
      (project) => project._id === selectedProjectId
    );

    if (!selectedExists) {
      setSelectedProjectId(projects[0]._id);
    }
  }, [projects, selectedProjectId]);

  const navigation = [
    { id: "overview", label: "Overview & Team", icon: "◫" },
    { id: "notes", label: "Markdown Notes", icon: "▤" },
    { id: "files", label: "File Storage", icon: "▣" },
    { id: "analytics", label: "Contribution Analytics", icon: "▥" },
    { id: "sharing", label: "Public Sharing & AI README", icon: "✧" },
  ];

  const activeNavigation = navigation.find(
    (item) => item.id === activeSection
  );

  const closeCreateForm = () => {
    setShowCreateForm(false);
  };

  const submitCreateProject = (event) => {
    handleCreateProject(event);
  };

  const renderProjectCard = (project) => (
    <article
      className={`workspace-project-card ${
        selectedProject?._id === project._id ? "selected" : ""
      }`}
      key={project._id}
    >
      <button
        type="button"
        className="workspace-project-info"
        onClick={() => {
        setActiveSection(item.id);

        if (item.id === "notes" && selectedProject) {
          onOpenProjectNotes(selectedProject);
        }
      }}
        aria-label={`Select project ${project.name}`}
      >
        <span className="workspace-project-avatar">
          {project.name?.charAt(0)?.toUpperCase() || "P"}
        </span>

        <span className="workspace-project-text">
          <strong>{project.name}</strong>
          <span>
            {project.description || "No description available"}
          </span>
        </span>
      </button>

      <div className="workspace-project-meta">
        <span
          className={`project-status status-${(
            project.status || "Planning"
          )
            .toLowerCase()
            .replace(/\s+/g, "-")}`}
        >
          {project.status || "Planning"}
        </span>

        <div className="project-actions">
          <button
            type="button"
            className="edit-project-btn"
            onClick={() => handleEditClick(project)}
          >
            Edit Details
          </button>

          <button
            type="button"
            className="delete-project-btn"
            onClick={() => handleDeleteProject(project._id)}
          >
            Delete Project
          </button>
        </div>
      </div>

      {editingProjectId === project._id && (
        <form
          onSubmit={handleUpdatedProject}
          className="edit-project-form"
        >
          <h3>Edit Project</h3>

          <label htmlFor={`edit-name-${project._id}`}>
            Project Name
          </label>
          <input
            id={`edit-name-${project._id}`}
            type="text"
            value={editForm.name}
            onChange={(event) =>
              setEditForm({
                ...editForm,
                name: event.target.value,
              })
            }
            placeholder="Project name"
            required
          />

          <label htmlFor={`edit-description-${project._id}`}>
            Description
          </label>
          <textarea
            id={`edit-description-${project._id}`}
            value={editForm.description}
            onChange={(event) =>
              setEditForm({
                ...editForm,
                description: event.target.value,
              })
            }
            placeholder="Project description"
            required
          />

          <label htmlFor={`edit-status-${project._id}`}>
            Status
          </label>
          <select
            id={`edit-status-${project._id}`}
            value={editForm.status}
            onChange={(event) =>
              setEditForm({
                ...editForm,
                status: event.target.value,
              })
            }
          >
            <option value="Planning">Planning</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <div className="edit-form-actions">
            <button type="submit">Save Changes</button>

            <button
              type="button"
              className="cancel-btn"
              onClick={() => setEditingProjectId(null)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </article>
  );

  return (
    <main className="workspace-layout">
      <aside className="workspace-sidebar">
        <div className="workspace-brand">
          <div className="workspace-brand-icon">C</div>
          <div>
            <h2>CollabSphere</h2>
            <p>AI Workspace</p>
          </div>
        </div>

        <div className="sidebar-heading">WORKSPACE</div>

        <button
          type="button"
          className={`sidebar-link ${
            activeSection === "overview" ? "active" : ""
          }`}
          onClick={() => setActiveSection("overview")}
        >
          <span>◫</span>
          Projects
        </button>

        <div className="sidebar-heading project-tools-heading">
          PROJECT TOOLS
        </div>

        {navigation.slice(1).map((item) => (
          <button
            type="button"
            key={item.id}
            className={`sidebar-link ${
              activeSection === item.id ? "active" : ""
            }`}
            onClick={() => setActiveSection(item.id)}
          >
            <span>{item.icon}</span>
            {item.label}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <span>✧</span>
            <div>
              <strong>Build together</strong>
              <p>Your team's workspace</p>
            </div>
          </div>
        </div>
      </aside>

      <section className="workspace-main">
        
<header className="workspace-topbar">
  <div>
    <p className="workspace-breadcrumb">
      Workspace / Projects
    </p>
    <h1>{activeNavigation?.label || "Projects"}</h1>
  </div>

  <div className="workspace-topbar-actions">
    <button
      type="button"
      className="new-project-btn"
      onClick={() => setShowCreateForm(true)}
    >
      + New Project
    </button>

    <button
      type="button"
      className="secondary-btn"
      onClick={onBackToDashboard}
    >
      ← Back to Dashboard
    </button>

    <button
      type="button"
      className="edit-button"
      onClick={onOpenNotes}
    >
      Notes
    </button>

    <button
      type="button"
      className="login-btn"
      onClick={onLogout}
    >
      Log out
    </button>
  </div>
</header>


        {showCreateForm && (
          <div
            className="create-project-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeCreateForm();
              }
            }}
          >
            <section
              className="create-project-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="create-project-title"
            >
              <div className="modal-heading">
                <div>
                  <h2 id="create-project-title">
                    Create New Project
                  </h2>
                  <p>Add a new project to your workspace.</p>
                </div>

                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={closeCreateForm}
                  aria-label="Close create project form"
                >
                  ×
                </button>
              </div>

              <form onSubmit={submitCreateProject}>
                <label htmlFor="new-project-name">
                  Project Name
                </label>
                <input
                  id="new-project-name"
                  type="text"
                  value={projectName}
                  onChange={(event) =>
                    setProjectName(event.target.value)
                  }
                  placeholder="Enter project name"
                  required
                />

                <label htmlFor="new-project-description">
                  Description
                </label>
                <textarea
                  id="new-project-description"
                  value={projectDescription}
                  onChange={(event) =>
                    setProjectDescription(event.target.value)
                  }
                  placeholder="Describe your project"
                  required
                />

                <label htmlFor="new-project-status">
                  Status
                </label>
                <select
                  id="new-project-status"
                  value={projectStatus}
                  onChange={(event) =>
                    setProjectStatus(event.target.value)
                  }
                >
                  <option value="Planning">Planning</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>

                {projectMessage && (
                  <p className="project-form-message">
                    {projectMessage}
                  </p>
                )}

                <div className="create-form-actions">
                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={closeCreateForm}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={projectsLoading}
                  >
                    {projectsLoading
                      ? "Creating..."
                      : "Create Project"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {activeSection === "overview" && (
          <div className="workspace-content">
            {projectsLoading ? (
              <p className="workspace-empty">
                Loading projects...
              </p>
            ) : projects.length === 0 ? (
              <div className="workspace-empty-state">
                <div className="empty-state-icon">◫</div>
                <h2>No projects yet</h2>
                <p>Create your first project to get started.</p>

                <button
                  type="button"
                  className="new-project-btn"
                  onClick={() => setShowCreateForm(true)}
                >
                  + Create Your First Project
                </button>
              </div>
            ) : (
              <>
                <section className="selected-project-section">
                  <div className="section-title-row">
                    <div>
                      <p className="section-eyebrow">
                        SELECTED PROJECT
                      </p>
                      <h2>{selectedProject?.name}</h2>
                    </div>

                    <span
                      className={`project-status status-${(
                        selectedProject?.status || "Planning"
                      )
                        .toLowerCase()
                        .replace(/\s+/g, "-")}`}
                    >
                      {selectedProject?.status || "Planning"}
                    </span>
                  </div>

                  <p className="selected-project-description">
                    {selectedProject?.description ||
                      "No project description available."}
                  </p>

                  <h3 className="overview-heading">
                    Overview & Team
                  </h3>

                  <div className="overview-feature-grid">
                    <button
                      type="button"
                      className="overview-feature"
                      onClick={() => setActiveSection("notes")}
                    >
                      <span>▤</span>
                      <div>
                        <h4>Markdown Notes</h4>
                        <p>Project documentation</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      className="overview-feature"
                      onClick={() => setActiveSection("files")}
                    >
                      <span>▣</span>
                      <div>
                        <h4>File Storage</h4>
                        <p>Project files and resources</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      className="overview-feature"
                      onClick={() => setActiveSection("analytics")}
                    >
                      <span>▥</span>
                      <div>
                        <h4>Contribution Analytics</h4>
                        <p>Team activity overview</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      className="overview-feature"
                      onClick={() => setActiveSection("sharing")}
                    >
                      <span>✧</span>
                      <div>
                        <h4>Public Sharing & AI README</h4>
                        <p>Share and document your project</p>
                      </div>
                    </button>
                  </div>
                </section>

                <section className="all-projects-section">
                  <div className="section-title-row">
                    <div>
                      <p className="section-eyebrow">
                        YOUR WORKSPACE
                      </p>
                      <h2>All Projects</h2>
                    </div>

                    <span className="project-count">
                      {projects.length}{" "}
                      {projects.length === 1 ? "Project" : "Projects"}
                    </span>
                  </div>

                  <div className="workspace-project-list">
                    {projects.map(renderProjectCard)}
                  </div>
                </section>

                <section className="members-section">
                  <div className="section-title-row">
                    <div>
                      <p className="section-eyebrow">
                        COLLABORATION
                      </p>
                      <h2>Project Members</h2>
                      <p>
                        Collaborators who have access to this
                        workspace.
                      </p>
                    </div>

                    <button
                      type="button"
                      className="invite-member-btn"
                      disabled
                      title="Member invitation integration is not connected yet"
                    >
                      + Invite Teammate
                    </button>
                  </div>

                  <div className="members-placeholder">
                    Member information is not currently available
                    through the Projects component.
                  </div>
                </section>
              </>
            )}
          </div>
        )}

        
{activeSection === "notes" && (
  <div className="workspace-content">
    <section className="notes-workspace">
      <div className="section-title-row">
        <div>
          <p className="section-eyebrow">PROJECT DOCUMENTATION</p>
          <h2>{notesProject?.name} — Markdown Notes</h2>
          <p>Create and manage your project notes.</p>
        </div>
      </div>

      <form
        onSubmit={editingNoteId ? handleUpdateNote : handleCreateNote}
        className="note-form"
      >
        <label htmlFor="note-title">Note Title</label>
        <input
          id="note-title"
          type="text"
          value={noteTitle}
          onChange={(event) => setNoteTitle(event.target.value)}
          placeholder="Enter note title"
          required
        />

        <label htmlFor="note-content">Note Content</label>
        <div className="markdown-editor-layout">
  <div className="markdown-editor">
    <h3>Write Markdown</h3>

    <textarea
      id="note-content"
      value={noteContent}
      onChange={(event) => setNoteContent(event.target.value)}
      placeholder={"# Project Overview\n\nWrite your notes here..."}
      rows={12}
      required
    />
  </div>

  <div className="markdown-preview">
    <h3>Live Preview</h3>

    <ReactMarkdown>
      {noteContent || "Your Markdown preview will appear here..."}
    </ReactMarkdown>
  </div>
</div>

        {noteMessage && <p>{noteMessage}</p>}

        <button type="submit" disabled={noteSaving}>
          {noteSaving
            ? "Saving..."
            : editingNoteId
              ? "Update Note"
              : "Create Note"}
        </button>

        {editingNoteId && (
          <button
            type="button"
            onClick={() => {
              setEditingNoteId(null);
              setNoteTitle("");
              setNoteContent("");
              setNoteMessage("");
            }}
          >
            Cancel Edit
          </button>
        )}
      </form>

      <div className="notes-list">
        <h3>Saved Notes</h3>

        {notesLoading ? (
          <p>Loading notes...</p>
        ) : notes.length === 0 ? (
          <p>No notes found. Create your first note.</p>
        ) : (
          notes.map((note) => (
            <article key={note._id} className="note-card">
              <h4>{note.title}</h4>
              <p>{note.content}</p>

              <button
                type="button"
                onClick={() => handleEditNote(note)}
              >
                Edit
              </button>

              <button
                type="button"
                onClick={() => handleDeleteNote(note._id)}
              >
                Delete
              </button>
            </article>
          ))
        )}
      </div>

      <button
        type="button"
        className="back-to-overview-btn"
        onClick={() => setActiveSection("overview")}
      >
        Back to Overview
      </button>
    </section>
  </div>
)}

{activeSection !== "overview" && activeSection !== "notes" && (
  <div className="workspace-content">
    <div className="tool-placeholder">
      <div className="empty-state-icon">
        {activeNavigation?.icon}
      </div>

      <h2>{activeNavigation?.label}</h2>

      <p>
        This section is available in the workspace navigation,
        but its data and backend integration have not been implemented yet.
      </p>

      <button
        type="button"
        className="back-to-overview-btn"
        onClick={() => setActiveSection("overview")}
      >
        Back to Overview
      </button>
    </div>
  </div>
)}

      </section>
    </main>
  );
}

export default Projects;