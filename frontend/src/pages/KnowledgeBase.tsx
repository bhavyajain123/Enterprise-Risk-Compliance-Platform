import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  UploadCloud,
  Search,
  FileText,
  Trash2,
  Database,
  RefreshCw,
  Sparkles,
  Download,
} from "lucide-react";
import { toast } from "sonner";
import {
  knowledgeService,
  type KnowledgeDocument,
} from "../services/knowledgeService";

const formatSize = (bytes: number) => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

const formatStatus = (status: KnowledgeDocument["status"]) => {
  const labels: Record<KnowledgeDocument["status"], string> = {
    uploaded: "Uploaded",
    processing: "Processing",
    processed: "Processed",
    failed: "Failed",
  };
  return labels[status] || status;
};

export default function KnowledgeBase() {
  const [docs, setDocs] = useState<KnowledgeDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [busyDocumentId, setBusyDocumentId] = useState("");
  const [query, setQuery] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [asking, setAsking] = useState(false);
  const [ragResult, setRagResult] = useState<{
    answer: string;
    sources: {
      id: string;
      title: string;
      documentId: string;
      excerpt: string;
      score: number;
    }[];
  } | null>(null);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const documents = await knowledgeService.list();
      setDocs(documents);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load documents",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDocuments();
  }, []);

  async function upload(files: FileList | null) {
    if (!files?.length) return;

    const selectedFiles = Array.from(files);
    const unsupported = selectedFiles.filter((file) => {
      const extension = file.name.split(".").pop()?.toLowerCase();
      return !["pdf", "docx", "xlsx"].includes(extension || "");
    });

    if (unsupported.length) {
      toast.error("Backend currently accepts PDF, DOCX and XLSX files only.");
    }

    const supported = selectedFiles.filter((file) => {
      const extension = file.name.split(".").pop()?.toLowerCase();
      return ["pdf", "docx", "xlsx"].includes(extension || "");
    });

    if (!supported.length) {
      if (fileRef.current) fileRef.current.value = "";
      return;
    }

    setUploading(true);
    let uploadedCount = 0;

    for (const file of supported) {
      try {
        await knowledgeService.upload(file);
        uploadedCount += 1;
      } catch (error) {
        toast.error(
          `${file.name}: ${
            error instanceof Error ? error.message : "Upload failed"
          }`,
        );
      }
    }

    if (uploadedCount) {
      toast.success(`${uploadedCount} document(s) uploaded successfully.`);
      await loadDocuments();
    }

    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function askKnowledgeBase() {
    if (query.trim().length < 3) {
      toast.error("Enter at least 3 characters.");
      return;
    }

    try {
      setAsking(true);
      setRagResult(null);

      const result = await knowledgeService.query(query.trim());

      setRagResult(result);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to query the knowledge base"
      );
    } finally {
      setAsking(false);
    }
  }

  async function remove(document: KnowledgeDocument) {
    const confirmed = window.confirm(
      `Delete "${document.originalName}"? This also removes the stored file.`,
    );
    if (!confirmed) return;

    try {
      setBusyDocumentId(document._id);
      await knowledgeService.remove(document._id);
      setDocs((current) =>
        current.filter((item) => item._id !== document._id),
      );
      toast.success("Document deleted successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to delete document",
      );
    } finally {
      setBusyDocumentId("");
    }
  }
async function download(document: KnowledgeDocument) {
  try {
    setBusyDocumentId(document._id);

    const blob = await knowledgeService.download(document._id);

    const url = window.URL.createObjectURL(blob);
    const link = window.document.createElement("a");

    link.href = url;
    link.download = document.originalName;

    window.document.body.appendChild(link);
    link.click();

    link.remove();
    window.URL.revokeObjectURL(url);

    toast.success("Document downloaded successfully.");
  } catch (error) {
    toast.error(
      error instanceof Error
        ? error.message
        : "Unable to download document"
    );
  } finally {
    setBusyDocumentId("");
  }
}
  const totalSize = docs.reduce((total, document) => total + document.size, 0);
  const processedCount = docs.filter(
    (document) => document.status === "processed",
  ).length;

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">DOCUMENT LIBRARY</div>
          <h1>Knowledge base & RAG</h1>
          <p>
