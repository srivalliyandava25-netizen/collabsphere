import { useEffect, useState } from "react";
import "./App.css";
import Projects from "./pages/Projects";
import Dashboard from "./pages/Dashboard";
import { API_URL, parseJsonResponse } from "./utils/api";

function App() {
  const [backendStatus, setBackendStatus] = useState("Checking...");
  const [authMode, setAuthMode] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [user, setUser] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [showProjectsPage, setShowProjectsPage] = useState(false);

  // Project state
  const [projects, setProjects] = useState([]);
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [projectStatus, setProjectStatus] = useState("Planning");
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectMessage, setProjectMessage] = useState("");
  const [projectSaving, setProjectSaving] = useState(false);

  // Notes state
const [selectedProject, setSelectedProject] = useState(null);
const [showNotesPage, setShowNotesPage] = useState(false);
const [notes, setNotes] = useState([]);
const [noteTitle, setNoteTitle] = useState("");
const [noteContent, setNoteContent] = useState("");
const [notesLoading, setNotesLoading] = useState(false);
const [noteSaving, setNoteSaving] = useState(false);
const [noteMessage, setNoteMessage] = useState("");
const [editingNoteId, setEditingNoteId] = useState(null);

  const [loggedIn, setLoggedIn] = useState(
    Boolean(localStorage.getItem("collabsphereToken"))
  );

  const [editingProjectId, setEditingProjectId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    description: "",
    status: "Planning",
  });

  // Public share view state (/share/:shareToken)
  const sharePathMatch =
    typeof window !== "undefined"
      ? window.location.pathname.match(/^\/share\/([^/]+)$/)
      : null;
  const shareTokenFromUrl = sharePathMatch ? sharePathMatch[1] : null;
  const [sharedProject, setSharedProject] = useState(null);
  const [sharedProjectLoading, setSharedProjectLoading] = useState(Boolean(shareTokenFromUrl));
  const [sharedProjectError, setSharedProjectError] = useState("");

  const handleLogout = () => {
  localStorage.removeItem("collabsphereToken");

  setLoggedIn(false);
  setUser(null);

  setProjects([]);
  setProjectName("");
  setProjectDescription("");
  setProjectStatus("Planning");
  setProjectMessage("");

  setSelectedProject(null);
  setShowNotesPage(false);
  setNotes([]);
  setNoteTitle("");
  setNoteContent("");
  setNoteMessage("");
  setEditingNoteId(null);

  setEditingProjectId(null);
  setEditForm({
    name: "",
    description: "",
    status: "Planning",
  });

  setAuthMode("");
  setMessage("");
};

  // Check backend connection
  useEffect(() => {
    fetch(`${API_URL}/api/health`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Backend request failed");
        }
        return parseJsonResponse(response);
      })
      .then((data) => setBackendStatus(data.message))
      .catch(() => setBackendStatus("Backend unavailable"));
  }, []);

  // Fetch logged-in user's profile
  useEffect(() => {
    if (!loggedIn) {
      setUser(null);
      return;
    }

    const token = localStorage.getItem("collabsphereToken");

    if (!token) {
      setLoggedIn(false);
      return;
    }

    async function fetchProfile() {
      setProfileLoading(true);

      try {
        const response = await fetch(`${API_URL}/api/auth/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await parseJsonResponse(response);

        if (!response.ok) {
          throw new Error(data.message || "Unable to load profile.");
        }

        setUser(data.user);
      } catch (error) {
        console.error("Profile error:", error.message);

        localStorage.removeItem("collabsphereToken");
        setUser(null);
        setLoggedIn(false);
        setMessage("");
      } finally {
        setProfileLoading(false);
      }
    }

    fetchProfile();
  }, [loggedIn]);

  // Fetch publicly shared project if visiting /share/:shareToken
  useEffect(() => {
    if (!shareTokenFromUrl) return;

    async function fetchSharedProject() {
      setSharedProjectLoading(true);
      setSharedProjectError("");
      try {
        const response = await fetch(`${API_URL}/api/projects/share/${shareTokenFromUrl}`);
        const data = await parseJsonResponse(response);
        if (!response.ok) {
          throw new Error(data.message || "Shared project not found or not public.");
        }
        setSharedProject(data.project);
      } catch (error) {
        setSharedProjectError(error.message || "Unable to load shared project.");
      } finally {
        setSharedProjectLoading(false);
      }
    }

    fetchSharedProject();
  }, [shareTokenFromUrl]);

  // Fetch projects belonging to the logged-in user
  async function fetchProjects() {
    if (!loggedIn) {
      setProjects([]);
      return;
    }

    const token = localStorage.getItem("collabsphereToken");

    if (!token) {
      setProjects([]);
      return;
    }

    setProjectsLoading(true);
    setProjectMessage("");

    try {
      const response = await fetch(`${API_URL}/api/projects`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Unable to load projects.");
      }

      setProjects(data.projects || []);
    } catch (error) {
      console.error("Projects error:", error.message);
      setProjectMessage(error.message);
    } finally {
      setProjectsLoading(false);
    }
  }

  useEffect(() => {
    fetchProjects();
  }, [loggedIn]);

  // Fetch notes belonging to a selected project
async function fetchNotes(projectId) {
  const token = localStorage.getItem("collabsphereToken");

  if (!token) {
    setNoteMessage("Please login again.");
    return;
  }

  if (!projectId) {
    setNoteMessage("Please select a project first.");
    return;
  }

  setNotesLoading(true);
  setNoteMessage("");

  try {
    const response = await fetch(
      `${API_URL}/api/projects/${projectId}/notes`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await parseJsonResponse(response);

    if (!response.ok) {
      throw new Error(data.message || "Unable to load notes.");
    }

    setNotes(data.notes || []);
  } catch (error) {
    console.error("Notes error:", error);
    setNoteMessage(error.message || "Unable to load notes.");
  } finally {
    setNotesLoading(false);
  }
}

// Open notes for the selected project
async function openNotes(project) {
  if (!project?._id) {
    setNoteMessage("Please select a project first.");
    return;
  }

  setSelectedProject(project);
  setShowProjectsPage(false);
  setShowNotesPage(true);

  setNoteTitle("");
  setNoteContent("");
  setEditingNoteId(null);
  setNotes([]);

  await fetchNotes(project._id);
}

async function handleCreateNote(event) {
  event.preventDefault();

  if (!selectedProject?._id) {
    setNoteMessage("Please select a project before creating a note.");
    return;
  }

  if (!noteTitle.trim()) {
    setNoteMessage("Note title is required.");
    return;
  }

  const token = localStorage.getItem("collabsphereToken");

  setNoteSaving(true);
  setNoteMessage("");

  try {
    const response = await fetch(
      `${API_URL}/api/projects/${selectedProject._id}/notes`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: noteTitle,
          content: noteContent,
        }),
      }
    );

    const data = await parseJsonResponse(response);

    if (!response.ok) {
      throw new Error(data.message || "Unable to create note.");
    }

    setNoteTitle("");
    setNoteContent("");
    await fetchNotes(selectedProject._id);
    setNoteMessage("Note created successfully.");
  } catch (error) {
    setNoteMessage(error.message);
  } finally {
    setNoteSaving(false);
  }
}

async function handleUpdateNote(event) {
  event.preventDefault();

  if (!noteTitle.trim()) {
    setNoteMessage("Note title is required.");
    return;
  }

  const token = localStorage.getItem("collabsphereToken");

  setNoteSaving(true);
  setNoteMessage("");

  try {
    const response = await fetch(
      `${API_URL}/api/notes/${editingNoteId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: noteTitle,
          content: noteContent,
        }),
      }
    );

    const data = await parseJsonResponse(response);

    if (!response.ok) {
      throw new Error(data.message || "Unable to update note.");
    }

    setNoteTitle("");
    setNoteContent("");
    setEditingNoteId(null);

    await fetchNotes(selectedProject._id);
    setNoteMessage("Note updated successfully.");
  } catch (error) {
    setNoteMessage(error.message);
  } finally {
    setNoteSaving(false);
  }
}

