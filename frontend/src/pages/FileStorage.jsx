import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { API_URL, parseJsonResponse } from "../utils/api";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_EXPLAIN_LENGTH = 40000;
const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"]);
const SOURCE_CODE_EXTENSIONS = new Set([
  ".js", ".jsx", ".ts", ".tsx", ".py", ".java", ".go", ".c", ".h", ".cpp",
  ".css", ".html",
]);
const TEXT_PREVIEW_EXTENSIONS = new Set([
  ...SOURCE_CODE_EXTENSIONS,
  ".md", ".json", ".xml", ".txt", ".csv", ".yaml", ".yml",
]);

const ALLOWED_EXTENSIONS = new Set([
  ".js", ".jsx", ".ts", ".tsx", ".py", ".java", ".go", ".c", ".h", ".cpp",
  ".css", ".html", ".md", ".json", ".xml", ".txt", ".csv", ".rtf",
  ".pdf", ".doc", ".docx", ".odt", ".xls", ".xlsx", ".ppt", ".pptx",
  ".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg",
]);

const ALLOWED_MIME_TYPES = new Set([
  "text/javascript",
  "text/typescript",
  "text/python",
  "text/x-python",
  "text/xml",
  "text/x-java",
  "text/x-java-source",
  "text/x-go",
  "text/x-c",
  "text/x-c++src",
  "text/plain",
  "text/markdown",
  "text/css",
  "text/html",
  "text/csv",
  "application/javascript",
  "application/typescript",
  "application/json",
  "application/xml",
  "application/pdf",
  "application/rtf",
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/svg+xml",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.oasis.opendocument.text",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);

function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileExtension(filename = "") {
  const idx = filename.lastIndexOf(".");
  return idx >= 0 ? filename.slice(idx).toLowerCase() : "";
}

function getPreviewType(file) {
  const extension = getFileExtension(file.originalName || file.filename);
  const mimeType = (file.mimeType || "").toLowerCase();
  if (mimeType.startsWith("image/") || IMAGE_EXTENSIONS.has(extension)) {
    return "image";
  }
  if (mimeType === "application/pdf" || extension === ".pdf") {
    return "pdf";
  }
  if (
    TEXT_PREVIEW_EXTENSIONS.has(extension) ||
    mimeType.startsWith("text/") ||
    ["application/json", "application/javascript", "application/xml"].includes(mimeType)
  ) {
    return "text";
  }
  return null;
}

function FileStorage({ selectedProject }) {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState(null);
  const fileInputRef = useRef(null);

  const validateFile = (file) => {
    if (!file) return "No file selected.";
    const ext = getFileExtension(file.name);
    if (!ALLOWED_MIME_TYPES.has(file.type) && !ALLOWED_EXTENSIONS.has(ext)) {
      return "Unsupported file type. Allowed: code, images, PDF, and office documents.";
    }
    if (file.size > MAX_FILE_SIZE) {
      return "File size must not exceed 10MB.";
    }
    return null;
  };

  async function fetchFiles() {
    if (!selectedProject?._id) {
      setFiles([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${API_URL}/api/projects/${selectedProject._id}/files`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("collabsphereToken")}`,
          },
        }
      );

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Unable to load files.");
      }

      const sorted = (data.files || []).sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
      setFiles(sorted);
    } catch (err) {
      console.error("Get files error:", err);
      setError(err.message || "Unable to load files.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setMessage("");
    setError(null);
    setPreview(null);
    fetchFiles();
  }, [selectedProject?._id]);

  const filteredFiles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return files.filter((file) => {
      const matchesType =
        selectedFilter === "all" || file.type === selectedFilter;
      const matchesQuery =
        !query ||
        (file.originalName || "").toLowerCase().includes(query) ||
        (file.filename || "").toLowerCase().includes(query);
      return matchesType && matchesQuery;
    });
  }, [files, searchQuery, selectedFilter]);

  async function uploadFile(file) {
    if (!file || !selectedProject?._id) return;

    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      setMessage("");
      return;
    }

    setMessage("");
    setError(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        `${API_URL}/api/projects/${selectedProject._id}/files`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("collabsphereToken")}`,
          },
          body: formData,
        }
      );

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Unable to upload file.");
      }

      setMessage(`Uploaded "${file.name}" successfully.`);
      await fetchFiles();
    } catch (err) {
      console.error("Upload file error:", err);
      setError(err.message || "Unable to upload file.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (file) {
      await uploadFile(file);
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    if (!uploading) setIsDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (event) => {
    event.preventDefault();
    setIsDragging(false);
    if (uploading) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      await uploadFile(file);
    }
  };

  async function handlePreview(file) {
    const kind = getPreviewType(file);
    if (!kind) {
      window.open(`${API_URL}${file.url}`, "_blank", "noopener,noreferrer");
      return;
    }

    setPreview({
      file,
      kind,
      content: "",
      loading: kind === "text",
      error: "",
      aiResult: "",
      aiError: "",
      aiLoading: false,
    });

    if (kind !== "text") return;

    try {
      const response = await fetch(`${API_URL}${file.url}`);
      if (!response.ok) throw new Error("Unable to load this file preview.");
      const content = await response.text();
      setPreview((current) =>
        current?.file._id === file._id
          ? { ...current, content, loading: false }
          : current
      );
    } catch (previewError) {
      setPreview((current) =>
        current?.file._id === file._id
          ? {
              ...current,
              loading: false,
              error: previewError.message || "Unable to load this file preview.",
            }
          : current
      );
    }
  }

  async function explainPreviewCode() {
    if (
      !preview ||
      preview.kind !== "text" ||
      !SOURCE_CODE_EXTENSIONS.has(
        getFileExtension(preview.file.originalName || preview.file.filename)
      )
    ) {
      return;
    }

    if (preview.content.length > MAX_EXPLAIN_LENGTH) {
      setPreview((current) => ({
        ...current,
        aiError: `Code files must be ${MAX_EXPLAIN_LENGTH.toLocaleString()} characters or fewer to explain.`,
      }));
      return;
    }

    const token = localStorage.getItem("collabsphereToken");
    if (!token) {
      setPreview((current) => ({
        ...current,
        aiError: "Please log in again to use Explain This Code.",
      }));
      return;
    }

    const fileId = preview.file._id;
    setPreview((current) => ({
      ...current,
      aiLoading: true,
      aiResult: "",
      aiError: "",
    }));

    try {
      const response = await fetch(`${API_URL}/api/gemini/explain`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          projectId: selectedProject._id,
          content: preview.content,
          title: preview.file.originalName || preview.file.filename,
        }),
      });
      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data.message || "Unable to explain this code.");
      }
      if (typeof data.result !== "string" || !data.result.trim()) {
        throw new Error("Gemini returned no explanation.");
      }
      setPreview((current) =>
        current?.file._id === fileId
          ? { ...current, aiLoading: false, aiResult: data.result }
          : current
      );
    } catch (explainError) {
      setPreview((current) =>
        current?.file._id === fileId
          ? {
              ...current,
              aiLoading: false,
              aiError: explainError.message || "Unable to explain this code.",
            }
          : current
      );
    }
  }

  async function handleDownload(file) {
    const fileUrl = `${API_URL}${file.url}`;
    try {
      const response = await fetch(fileUrl);
      if (!response.ok) throw new Error("Download failed");
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = file.originalName || file.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(fileUrl, "_blank", "noopener,noreferrer");
    }
  }

  async function handleDelete(file) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${file.originalName}"?`
    );

    if (!confirmed) return;

    setError(null);
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/projects/${selectedProject._id}/files/${file._id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("collabsphereToken")}`,
          },
        }
      );

      const data = await parseJsonResponse(response);

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete file.");
      }

      setMessage(`Deleted "${file.originalName}".`);
      await fetchFiles();
    } catch (err) {
      console.error("Delete file error:", err);
      setError(err.message || "Unable to delete file.");
    }
  }

  if (!selectedProject?._id) {
    return (
      <div className="file-storage-page">
        <div className="workspace-empty-state">
          <div className="empty-state-icon">▣</div>
          <h2>No project selected</h2>
          <p>Select a project from your workspace to manage its files.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="file-storage-page">
      <header className="file-storage-header">
        <p className="section-eyebrow">PROJECT ASSETS</p>
        <h1>
          <svg
            className="cloud-upload-icon"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          {selectedProject.name} — File Storage
        </h1>
        <p>Store code files, design assets, and documents securely.</p>
      </header>

      <div
        className={`file-dropzone ${isDragging ? "dragging" : ""} ${uploading ? "uploading" : ""}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !uploading && fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !uploading) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
      >
        <div className="dropzone-icon">⬆</div>
        <div className="dropzone-text">
          <strong>
            {uploading
              ? "Uploading file..."
              : isDragging
                ? "Drop file to upload"
                : "Drag and drop a file here, or click to browse"}
          </strong>
          <span>
            Supports code, images, PDFs, and office documents up to 10 MB
          </span>
        </div>
      </div>

      <div className="file-toolbar">
        <div className="filter-tabs">
          {[
            { id: "all", label: "All" },
            { id: "code", label: "Code" },
            { id: "image", label: "Images" },
            { id: "document", label: "Docs" },
            { id: "other", label: "Other" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`filter-tab ${selectedFilter === tab.id ? "active" : ""}`}
              onClick={() => setSelectedFilter(tab.id)}
            >
              {tab.label}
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
            placeholder="Search files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            disabled={uploading}
          />
        </div>

        <button
          type="button"
          className="upload-btn"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
        >
          {uploading ? "Uploading..." : "+ Upload File"}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          id="file-input"
          accept=".js,.jsx,.ts,.tsx,.py,.java,.go,.c,.cpp,.h,.css,.html,.md,.json,.xml,.txt,.csv,.rtf,.pdf,.doc,.docx,.odt,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.gif,.webp,.svg"
          style={{ display: "none" }}
          onChange={handleFileChange}
        />
      </div>

      {error && <div className="error-state" role="alert">{error}</div>}
      {message && <div className="success-state" role="status">{message}</div>}

      <section className="files-section">
        {loading ? (
          <div className="loading-state">Loading files...</div>
        ) : filteredFiles.length === 0 ? (
          <div className="workspace-empty-state">
            <div className="empty-state-icon">
              {selectedFilter === "code"
                ? "⌘"
                : selectedFilter === "image"
                  ? "🖼️"
                  : selectedFilter === "document"
                    ? "📄"
                    : "📦"}
            </div>
            <h3>No files found</h3>
            <p>
              {files.length === 0
                ? "Upload your first file to this project using the button or dropzone above."
                : "No files match your current search or filter."}
            </p>
          </div>
        ) : (
          <div className="files-grid">
            {filteredFiles.map((file) => (
              <div key={file._id} className="file-card">
                <div className={`file-icon ${file.type}`}>
                  {file.type === "code"
                    ? "</>"
                    : file.type === "image"
                      ? "🖼️"
                      : file.type === "document"
                        ? "📄"
                        : "📦"}
                </div>
                <div className="file-info">
                  <div className="file-name" title={file.originalName}>
                    {file.originalName}
                  </div>
                  <div className="file-meta">
                    <span className="file-type">{file.type}</span>
                    <span>{formatFileSize(file.size)}</span>
                  </div>
                  {file.createdAt && (
                    <div className="file-date">
                      Uploaded {new Date(file.createdAt).toLocaleDateString()}
                    </div>
                  )}
                </div>
                <div className="file-actions">
                  <button
                    type="button"
                    className="view-btn"
                    onClick={() => handlePreview(file)}
                    title="View file"
                    aria-label={`View ${file.originalName}`}
                  >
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
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="view-btn"
                    onClick={() => handleDownload(file)}
                    title="Download file"
                    aria-label={`Download ${file.originalName}`}
                  >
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
                      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="delete-btn"
                    onClick={() => handleDelete(file)}
                    title="Delete file"
                    aria-label={`Delete ${file.originalName}`}
                  >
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
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                      <path d="M10 11v6" />
                      <path d="M14 11v6" />
                      <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {preview && (
        <div
          className="file-preview-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPreview(null);
          }}
        >
          <section
            className="file-preview-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="file-preview-title"
          >
            <header className="file-preview-header">
              <h2 id="file-preview-title">{preview.file.originalName}</h2>
              <button type="button" onClick={() => setPreview(null)}>
                Close
              </button>
            </header>

            {preview.kind === "image" ? (
              <div className="file-image-preview">
                <img
                  src={`${API_URL}${preview.file.url}`}
                  alt={preview.file.originalName}
                />
              </div>
            ) : preview.kind === "pdf" ? (
              <iframe
                className="file-pdf-preview"
                src={`${API_URL}${preview.file.url}`}
                title={`PDF preview: ${preview.file.originalName}`}
              >
                <p>Your browser does not support embedded PDF previews.</p>
              </iframe>
            ) : preview.loading ? (
              <p className="loading-state">Loading preview...</p>
            ) : preview.error ? (
              <p className="error-state" role="alert">{preview.error}</p>
            ) : (
              <>
                <pre className="file-text-preview">{preview.content}</pre>
                {SOURCE_CODE_EXTENSIONS.has(
                  getFileExtension(preview.file.originalName || preview.file.filename)
                ) && (
                  <div className="file-ai-actions">
                    <button
                      type="button"
                      className="edit-project-btn"
                      onClick={explainPreviewCode}
                      disabled={preview.aiLoading}
                    >
                      {preview.aiLoading ? "Explaining..." : "Explain This Code"}
                    </button>
                    {preview.aiLoading && (
                      <p className="loading-state">Getting a response from Gemini...</p>
                    )}
                    {preview.aiError && (
                      <p className="error-state" role="alert">{preview.aiError}</p>
                    )}
                    {preview.aiResult && (
                      <div className="markdown-preview file-ai-result">
                        <ReactMarkdown>{preview.aiResult}</ReactMarkdown>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default FileStorage;