Manage your organization's documents, search indexed content,
and get AI-powered answers with source references.
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
        >
          <UploadCloud size={15} /> {uploading ? "Uploading..." : "Upload documents"}
        </button>
        <input
          ref={fileRef}
          type="file"
          multiple
          hidden
          accept=".pdf,.docx,.xlsx"
          onChange={(event) => void upload(event.target.files)}
        />
      </div>

      <div className="rag-stats">
        <div className="panel rag-stat">
          <Database size={18} />
          <div>
            <b>{docs.length}</b>
            <small>Stored documents</small>
          </div>
        </div>
        <div className="panel rag-stat">
          <BookOpen size={18} />
          <div>
            <b>{processedCount}</b>
            <small>Marked as processed</small>
          </div>
        </div>
        <div className="panel rag-stat">
          <FileText size={18} />
          <div>
            <b>{formatSize(totalSize)}</b>
            <small>Total stored size</small>
          </div>
        </div>
      </div>

      <div className="rag-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <b>Evidence library</b>
              <small>Documents stored for this organization</small>
            </div>
            <button
              className="icon-btn"
              onClick={() => void loadDocuments()}
              disabled={loading}
              aria-label="Refresh documents"
            >
              <RefreshCw size={15} />
            </button>
          </div>

          <div className="document-list">
            {loading ? (
              <div className="rag-empty">Loading documents...</div>
            ) : docs.length === 0 ? (
              <div className="rag-empty">
                <BookOpen size={26} />
                <b>No documents uploaded yet</b>
                <span>Upload a PDF, DOCX or XLSX file to get started.</span>
              </div>
            ) : (
              docs.map((document) => (
                <article className="document-row" key={document._id}>
                  <div className="doc-icon">
                    <FileText size={18} />
                  </div>
                  <div className="doc-meta">
                    <b>{document.originalName}</b>
                    <small>
                      {document.category.toUpperCase()} ·{" "}
                      {formatSize(document.size)} ·{" "}
                      {new Date(document.createdAt).toLocaleDateString()}
                    </small>
                  </div>
                  <span
                    className={`doc-status ${document.status.toLowerCase()}`}
                  >
                    {formatStatus(document.status)}
                  </span>
                  <button
                    className="icon-btn"
                    onClick={() => void download(document)}
                    disabled={busyDocumentId === document._id}
                    title="Download document"
                    aria-label={`Download ${document.originalName}`}
                  >
                    <Download size={15} />
                  </button>
                  <button
                    className="icon-btn"
                    onClick={() => void remove(document)}
                    disabled={busyDocumentId === document._id}
                    title="Delete document"
                    aria-label={`Delete ${document.originalName}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </article>
              ))
            )}
          </div>

          <div className="rag-footnote">
            Backend upload currently supports PDF, DOCX and XLSX files up to
            10 MB. Upload, listing, download and delete use the existing
            organization document APIs.
          </div>
        </section>

<section className="panel rag-query">
  <div className="panel-head">
    <div>
      <b>Ask your knowledge base</b>
      <small>Search indexed documents using AI</small>
    </div>
    <Sparkles size={18} />
  </div>

  <div className="rag-search">
    <Search size={16} />
    <input
      value={query}
      onChange={(event) => setQuery(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !asking) {
          void askKnowledgeBase();
        }
      }}
      placeholder="Ask a question about your documents..."
      disabled={asking}
    />
    <button
      className="btn btn-primary"
      onClick={() => void askKnowledgeBase()}
      disabled={asking || query.trim().length < 3}
    >
      {asking ? "Searching..." : "Ask"}
    </button>
  </div>

  {asking ? (
    <div className="rag-empty">
      <RefreshCw size={22} />
      <span>Searching your organization's indexed documents...</span>
    </div>
  ) : ragResult ? (
    <div className="rag-answer">
      <div className="panel">
        <b>AI Answer</b>
        <p style={{ whiteSpace: "pre-wrap" }}>
          {ragResult.answer}
        </p>
      </div>

      <div className="panel">
        <b>Source documents ({ragResult.sources.length})</b>

        {ragResult.sources.length ? (
          ragResult.sources.map((source) => (
            <article className="document-row" key={source.id}>
              <div className="doc-icon">
                <FileText size={16} />
              </div>

              <div className="doc-meta">
                <b>{source.title}</b>
                <small>{source.excerpt}</small>
                <small>
                  Relevance: {(source.score * 100).toFixed(1)}%
                </small>
              </div>
            </article>
          ))
        ) : (
          <p>No matching sources found.</p>
        )}
      </div>
    </div>
  ) : (
    <div className="rag-empty">
      <Sparkles size={26} />
      <b>Ask questions about your evidence</b>
      <span>
        Upload and index a PDF or DOCX document, then ask a question.
      </span>
    </div>
  )}
</section>
      </div>
    </div>
  );
}