function handleEditNote(note) {
  setEditingNoteId(note._id);
  setNoteTitle(note.title);
  setNoteContent(note.content);
  setNoteMessage("");
}

async function handleDeleteNote(noteId) {
  const confirmed = window.confirm(
    "Are you sure you want to delete this note?"
  );

  if (!confirmed) return;

  const token = localStorage.getItem("collabsphereToken");

  setNoteMessage("");

  try {
    const response = await fetch(
      `${API_URL}/api/notes/${noteId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await parseJsonResponse(response);

    if (!response.ok) {
      throw new Error(data.message || "Unable to delete note.");
    }

    setNotes((previousNotes) =>
      previousNotes.filter((note) => note._id !== noteId)
    );

    if (editingNoteId === noteId) {
      setEditingNoteId(null);
      setNoteTitle("");
      setNoteContent("");
    }

    setNoteMessage("Note deleted successfully.");
  } catch (error) {
    setNoteMessage(error.message);
  }
}

  function openAuth(mode) {
    setAuthMode(mode);
    setFormData({ name: "", email: "", password: "" });
    setMessage("");
  }

  function closeAuth() {
    setAuthMode("");
    setMessage("");
    setLoading(false);
  }

  function handleChange(event) {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  }

  // Register or log in
  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    const normalizedForm = {
      ...formData,
      name: formData.name.trim(),
      email: formData.email.trim().toLowerCase(),
    };

    if (authMode === "register" && !normalizedForm.name) {
      setMessage("Name is required.");
      return;
    }

    if (!normalizedForm.email) {
      setMessage("Email is required.");
      return;
    }

    if (authMode === "register" && normalizedForm.password.length < 8) {
      setMessage("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);

    try {
      const endpoint =
        authMode === "register"
          ? "/api/auth/register"
          : "/api/auth/login";

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          authMode === "register"
            ? normalizedForm
            : {
                email: normalizedForm.email,
                password: normalizedForm.password,
              }
        ),
      });

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
      }

      if (authMode === "login" && data.token) {
        localStorage.setItem("collabsphereToken", data.token);
        setLoggedIn(true);
        setAuthMode("");
        setMessage("");
        return;
      }

      setMessage(data.message || "Success!");

      if (authMode === "register") {
        setFormData({ name: "", email: "", password: "" });
      }
    } catch (error) {
      setMessage(
        error.message === "Failed to fetch"
          ? "Cannot connect to the backend. Please check that the server is running."
          : error.message
      );
    } finally {
      setLoading(false);
    }
  }

  // Create a project and save it to MongoDB through the backend
  async function handleCreateProject(event) {
    event.preventDefault();
    setProjectMessage("");

    const token = localStorage.getItem("collabsphereToken");

    if (!token) {
      setProjectMessage("Please log in again.");
      return;
    }

    if (!projectName.trim()) {
      setProjectMessage("Project name is required.");
      return;
    }

    setProjectSaving(true);

    try {
      const response = await fetch(`${API_URL}/api/projects`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: projectName.trim(),
          description: projectDescription.trim(),
          status: projectStatus,
        }),
      });

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Unable to create project.");
      }

      setProjects((previousProjects) => [
        data.project,
        ...previousProjects,
      ]);

      setProjectName("");
      setProjectDescription("");
      setProjectStatus("Planning");
      setProjectMessage("Project created successfully!");
      return true;
    } catch (error) {
      console.error("Create project error:", error.message);
      setProjectMessage(error.message);
      return false;
    } finally {
      setProjectSaving(false);
    }
  }

  

  // Load the selected project into the edit form
  function handleEditClick(project) {
    setEditingProjectId(project._id);
    setEditForm({
      name: project.name || "",
      description: project.description || "",
      status: project.status || "Planning",
    });
    setProjectMessage("");
  }

  // Delete a project
  async function handleDeleteProject(projectId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this project?"
    );

    if (!confirmed) return;

    try {
      const token = localStorage.getItem("collabsphereToken");

      if (!token) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(`${API_URL}/api/projects/${projectId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete project.");
      }

      setProjects((previousProjects) =>
        previousProjects.filter((project) => project._id !== projectId)
      );

      if (editingProjectId === projectId) {
        setEditingProjectId(null);
        setEditForm({ name: "", description: "", status: "Planning" });
      }

      setProjectMessage("Project deleted successfully.");
    } catch (error) {
      setProjectMessage(error.message || "Something went wrong while deleting.");
    }
  }

  // Save changes to the selected project
  async function handleUpdatedProject(event) {
    event.preventDefault();

    const token = localStorage.getItem("collabsphereToken");

    if (!token) {
      setProjectMessage("Please log in again.");
      return;
    }

    if (!editForm.name.trim()) {
      setProjectMessage("Project name is required.");
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/projects/${editingProjectId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: editForm.name.trim(),
            description: editForm.description.trim(),
            status: editForm.status,
          }),
        }
      );

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Unable to update project.");
      }

      setProjects((previousProjects) =>
        previousProjects.map((project) =>
          project._id === editingProjectId ? data.project : project
        )
      );

      setEditingProjectId(null);
      setEditForm({ name: "", description: "", status: "Planning" });
      setProjectMessage("Project updated successfully!");
    } catch (error) {
      setProjectMessage(error.message || "Unable to update project.");
    }
  }


