import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { API_URL, parseJsonResponse } from "../utils/api";

function PublicSharing({
  project,
  shareInfo,
  shareLoading,
  shareMessage,
  isOwner,
  onToggleSharing,
}) {
  const [readme, setReadme] = useState("");
  const [readmeLoading, setReadmeLoading] = useState(false);
  const [readmeError, setReadmeError] = useState("");
  const [readmeSuccess, setReadmeSuccess] = useState("");
  const [readmeView, setReadmeView] = useState("preview");
  const [shareLink, setShareLink] = useState("");
  const [copiedType, setCopiedType] = useState("");

  useEffect(() => {
    if (shareInfo?.isPublic && shareInfo?.shareToken) {
      setShareLink(`${window.location.origin}/share/${shareInfo.shareToken}`);
    } else {
      setShareLink("");
    }
  }, [shareInfo]);

  useEffect(() => {
    setReadme("");
    setReadmeError("");
    setReadmeSuccess("");
  }, [project?._id]);

  async function handleGenerateReadme() {
    if (!project?._id) return;
    setReadmeLoading(true);
    setReadme("");
    setReadmeError("");
    setReadmeSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/api/projects/${project._id}/readme/generate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("collabsphereToken")}`,
          },
        }
      );

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Unable to generate README.");
      }

      setReadme(data.readme || "");
      setReadmeSuccess("README generated successfully using project details.");
    } catch (error) {
      setReadmeError(error.message || "Unable to generate README.");
    } finally {
      setReadmeLoading(false);
    }
  }

  function handleCopy(text, type) {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(""), 2000);
  }

  return (
    <div className="workspace-page">
      <div className="workspace-header">
        <div>
          <p className="section-eyebrow">COLLABSPHERE</p>
          <h1>Public Sharing & AI README</h1>
          <p>
            Share your project publicly and generate documentation with Gemini
            AI.
          </p>
        </div>
      </div>

      {!project?._id ? (
        <div className="workspace-empty-state">
          <div className="empty-state-icon">✧</div>
          <h2>No project selected</h2>
          <p>Select a project from your workspace to manage sharing and README generation.</p>
        </div>
      ) : (
        <>
          <section className="members-section">
            <div className="section-title-row">
              <div>
                <p className="section-eyebrow">PUBLIC SHARING</p>
                <h2>Share Project</h2>
                <p>Make your project accessible via a public read-only link.</p>
              </div>
            </div>

            {shareMessage && (
              <p className="invite-message" role="status">
                {shareMessage}
              </p>
            )}

            {shareLoading && !shareInfo ? (
              <div className="loading-state">Loading sharing settings...</div>
            ) : (
              <div className="workspace-project-list">
                <article className="workspace-project-card">
                  <div className="workspace-project-text">
                    <strong>Public Link Access</strong>
                    <span>
                      Status:{" "}
                      <strong
                        className={
                          shareInfo?.isPublic ? "status-text-on" : "status-text-off"
                        }
                      >
                        {shareInfo?.isPublic ? "Enabled" : "Disabled"}
                      </strong>
                    </span>

                    {shareInfo?.isPublic && shareLink && (
                      <div className="share-link-box">
                        <input
                          type="text"
                          value={shareLink}
                          readOnly
                          aria-label="Public share link"
                        />
                        <button
                          type="button"
                          className="edit-project-btn"
                          onClick={() => handleCopy(shareLink, "link")}
                        >
                          {copiedType === "link" ? "Copied!" : "Copy Link"}
                        </button>
                      </div>
                    )}

                    {!isOwner && (
                      <span className="muted-hint">
                        Only the project owner can change public sharing settings.
                      </span>
                    )}
                  </div>

                  {isOwner && (
                    <div className="project-actions">
                      <button
                        type="button"
                        className={
                          shareInfo?.isPublic
                            ? "delete-project-btn"
                            : "edit-project-btn"
                        }
                        onClick={onToggleSharing}
                        disabled={shareLoading}
                      >
                        {shareLoading
                          ? "Updating..."
                          : shareInfo?.isPublic
                            ? "Disable Sharing"
                            : "Enable Sharing"}
                      </button>
                    </div>
                  )}
                </article>
              </div>
            )}
          </section>

          <section className="members-section">
            <div className="section-title-row">
              <div>
                <p className="section-eyebrow">AI README GENERATOR</p>
                <h2>Generate Project README</h2>
                <p>
                  Create a README using{" "}
                  <strong>{project.name}</strong>'s actual description, notes,
                  files, and team data.
                </p>
              </div>
              <button
                type="button"
                className="new-project-btn"
                onClick={handleGenerateReadme}
                disabled={readmeLoading}
              >
                {readmeLoading ? "Generating..." : "✦ Generate README"}
              </button>
            </div>

            {readmeError && (
              <div className="error-state" role="alert">
                {readmeError}
              </div>
            )}

            {readmeSuccess && (
              <div className="success-state" role="status">
                {readmeSuccess}
              </div>
            )}

            {readme && (
              <div className="readme-output-card">
                <div className="readme-output-toolbar">
                  <div className="filter-tabs">
                    <button
                      type="button"
                      className={`filter-tab ${readmeView === "preview" ? "active" : ""}`}
                      onClick={() => setReadmeView("preview")}
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      className={`filter-tab ${readmeView === "raw" ? "active" : ""}`}
                      onClick={() => setReadmeView("raw")}
                    >
                      Raw Markdown
                    </button>
                  </div>

                  <button
                    type="button"
                    className="edit-project-btn"
                    onClick={() => handleCopy(readme, "readme")}
                  >
                    {copiedType === "readme" ? "Copied!" : "Copy README"}
                  </button>
                </div>

                {readmeView === "preview" ? (
                  <div className="markdown-preview readme-preview-box">
                    <ReactMarkdown>{readme}</ReactMarkdown>
                  </div>
                ) : (
                  <pre className="readme-raw-box">{readme}</pre>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default PublicSharing;
