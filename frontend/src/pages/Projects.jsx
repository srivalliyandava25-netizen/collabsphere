import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import MDEditor from "@uiw/react-md-editor";
import "@uiw/react-md-editor/markdown-editor.css";
import "@uiw/react-markdown-preview/markdown.css";
import FileStorage from "./FileStorage";
import Invitations from "./Invitations";
import Analytics from "./Analytics";
import PublicSharing from "./PublicSharing";
import { API_URL, parseJsonResponse } from "../utils/api";

function Projects({
  user,
  projects = [],
  projectName,
  setProjectName,
  projectDescription,
  setProjectDescription,
  projectStatus,
  setProjectStatus,
  handleCreateProject,
  projectsLoading,
  projectSaving,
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
  onSelectProject,
  onFetchNotes,
  onRefreshProjects,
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

  // Invitations state
  const [invitations, setInvitations] = useState([]);
  const [sentInvitations, setSentInvitations] = useState([]);
  const [invitationsLoading, setInvitationsLoading] = useState(false);
  const [invitationActionLoading, setInvitationActionLoading] = useState(null);
  const [invitationsMessage, setInvitationsMessage] = useState("");

  // Analytics state
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsMessage, setAnalyticsMessage] = useState("");

  // Members state
  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersMessage, setMembersMessage] = useState("");

  // Invite member dialog state
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("Member");
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState("");

  // Sharing state
  const [shareInfo, setShareInfo] = useState(null);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [noteAi, setNoteAi] = useState(null);

  const selectedProject =
    projects.find((project) => project._id === selectedProjectId) ||
    projects[0] ||
    null;

  const ownerId =
    typeof selectedProject?.createdBy === "object"
      ? selectedProject?.createdBy?._id
      : selectedProject?.createdBy;
  const currentUserId = user?.id || user?._id;
  const isCurrentUserOwner = Boolean(
    currentUserId && ownerId && ownerId.toString() === currentUserId.toString()
  );

  async function handleNoteAi(action, note) {
    const token = localStorage.getItem("collabsphereToken");
    if (!selectedProject?._id || !token) {
      setNoteAi({
        noteId: note._id,
        title: note.title,
        action,
        error: "Please log in and select a project before using the AI assistant.",
      });
      return;
    }

    setNoteAi({
      noteId: note._id,
      title: note.title,
      action,
      loading: true,
      result: "",
      error: "",
    });

    try {
      const response = await fetch(`${API_URL}/api/gemini/${action}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          projectId: selectedProject._id,
          content: note.content || "",
          title: note.title || "",
        }),
      });
      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data.message || "Unable to get AI assistance.");
      }
      if (typeof data.result !== "string" || !data.result.trim()) {
        throw new Error("Gemini returned no result.");
      }
      setNoteAi({
        noteId: note._id,
        title: note.title,
        action,
        result: data.result,
        error: "",
      });
    } catch (error) {
      setNoteAi({
        noteId: note._id,
        title: note.title,
        action,
        error: error.message || "Unable to get AI assistance.",
      });
    }
  }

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

  useEffect(() => {
    if (onSelectProject) {
      onSelectProject(selectedProject);
    }
  }, [selectedProject?._id]);

  useEffect(() => {
    fetchInvitations();
  }, []);

  useEffect(() => {
    fetchAnalytics();
    fetchMembers();
    fetchShareInfo();
    if (activeSection === "notes" && selectedProject?._id && onFetchNotes) {
      onFetchNotes(selectedProject._id);
    }
  }, [selectedProject?._id]);

  useEffect(() => {
    if (activeSection === "notes" && selectedProject?._id && onFetchNotes) {
      onFetchNotes(selectedProject._id);
    } else if (activeSection === "analytics" && selectedProject?._id) {
      fetchAnalytics();
    } else if (activeSection === "invitations") {
      fetchInvitations();
    } else if (activeSection === "sharing" && selectedProject?._id) {
      fetchShareInfo();
    }
  }, [activeSection]);

  async function fetchInvitations() {
    const token = localStorage.getItem("collabsphereToken");
    if (!token) return;

    setInvitationsLoading(true);
    setInvitationsMessage("");

    try {
      const [receivedResponse, sentResponse] = await Promise.all([
        fetch(`${API_URL}/api/invitations?type=received`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_URL}/api/invitations?type=sent`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const receivedData = await parseJsonResponse(receivedResponse);
      const sentData = await parseJsonResponse(sentResponse);

      if (!receivedResponse.ok) {
        throw new Error(receivedData.message || "Unable to load invitations.");
      }
      if (!sentResponse.ok) {
        throw new Error(sentData.message || "Unable to load sent invitations.");
      }

      setInvitations(receivedData.invitations || []);
      setSentInvitations(sentData.invitations || []);
    } catch (error) {
      console.error("Invitations error:", error.message);
      setInvitationsMessage(error.message || "Unable to load invitations.");
    } finally {
      setInvitationsLoading(false);
    }
  }

  async function handleRespondToInvitation(invitationId, action) {
    const token = localStorage.getItem("collabsphereToken");
    if (!token) return;

    setInvitationActionLoading(invitationId);
    setInvitationsMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/invitations/${invitationId}/respond`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ action }),
        }
      );

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || `Unable to ${action} invitation.`);
      }

      setInvitationsMessage(`Invitation ${action}ed successfully.`);
      await fetchInvitations();
      if (action === "accept" && onRefreshProjects) {
        await onRefreshProjects();
      }
    } catch (error) {
      setInvitationsMessage(error.message || `Unable to ${action} invitation.`);
    } finally {
      setInvitationActionLoading(null);
    }
  }

  async function handleRevokeInvitation(invitationId) {
    const confirmed = window.confirm(
      "Are you sure you want to revoke this pending invitation?"
    );
    if (!confirmed) return;

    const token = localStorage.getItem("collabsphereToken");
    if (!token) return;

    setInvitationActionLoading(invitationId);
    setInvitationsMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/invitations/${invitationId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Unable to revoke invitation.");
      }

      setInvitationsMessage("Invitation revoked successfully.");
      await fetchInvitations();
    } catch (error) {
      setInvitationsMessage(error.message || "Unable to revoke invitation.");
    } finally {
      setInvitationActionLoading(null);
    }
  }

  async function fetchAnalytics() {
    if (!selectedProject?._id) {
      setAnalytics(null);
      return;
    }

    const token = localStorage.getItem("collabsphereToken");
    if (!token) return;

    setAnalyticsLoading(true);
    setAnalyticsMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/projects/${selectedProject._id}/analytics`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Unable to load analytics.");
      }

      setAnalytics(data.analytics || null);
    } catch (error) {
      console.error("Analytics error:", error.message);
      setAnalyticsMessage(error.message || "Unable to load analytics.");
    } finally {
      setAnalyticsLoading(false);
    }
  }

  async function fetchMembers() {
    if (!selectedProject?._id) {
      setMembers([]);
      return;
    }

    const token = localStorage.getItem("collabsphereToken");
    if (!token) return;

    setMembersLoading(true);
    setMembersMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/projects/${selectedProject._id}/members`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Unable to load members.");
      }

      setMembers(data.members || []);
    } catch (error) {
      console.error("Members error:", error.message);
      setMembersMessage(error.message || "Unable to load members.");
    } finally {
      setMembersLoading(false);
    }
  }

  async function handleInviteMember(event) {
    event.preventDefault();

    if (!selectedProject?._id) return;

    const email = inviteEmail.trim();
    if (!email) {
      setInviteError("Email is required.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setInviteError("Please enter a valid email address.");
      return;
    }

    const token = localStorage.getItem("collabsphereToken");
    if (!token) return;

    setInviting(true);
    setInviteError("");
    setMembersMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/projects/${selectedProject._id}/invitations`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ email, role: inviteRole }),
        }
      );

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Unable to send invitation.");
      }

      setInviteDialogOpen(false);
      setInviteEmail("");
      setInviteRole("Member");
      setInviteError("");
      setMembersMessage(`Invitation sent to ${email}.`);
      await fetchMembers();
      await fetchInvitations();
    } catch (error) {
      setInviteError(error.message || "Unable to send invitation.");
    } finally {
      setInviting(false);
    }
  }

  async function fetchShareInfo() {
    if (!selectedProject?._id) {
      setShareInfo(null);
      return;
    }

    const token = localStorage.getItem("collabsphereToken");
    if (!token) return;

    setShareLoading(true);
    setShareMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/projects/${selectedProject._id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await parseJsonResponse(response);

      if (response.ok && data.project) {
        setShareInfo({
          isPublic: Boolean(data.project.isPublic),
          shareToken: data.project.shareToken || null,
        });
      } else {
        setShareInfo({
          isPublic: Boolean(selectedProject.isPublic),
          shareToken: selectedProject.shareToken || null,
        });
      }
    } catch (error) {
      console.error("Share info error:", error.message);
      setShareMessage(error.message || "Unable to load sharing settings.");
    } finally {
      setShareLoading(false);
    }
  }

  async function handleToggleSharing() {
    if (!selectedProject?._id || !shareInfo) return;

    const token = localStorage.getItem("collabsphereToken");
    if (!token) return;

    setShareLoading(true);
    setShareMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/projects/${selectedProject._id}/share`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ isPublic: !shareInfo.isPublic }),
        }
      );

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Unable to toggle sharing.");
      }

      setShareInfo({
        isPublic: Boolean(data.project?.isPublic),
        shareToken: data.project?.shareToken || null,
      });
      setShareMessage(
        `Public sharing ${data.project?.isPublic ? "enabled" : "disabled"}.`
      );
      if (onRefreshProjects) {
        await onRefreshProjects();
      }
    } catch (error) {
      setShareMessage(error.message || "Unable to toggle sharing.");
    } finally {
      setShareLoading(false);
    }
  }

  const navigation = [
    { id: "overview", label: "Overview & Team", icon: "◫" },
    { id: "notes", label: "Markdown Notes", icon: "▤" },
    { id: "invitations", label: "Invitations", icon: "📨" },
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

  const submitCreateProject = async (event) => {
    const created = await handleCreateProject(event);
    if (created) {
      setShowCreateForm(false);
    }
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
        setSelectedProjectId(project._id);
        setActiveSection("overview");
        setNoteTitle("");
        setNoteContent("");
        setEditingNoteId(null);
        setNoteMessage("");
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
            {item.id === "invitations" && invitations.length > 0 && (
              <span className="project-count" style={{ marginLeft: "auto", padding: "2px 8px", fontSize: "11px" }}>
                {invitations.length}
              </span>
            )}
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
                    disabled={projectSaving}
                  >
                    {projectSaving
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

                  <div className="selected-project-meta-row">
                    <span>
                      Members: <strong>{members.length}</strong>
                    </span>
                    {selectedProject?.createdAt && (
                      <span>
                        Created:{" "}
                        <strong>
                          {new Date(selectedProject.createdAt).toLocaleDateString()}
                        </strong>
                      </span>
                    )}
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
                      onClick={() => {
                        setInviteDialogOpen(true);
                        setInviteError("");
                        setMembersMessage("");
                      }}
                    >
                      + Invite Member
                    </button>
                  </div>

                  {membersMessage && (
                    <p className="invite-message" role="status">
                      {membersMessage}
                    </p>
                  )}

                  {membersLoading ? (
                    <p className="workspace-empty">Loading members...</p>
                  ) : members.length === 0 ? (
                    <p className="workspace-empty">
                      No members found for this project.
                    </p>
                  ) : (
                    <div className="workspace-project-list">
                      {members.map((member) => (
                        <article
                          className="workspace-project-card"
                          key={member.user}
                        >
                          <div className="workspace-project-text">
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                              <strong>{member.name}</strong>
                              {member.isOwner && (
                                <span
                                  style={{
                                    fontSize: "11px",
                                    padding: "2px 6px",
                                    borderRadius: "4px",
                                    background: "#e7f5ee",
                                    color: "#1d6a35",
                                    border: "1px solid #a8e6cf",
                                  }}
                                >
                                  Owner
                                </span>
                              )}
                            </div>
                            <span>{member.email}</span>
                            <span>
                              Role: <strong>{member.role}</strong>
                            </span>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}

                  <div
                    className="create-project-overlay"
                    style={{ display: inviteDialogOpen ? "grid" : "none" }}
                    onMouseDown={(event) => {
                      if (event.target === event.currentTarget) {
                        setInviteDialogOpen(false);
                      }
                    }}
                  >
                    <section
                      className="create-project-modal"
                      role="dialog"
                      aria-modal="true"
                      aria-labelledby="invite-member-title"
                    >
                      <div className="modal-heading">
                        <div>
                          <h2 id="invite-member-title">Invite Member</h2>
                          <p>
                            Invite a registered user to join{" "}
                            <strong>{selectedProject?.name || "this project"}</strong>.
                          </p>
                        </div>

                        <button
                          type="button"
                          className="modal-close-btn"
                          onClick={() => setInviteDialogOpen(false)}
                          aria-label="Close invite dialog"
                        >
                          ×
                        </button>
                      </div>

                      <form onSubmit={handleInviteMember}>
                        <label htmlFor="invite-member-email">
                          Email Address
                        </label>
                        <input
                          id="invite-member-email"
                          type="email"
                          value={inviteEmail}
                          onChange={(event) => setInviteEmail(event.target.value)}
                          placeholder="teammate@example.com"
                          required
                          autoComplete="email"
                        />

                        <label htmlFor="invite-member-role">
                          Role
                        </label>
                        <select
                          id="invite-member-role"
                          value={inviteRole}
                          onChange={(event) => setInviteRole(event.target.value)}
                        >
                          <option value="Member">Member</option>
                          <option value="Admin">Admin</option>
                        </select>

                        {inviteError && (
                          <p className="project-form-message error-text">
                            {inviteError}
                          </p>
                        )}

                        <div className="create-form-actions">
                          <button
                            type="button"
                            className="cancel-btn"
                            onClick={() => setInviteDialogOpen(false)}
                          >
                            Cancel
                          </button>

                          <button
                            type="submit"
                            disabled={inviting}
                          >
                            {inviting ? "Sending..." : "Send Invitation"}
                          </button>
                        </div>
                      </form>
                    </section>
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
          <h2>{selectedProject?.name || notesProject?.name || "Project"} — Markdown Notes</h2>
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
            <div data-color-mode="light">
              <MDEditor
                value={noteContent}
                onChange={(value) => setNoteContent(value || "")}
                preview="live"
                height={320}
                textareaProps={{
                  id: "note-content",
                  required: true,
                  placeholder: "# Project Overview\n\nWrite your notes here...",
                  "aria-label": "Note Content",
                }}
              />
            </div>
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
                disabled={Boolean(noteAi?.loading)}
                onClick={() => handleNoteAi("explain", note)}
              >
                {noteAi?.loading && noteAi.noteId === note._id && noteAi.action === "explain"
                  ? "Explaining..."
                  : "Explain This Note"}
              </button>

              <button
                type="button"
                disabled={Boolean(noteAi?.loading)}
                onClick={() => handleNoteAi("docs", note)}
              >
                {noteAi?.loading && noteAi.noteId === note._id && noteAi.action === "docs"
                  ? "Reviewing..."
                  : "Suggest Improvements"}
              </button>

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

      {noteAi && (
        <section className="note-ai-result" aria-live="polite">
          <div className="note-ai-result-header">
            <h3>
              {noteAi.action === "explain"
                ? "Note explanation"
                : "Suggested improvements"}
              {noteAi.title ? ` — ${noteAi.title}` : ""}
            </h3>
            <button type="button" onClick={() => setNoteAi(null)}>
              Close
            </button>
          </div>
          {noteAi.loading ? (
            <p className="loading-state">Getting a response from Gemini...</p>
          ) : noteAi.error ? (
            <p className="error-state" role="alert">{noteAi.error}</p>
          ) : (
            <div className="markdown-preview">
              <ReactMarkdown>{noteAi.result}</ReactMarkdown>
            </div>
          )}
        </section>
      )}
    </section>
  </div>
)}

{activeSection !== "overview" && activeSection !== "notes" && (
  <div className="workspace-content">
    {activeSection === "files" ? (
      <FileStorage
        projects={projects}
        selectedProject={selectedProject}
        onLogout={onLogout}
      />
    ) : activeSection === "invitations" ? (
      <Invitations
        invitations={invitations}
        sentInvitations={sentInvitations}
        invitationsLoading={invitationsLoading}
        sentInvitationsLoading={invitationsLoading}
        invitationActionLoading={invitationActionLoading}
        invitationMessage={invitationsMessage}
        handleRespondToInvitation={handleRespondToInvitation}
        handleRevokeInvitation={handleRevokeInvitation}
      />
    ) : activeSection === "analytics" ? (
      <Analytics
        project={selectedProject}
        analytics={analytics}
        analyticsLoading={analyticsLoading}
        analyticsMessage={analyticsMessage}
      />
    ) : activeSection === "sharing" ? (
      <PublicSharing
        project={selectedProject}
        shareInfo={shareInfo}
        shareLoading={shareLoading}
        shareMessage={shareMessage}
        isOwner={isCurrentUserOwner}
        onToggleSharing={handleToggleSharing}
      />
    ) : (
      <div className="tool-placeholder">
        <div className="empty-state-icon">
          {activeNavigation?.icon}
        </div>

        <h2>{activeNavigation?.label}</h2>

        <p>
          Select a project tool from the sidebar to get started.
        </p>
      </div>
    )}
  </div>
)}

      </section>
    </main>
  );
}

export default Projects;