// Public shared project view (/share/:shareToken)
if (shareTokenFromUrl) {
  return (
    <div className="app">
      <nav className="navbar">
        <a className="logo" href="/">
          <span className="logo-icon">C</span>
          CollabSphere
        </a>
        <a className="secondary-btn" href="/">
          Go to CollabSphere
        </a>
      </nav>

      <main className="workspace-page" style={{ paddingTop: "32px" }}>
        {sharedProjectLoading ? (
          <div className="loading-state">Loading shared project...</div>
        ) : sharedProjectError ? (
          <div className="error-state">{sharedProjectError}</div>
        ) : sharedProject ? (
          <section className="selected-project-section">
            <div className="section-title-row">
              <div>
                <p className="section-eyebrow">PUBLICLY SHARED PROJECT</p>
                <h2>{sharedProject.name}</h2>
              </div>
              <span
                className={`project-status status-${(sharedProject.status || "Planning")
                  .toLowerCase()
                  .replace(/\s+/g, "-")}`}
              >
                {sharedProject.status || "Planning"}
              </span>
            </div>
            <p className="selected-project-description">
              {sharedProject.description || "No description available."}
            </p>
            <p style={{ fontSize: "13px", color: "#77718a", marginTop: "12px" }}>
              Created: {sharedProject.createdAt ? new Date(sharedProject.createdAt).toLocaleDateString() : "Unknown"}
            </p>
          </section>
        ) : null}
      </main>
    </div>
  );
}

// Projects page
if (loggedIn && showProjectsPage) {
  return (
    <div className="app">
      <Projects
        user={user}
        projects={projects}
        projectName={projectName}
        setProjectName={setProjectName}
        projectDescription={projectDescription}
        setProjectDescription={setProjectDescription}
        projectStatus={projectStatus}
        setProjectStatus={setProjectStatus}
        handleCreateProject={handleCreateProject}
        projectsLoading={projectsLoading}
        projectSaving={projectSaving}
        projectMessage={projectMessage}
        handleEditClick={handleEditClick}
        handleDeleteProject={handleDeleteProject}
        editingProjectId={editingProjectId}
        editForm={editForm}
        setEditForm={setEditForm}
        handleUpdatedProject={handleUpdatedProject}
        setEditingProjectId={setEditingProjectId}
        onBackToDashboard={() => setShowProjectsPage(false)}
        onOpenNotes={() => {
          setShowProjectsPage(false);
          setShowNotesPage(true);
        }}
        onOpenProjectNotes={(project) => {
          openNotes(project);
        }}
        onSelectProject={setSelectedProject}
        onFetchNotes={fetchNotes}
        onRefreshProjects={fetchProjects}
        selectedProject={selectedProject}
        notes={notes}
        notesLoading={notesLoading}
        noteTitle={noteTitle}
        setNoteTitle={setNoteTitle}
        noteContent={noteContent}
        setNoteContent={setNoteContent}
        noteSaving={noteSaving}
        noteMessage={noteMessage}
        editingNoteId={editingNoteId}
        handleCreateNote={handleCreateNote}
        handleUpdateNote={handleUpdateNote}
        handleEditNote={handleEditNote}
        handleDeleteNote={handleDeleteNote}
        setEditingNoteId={setEditingNoteId}
        setNoteMessage={setNoteMessage}
        onLogout={handleLogout}
      />
    </div>
  );
}


  
  // Notes page - selected project
  if (loggedIn && showNotesPage && selectedProject) {
    return (
      <div className="app">
        <nav className="navbar">
          <a className="logo" href="/">
            <span className="logo-icon">C</span>
            CollabSphere
          </a>

          <button
            className="secondary-btn"
            onClick={() => {
              setSelectedProject(null);
              setNotes([]);
              setNoteTitle("");
              setNoteContent("");
              setEditingNoteId(null);
              setNoteMessage("");
            }}
          >
            ← Back to Projects
          </button>
        </nav>

        <main className="hero">

<div className="hero-preview">
  <div className="preview-window">
    <div className="preview-topbar">
      <div className="preview-brand">
        <span className="preview-logo">C</span>
        CollabSphere
      </div>
      <span className="preview-indicator">● Workspace</span>
    </div>

    <div className="preview-body">
      <h3>My Workspace</h3>
      <p className="preview-subtitle">Your team's activity at a glance</p>

      <div className="preview-stats">
        <div className="preview-stat">
          <strong>04</strong>
          <span>Projects</span>
        </div>

        <div className="preview-stat">
          <strong>12</strong>
          <span>Notes</span>
        </div>
      </div>

      <h4>Recent Projects</h4>

      <div className="preview-project">
        <div>
          <strong>Website Development</strong>
          <span>Frontend project</span>
        </div>
        <span className="preview-status progress">In Progress</span>
      </div>

      <div className="preview-project">
        <div>
          <strong>Student Management</strong>
          <span>Management system</span>
        </div>
        <span className="preview-status completed">Completed</span>
      </div>

      <div className="preview-bottom">
        Projects <span>•</span> Notes <span>•</span> Collaboration
      </div>
    </div>
  </div>
</div>

          <div className="hero-content">
            <div className="notes-panel">
              <h2>{selectedProject.name} - Notes</h2>

              {noteMessage && (
                <p role="status" className="project-message">
                  {noteMessage}
                </p>
              )}

              {notesLoading ? (
                <p>Loading notes...</p>
              ) : (
                <>
                  <form
                    className="project-form"
                    onSubmit={
                      editingNoteId ? handleUpdateNote : handleCreateNote
                    }
                  >
                    <label>
                      Note title
                      <input
                        type="text"
                        placeholder="Enter note title"
                        value={noteTitle}
                        onChange={(event) => setNoteTitle(event.target.value)}
                        maxLength={150}
                        required
                      />
                    </label>

                    <label>
                      Note content
                      <textarea
                        placeholder="Write your notes here..."
                        value={noteContent}
                        onChange={(event) => setNoteContent(event.target.value)}
                        rows={6}
                      />
                    </label>

                    <div className="project-action">
                      <button
                        type="submit"
                        className="new-project-btn"
                        disabled={noteSaving}
                      >
                        {noteSaving
                          ? "Saving..."
                          : editingNoteId
                            ? "Update Note"
                            : "+ Create Note"}
                      </button>

                      {editingNoteId && (
                        <button
                          type="button"
                          className="secondary-btn"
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
                    </div>
                  </form>

                  <div className="notes-list">
                    <h3>Saved Notes ({notes.length})</h3>

                    {notes.length === 0 ? (
                      <p>No notes yet. Create your first note.</p>
                    ) : (
                      notes.map((note) => (
                        <div className="project-row" key={note._id}>
                          <div className="project-info">
                            <strong>{note.title}</strong>
                            <span>{note.content || "No content added."}</span>
                          </div>

                          <div className="project-action">
                            <button
                              type="button"
                              className="edit-button"
                              onClick={() => handleEditNote(note)}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className="delete-button"
                              onClick={() => handleDeleteNote(note._id)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Notes page - select a project
  if (loggedIn && showNotesPage && !selectedProject) {
    return (
      <div className="app">
        <nav className="navbar">
          <a className="logo" href="/">
            <span className="logo-icon">C</span>
            CollabSphere
          </a>

          <button
            className="secondary-btn"
            onClick={() => setShowNotesPage(false)}
          >
            ← Back to Dashboard
          </button>
        </nav>

        <main className="hero">
          <div className="hero-content">
            <h2>Select a Project</h2>
            <p>Choose a project to view its notes.</p>

            {projectsLoading ? (
              <p>Loading projects...</p>
            ) : projects.length === 0 ? (
              <p>No projects available. Create a project first.</p>
            ) : (
              projects.map((project) => (
                <div className="project-row" key={project._id}>
                  <strong>{project.name}</strong>
                  <button
                    type="button"
                    className="edit-button"
                    onClick={() => openNotes(project)}
                  >
                    Open Notes
                  </button>
                </div>
              ))
            )}
          </div>
        </main>
      </div>
    );
  }


  // Logged-in dashboard

if (loggedIn) {
  return (
    <div className="app">
      <nav className="navbar">
        <a className="logo" href="/">
          <span className="logo-icon">C</span>
          CollabSphere
        </a>

        <div className="nav-actions">
          <button
            type="button"
            className="edit-button"
            onClick={() => {
              setShowProjectsPage(true);
              setShowNotesPage(false);
              setSelectedProject(null);
            }}
          >
            Projects
          </button>

          <button
            type="button"
            className="edit-button"
            onClick={() => {
              setShowProjectsPage(false);
              setShowNotesPage(true);
            }}
          >
            Notes
          </button>

          <button
            type="button"
            className="new-project-btn"
            onClick={() => {
              setShowProjectsPage(true);
              setShowNotesPage(false);
              setSelectedProject(null);
            }}
          >
            + New Project
          </button>

          <button
            type="button"
            className="login-btn"
            onClick={handleLogout}
          >
            Log out
          </button>
        </div>
      </nav>

      <Dashboard
      user={user}
      projects={projects}
      projectsLoading={projectsLoading}
      onExploreProjects={() => setShowProjectsPage(true)}
    />
    </div>
  );
}


  // Public landing page
  return (
    <div className="app">
      
<nav className="navbar">
  <a className="logo" href="/">
    <span className="logo-icon">C</span>
    CollabSphere
  </a>

  <div className="nav-links">
    <a href="#features">Features</a>
    <a href="#about">About</a>
  </div>

  <button
    type="button"
    className="login-btn"
    onClick={() => openAuth("login")}
  >
    Log in
  </button>
</nav>


      {/* Hero Section */}
      
<main className="hero" id="about">
  <div className="hero-content">
    <div className="announcement">
      <span className="status-dot"></span>
      YOUR TEAM'S NEW WORKSPACE
    </div>

    <h1>
      Build together.
      <br />
      <span>Ship smarter.</span>
    </h1>

    <p className="hero-description">
      Bring your projects, notes, and team collaboration
      together in one workspace. Stay organized and build
      better things together.
    </p>

    <div className="hero-actions">
      <button
        className="primary-btn"
        onClick={() => openAuth("register")}
      >
        Get Started <span>→</span>
      </button>
    </div>
  </div>

  {/* Static Workspace Preview */}
  <div className="hero-preview">
    <div className="preview-window">
      <div className="preview-topbar">
        <div className="preview-brand">
          <span className="preview-logo">C</span>
          CollabSphere
        </div>
        <span className="preview-indicator">● Workspace</span>
      </div>

      <div className="preview-body">
        <h3>My Workspace</h3>
        <p className="preview-subtitle">
          Your team's activity at a glance
        </p>

        <div className="preview-stats">
          <div className="preview-stat">
            <strong>04</strong>
            <span>Projects</span>
          </div>
          <div className="preview-stat">
            <strong>12</strong>
            <span>Notes</span>
          </div>
        </div>

        <h4>Recent Projects</h4>

        <div className="preview-project">
          <div>
            <strong>Website Development</strong>
            <span>Frontend project</span>
          </div>
          <span className="preview-status progress">In Progress</span>
        </div>

        <div className="preview-project">
          <div>
            <strong>Student Management</strong>
            <span>Management system</span>
          </div>
          <span className="preview-status completed">Completed</span>
        </div>

        <div className="preview-bottom">
          Projects <span>•</span> Notes <span>•</span> Collaboration
        </div>
      </div>
    </div>
  </div>
</main>


      <section className="features-section" id="features">
        <div className="section-label">MADE FOR BUILDING TOGETHER</div>
        <h2>Everything your team needs.</h2>
        <p className="section-description">
          Less switching between tools. More time building great things.
        </p>

        <div className="features-grid">
          <article className="feature-card">
            <div className="feature-icon purple-icon">◈</div>
            <h3>Project workspaces</h3>
            <p>Keep projects and teammates organized in one shared space.</p>
          </article>

          <article className="feature-card">
            <div className="feature-icon green-icon">✎</div>
            <h3>Collaborative notes</h3>
            <p>
              Write Markdown notes and keep useful project knowledge together.
            </p>
          </article>

          <article className="feature-card">
            <div className="feature-icon orange-icon">✦</div>
            <h3>AI code assistant</h3>
            <p>
              Get help understanding code and creating documentation with AI.
            </p>
          </article>
        </div>
      </section>

      <footer className="footer">
        <a className="logo" href="/">
          <span className="logo-icon">C</span>
          CollabSphere
        </a>
        <p>Build together. Ship smarter.</p>
      </footer>

      {authMode && (
        <div
          className="auth-overlay"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeAuth();
            }
          }}
        >
          <div
            className="auth-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-title"
          >
            <button
              type="button"
              className="auth-close"
              onClick={closeAuth}
              aria-label="Close form"
            />

            <div className="auth-brand">
              <span className="logo-icon">C</span>
              CollabSphere
            </div>

            <h2 id="auth-title">
              {authMode === "register"
                ? "Create your account"
                : "Welcome back"}
            </h2>

            <p className="auth-description">
              {authMode === "register"
                ? "Join your team and start building together."
                : "Log in to continue to your workspace."}
            </p>

            <form onSubmit={handleSubmit}>
              {authMode === "register" && (
                <label>
                  Full name
                  <input
                    type="text"
                    name="name"
                    placeholder="Enter your name"
                    value={formData.name}
                    onChange={handleChange}
                    autoComplete="name"
                    required
                  />
                </label>
              )}

              <label>
                Email address
                <input
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                />
              </label>

              
<label>
  Password
  <div className="password-input-wrapper">
    <input
      type={showPassword ? "text" : "password"}
      name="password"
      placeholder="At least 8 characters"
      value={formData.password}
      onChange={handleChange}
      autoComplete={
        authMode === "register"
          ? "new-password"
          : "current-password"
      }
      minLength={8}
      required
    />

    
<button
  type="button"
  className="password-toggle"
  onClick={() => setShowPassword(!showPassword)}
  aria-label={showPassword ? "Hide password" : "Show password"}
>
  {showPassword ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3l18 18" />
      <path d="M10.6 10.6a2 2 0 002.8 2.8" />
      <path d="M9.9 5.2A11.5 11.5 0 0121 12a11.5 11.5 0 01-3.2 4.2" />
      <path d="M6.2 6.2A11.5 11.5 0 003 12s3.3 7 9 7a9.5 9.5 0 004.1-.9" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )}
</button>

  </div>
</label>


              {message && (
                <p className="auth-message" role="status">
                  {message}
                </p>
              )}

              <button
                className="auth-submit"
                type="submit"
                disabled={loading}
              >
                {loading
                  ? "Please wait..."
                  : authMode === "register"
                    ? "Create account"
                    : "Log in"}
              </button>
            </form>

            <p className="auth-switch">
              {authMode === "register"
                ? "Already have an account?"
                : "New to CollabSphere?"}{" "}
              <button
                type="button"
                onClick={() =>
                  openAuth(authMode === "register" ? "login" : "register")
                }
              >
                {authMode === "register" ? "Log in" : "Get Started"}
              </button>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;