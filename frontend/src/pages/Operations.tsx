import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bot,
  CalendarDays,
  CheckCircle2,
  Download,
  FileCheck2,
  FileText,
  LockKeyhole,
  Search,
  Shield,
  UploadCloud,
  Users,
  Zap,
  ArrowUpRight,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  Save,
    FileSpreadsheet,
  File,
} from "lucide-react";
import { toast } from "sonner";
import {
  PageHeading,
  Button,
  StatCard,
  Status,
} from "../components/ui/Primitives";
import { auditEvents } from "../data/mockData";
import { fraudService, type ApiFraud, type FraudStatus } from "../services/fraudService";
import { documentService, type ApiDocument } from "../services/documentService";
import {
  userService,
  type OrganizationMember,
  type MemberRole,
  type MemberStatus,
} from "../services/userService";
import { organizationService } from "../services/organizationService";
import { reportService } from "../services/reportService";



function Documents() {
  const [documents, setDocuments] = useState<ApiDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [category, setCategory] = useState("other");
  const [description, setDescription] = useState("");
  const [editingDocument, setEditingDocument] = useState<ApiDocument | null>(null);
  const [editCategory, setEditCategory] = useState("other");
  const [editDescription, setEditDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const categories = [
    "policy",
    "compliance",
    "audit",
    "risk",
    "contract",
    "other",
  ];

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const result = await documentService.list();
      setDocuments(result);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load documents"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDocuments();
  }, []);

  const handleFileChange = (file: File | null) => {
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const allowedExtensions = [".pdf", ".docx", ".xlsx"];
    const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();

    if (!allowedExtensions.includes(extension)) {
      toast.error("Only PDF, DOCX and XLSX files are allowed.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Maximum file size is 10 MB.");
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("Please select a document first.");
      return;
    }

    try {
      setUploading(true);

      await documentService.upload(
        selectedFile,
        category,
        description
      );

      toast.success("Document uploaded successfully.");

      setSelectedFile(null);
      setCategory("other");
      setDescription("");

      const input = document.getElementById(
        "document-upload-input"
      ) as HTMLInputElement | null;

      if (input) input.value = "";

      await loadDocuments();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Document upload failed"
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (document: ApiDocument) => {
    try {
      const blob = await documentService.download(document._id);
      const url = window.URL.createObjectURL(blob);
      const link = window.document.createElement("a");

      link.href = url;
      link.download = document.originalName;
      window.document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
      toast.success("Document downloaded.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Download failed"
      );
    }
  };

  const handleEdit = (document: ApiDocument) => {
    setEditingDocument(document);
    setEditCategory(document.category);
    setEditDescription(document.description || "");
  };

  const handleSaveEdit = async () => {
    if (!editingDocument) return;

    try {
      setSaving(true);

      await documentService.update(editingDocument._id, {
        category: editCategory,
        description: editDescription,
      });

      toast.success("Document updated successfully.");
      setEditingDocument(null);
      await loadDocuments();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update document"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (document: ApiDocument) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${document.originalName}"?`
    );

    if (!confirmed) return;

    try {
      await documentService.delete(document._id);

      setDocuments((current) =>
        current.filter((item) => item._id !== document._id)
      );

      toast.success("Document deleted successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to delete document"
      );
    }
  };

  const filteredDocuments = documents.filter((document) => {
    const matchesSearch = document.originalName
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      !categoryFilter || document.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const formatSize = (size: number) => {
    if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(1)} KB`;
    }

    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  };

  const getFileIcon = (name: string) => {
    const extension = name.split(".").pop()?.toLowerCase();

    if (extension === "xlsx") return <FileSpreadsheet size={18} />;
    return <FileText size={18} />;
  };

  return (
    <>
      <PageHeading
        eyebrow="DOCUMENT MANAGEMENT"
        title="Document hub"
        description="Upload, organize, review and manage your organization's documents."
        action={
          <Button
            variant="secondary"
            onClick={() => void loadDocuments()}
          >
            <RefreshCw size={15} /> Refresh
          </Button>
        }
      />

      <div className="stats-grid compact-stats">
<StatCard
  label="Total documents"
  value={String(documents.length)}
  change="Live records"
  icon={FileText}
  tone="violet"
  sub="organization documents"
/>
<StatCard
  label="Policies"
  value={String(documents.filter((d) => d.category === "policy").length)}
  change="Organization"
  icon={Shield}
  tone="blue"
  sub="policy documents"
/>
<StatCard
  label="Audit evidence"
  value={String(documents.filter((d) => d.category === "audit").length)}
  change="Organization"
  icon={FileCheck2}
  tone="orange"
  sub="audit documents"
/>
<StatCard
  label="Other documents"
  value={String(documents.filter((d) => d.category === "other").length)}
  change="Organization"
  icon={File}
  tone="green"
  sub="other categories"
/>
      </div>

      <section className="panel page-panel">
        <div className="panel-head">
          <div>
            <h3>Upload document</h3>
            <p>PDF, DOCX and XLSX files · Maximum size 10 MB</p>
          </div>
        </div>

        <div className="form-grid">
          <label className="form-label">
            Select document
            <input
              id="document-upload-input"
              type="file"
              accept=".pdf,.docx,.xlsx"
              onChange={(event) =>
                handleFileChange(event.target.files?.[0] || null)
              }
            />
          </label>

          <label className="form-label">
            Category
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item.charAt(0).toUpperCase() + item.slice(1)}
                </option>
              ))}
            </select>
          </label>

          <label className="form-label">
            Description
            <input
              value={description}
              maxLength={1000}
              placeholder="Enter document description"
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>
        </div>

        {selectedFile && (
          <p className="muted">
            Selected: {selectedFile.name} ({formatSize(selectedFile.size)})
          </p>
        )}

        <div className="settings-footer">
          <Button
            onClick={() => void handleUpload()}
            disabled={uploading || !selectedFile}
          >
            <UploadCloud size={16} />
            {uploading ? "Uploading..." : "Upload document"}
          </Button>
        </div>
      </section>

      <section className="panel page-panel">
        <div className="panel-head">
          <div>
            <h3>Organization documents</h3>
            <p>Live documents retrieved from your backend</p>
          </div>

          <div className="toolbar">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search documents"
            />

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="">All categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item.charAt(0).toUpperCase() + item.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Loading documents...</div>
        ) : filteredDocuments.length === 0 ? (
          <div className="empty-state">
            No documents found for this organization.
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>DOCUMENT</th>
                  <th>CATEGORY</th>
                  <th>UPLOADED BY</th>
                  <th>SIZE</th>
                  <th>DATE</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {filteredDocuments.map((document) => (
                  <tr key={document._id}>
                    <td>
                      <div className="row">
                        {getFileIcon(document.originalName)}
                        <div>
                          <strong>{document.originalName}</strong>
                          <div className="muted">
                            {document.description || "No description"}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td>{document.category}</td>

                    <td>
                      {document.uploadedBy?.name ||
                        document.uploadedBy?.email ||
                        "—"}
                    </td>

                    <td>{formatSize(document.size)}</td>

                    <td>
                      {new Date(document.createdAt).toLocaleDateString()}
                    </td>

                    <td>
                      <Status
                        status={
                          document.status === "processed"
                            ? "Mitigated"
                            : document.status === "failed"
                              ? "Open"
                              : "In progress"
                        }
                      />
                    </td>

                    <td>
                      <div className="toolbar">
                        <button
                          title="Download"
                          onClick={() => void handleDownload(document)}
                        >
                          <Download size={16} />
                        </button>

                        <button
                          title="Edit"
                          onClick={() => handleEdit(document)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          title="Delete"
                          onClick={() => void handleDelete(document)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editingDocument && (
        <div className="modal-overlay">
          <section className="panel modal-content">
            <div className="panel-head">
              <div>
                <h3>Edit document</h3>
                <p>{editingDocument.originalName}</p>
              </div>

              <button onClick={() => setEditingDocument(null)}>
                <X size={18} />
              </button>
            </div>

            <label className="form-label">
              Category
              <select
                value={editCategory}
                onChange={(event) => setEditCategory(event.target.value)}
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item.charAt(0).toUpperCase() + item.slice(1)}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-label">
              Description
              <textarea
                value={editDescription}
                maxLength={1000}
                rows={4}
                onChange={(event) => setEditDescription(event.target.value)}
              />
            </label>

            <div className="settings-footer">
              <Button
                variant="secondary"
                onClick={() => setEditingDocument(null)}
              >
                Cancel
              </Button>

              <Button
                onClick={() => void handleSaveEdit()}
                disabled={saving}
              >
                <Save size={15} />
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function Assistant() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello Sagar. I can help you investigate risk exposure, review compliance controls and explore insights from company documents. What would you like to investigate?",
    },
  ]);
  const [value, setValue] = useState("");
  const send = () => {
    if (!value.trim()) return;
    setMessages((m) => [
      ...m,
      { role: "user", text: value },
      {
        role: "assistant",
        text: "The AI service is not connected yet. Once the Node API and Python RAG service are configured, I will answer using organization-approved evidence and return source references.",
      },
    ]);
    setValue("");
  };
  return (
    <>
      <PageHeading
        eyebrow="AI INTELLIGENCE"
        title="AI risk assistant"
        description="Ask questions about enterprise risk, policies and regulatory obligations."
        action={
          <Button
            variant="secondary"
            onClick={() =>
              setMessages([
                {
                  role: "assistant",
                  text: "New conversation started. What would you like to explore?",
                },
              ])
            }
          >
            ＋ New conversation
          </Button>
        }
      />
      <div className="assistant-layout">
        <aside className="panel assistant-side">
          <b>Suggested prompts</b>
          <p className="muted">Try asking</p>
          {[
            "Summarize our top 5 enterprise risks",
            "What are our biggest GDPR gaps?",
            "Explain the third-party data exposure risk",
            "Recommend actions for ISO 27001 gaps",
          ].map((p) => (
            <button
              className="prompt-suggestion"
              key={p}
              onClick={() => setValue(p)}
            >
              <Zap size={14} />
              {p}
              <ArrowUpRight size={13} />
            </button>
          ))}
          <div className="assistant-note">
            <LockKeyhole size={16} />
            <div>
              <b>Organization-scoped responses</b>
              <p>Answers should be grounded in approved evidence.</p>
            </div>
          </div>
        </aside>
        <section className="panel chat-panel">
          <div className="chat-head">
            <div className="ai-avatar">
              <Bot size={19} />
            </div>
            <div>
              <b>ERCIP Intelligence</b>
              <span>
                <i className="status-dot" /> Assistant · Demo mode
              </span>
            </div>
          </div>
          <div className="chat-messages">
            {messages.map((m, i) => (
              <div className={`message ${m.role}`} key={i}>
                <div className="message-avatar">
                  {m.role === "assistant" ? <Bot size={14} /> : <span>SC</span>}
                </div>
                <div className="message-bubble">
                  <small>
                    {m.role === "assistant" ? "ERCIP Assistant" : "You"}
                  </small>
                  <p>{m.text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="chat-composer">
            <div className="composer-input">
              <input
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder="Ask about risks, controls, policies..."
              />
              <button onClick={send}>
                <ArrowUpRight size={18} />
              </button>
            </div>
            <span>
              Verify important compliance decisions against official sources.
            </span>
          </div>
        </section>
      </div>
    </>
  );
}
function Fraud() {
  const [frauds, setFrauds] = useState<ApiFraud[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");

  const loadFrauds = async () => {
    try {
      setLoading(true);
      const result = await fraudService.list({
        status: statusFilter as FraudStatus | "",
        search: search.trim() || undefined,
        page: 1,
        limit: 50,
      });
      setFrauds(result.frauds || []);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load fraud reports",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFrauds();
  }, [statusFilter]);

  const handleStatusChange = async (fraudId: string, status: FraudStatus) => {
    try {
      setUpdatingId(fraudId);
      const updated = await fraudService.update(fraudId, { status });
      setFrauds((current) =>
        current.map((item) => item._id === fraudId ? updated : item),
      );
      toast.success("Fraud report status updated.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update fraud report",
      );
    } finally {
      setUpdatingId("");
    }
  };

  const criticalCount = frauds.filter(
    (item) => item.severity === "critical" || item.severity === "high",
  ).length;
  const openCount = frauds.filter(
    (item) => item.status === "reported" || item.status === "investigating",
  ).length;

  return (
    <>
      <PageHeading
        eyebrow="TRANSACTION INTELLIGENCE"
        title="Fraud & anomaly monitoring"
        description="Review reported fraud incidents and update investigation status."
        action={
          <Button variant="secondary" onClick={() => void loadFrauds()}>
            <Zap size={16} /> Refresh reports
          </Button>
        }
      />
      <div className="stats-grid compact-stats">
        <StatCard
          label="Fraud reports"
          value={String(frauds.length)}
          change="Live"
          icon={Activity}
          tone="blue"
          sub="records in current result"
        />
        <StatCard
          label="Open investigations"
          value={String(openCount)}
          change="Current"
          icon={AlertTriangle}
          tone="orange"
          sub="reported or investigating"
        />
        <StatCard
          label="High / critical"
          value={String(criticalCount)}
          change="Review"
          icon={Shield}
          tone="red"
          sub="requires attention"
        />
        <StatCard
          label="Resolved"
          value={String(frauds.filter((item) => item.status === "resolved").length)}
          change="Current"
          icon={Zap}
          tone="green"
          sub="in current result"
        />
      </div>
      <section className="panel page-panel">
        <div className="panel-head">
          <div>
            <h3>Fraud reports</h3>
            <p>Live records loaded from your organization's fraud API</p>
          </div>
          <div className="toolbar">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void loadFrauds();
              }}
              placeholder="Search reports"
              aria-label="Search fraud reports"
            />
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by status"
            >
              <option value="">All statuses</option>
              <option value="reported">Reported</option>
              <option value="investigating">Investigating</option>
              <option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option>
            </select>
            <Button variant="secondary" onClick={() => void loadFrauds()}>
              <Search size={14} /> Search
            </Button>
          </div>
        </div>
        {loading ? (
          <p className="empty-state">Loading fraud reports...</p>
        ) : frauds.length === 0 ? (
          <p className="empty-state">No fraud reports found for this organization.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>REPORT</th>
                  <th>CATEGORY</th>
                  <th>SEVERITY</th>
                  <th>REPORTED BY</th>
                  <th>CREATED</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {frauds.map((fraud) => (
                  <tr key={fraud._id}>
                    <td>
                      <strong>{fraud.title}</strong>
                      <div className="muted">{fraud.description}</div>
                    </td>
                    <td>{fraud.category}</td>
                    <td>
                      <span className={`score-pill ${
                        fraud.severity === "critical" ? "red" :
                        fraud.severity === "high" ? "orange" : "blue"
                      }`}>
                        {fraud.severity}
                      </span>
                    </td>
                    <td>{fraud.reportedBy?.name || fraud.reportedBy?.email || "—"}</td>
                    <td>{new Date(fraud.createdAt).toLocaleDateString()}</td>
                    <td>
                      <select
                        value={fraud.status}
                        disabled={updatingId === fraud._id}
                        onChange={(event) =>
                          void handleStatusChange(
                            fraud._id,
                            event.target.value as FraudStatus,
                          )
                        }
                        aria-label={`Update status for ${fraud.title}`}
                      >
                        <option value="reported">Reported</option>
                        <option value="investigating">Investigating</option>
                        <option value="resolved">Resolved</option>
                        <option value="dismissed">Dismissed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <div className="notice-box">
        <Shield size={16} /> A fraud report is an allegation requiring authorized
        investigation; status changes do not establish that fraud occurred.
      </div>
    </>
  );
}

function Reports() {
  const [analytics, setAnalytics] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const loadReports = async () => {
    try {
      setLoading(true);
      setError("");

      const results = await Promise.allSettled([
        reportService.overview(),
        reportService.risks(),
        reportService.compliance(),
        reportService.audits(),
        reportService.findings(),
        reportService.monthlyRisks(),
        reportService.monthlyAudits(),
        reportService.monthlyFindings(),
        reportService.monthlyCompliance(),
        reportService.assessmentCompliance(),
      ]);

      const keys = [
        "Overview",
        "Risk Analytics",
        "Compliance Analytics",
        "Audit Analytics",
        "Finding Analytics",
        "Monthly Risk Trends",
        "Monthly Audit Trends",
        "Monthly Finding Trends",
        "Monthly Compliance Trends",
        "Assessment Compliance",
      ];

      const loaded: Record<string, unknown> = {};
      const failed: string[] = [];

      results.forEach((result, index) => {
        if (result.status === "fulfilled") {
          loaded[keys[index]] = result.value;
        } else {
          failed.push(keys[index]);
        }
      });

      setAnalytics(loaded);

      if (failed.length > 0) {
        setError(`Unable to load: ${failed.join(", ")}`);
      }

      if (Object.keys(loaded).length === 0) {
        throw new Error("Unable to load report analytics.");
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to load reports";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadReports();
  }, []);

  const exportReport = async (
    type:
      | "risks"
      | "compliance"
      | "audits"
      | "findings"
      | "assessments"
      | "pdf",
  ) => {
    try {
      setExporting(type);

      const blob = await reportService.exportReport(type, {
        from: from || undefined,
        to: to || undefined,
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `compliance-${type}-report.${type === "pdf" ? "pdf" : "csv"}`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      toast.success(`${type.toUpperCase()} report downloaded successfully.`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to export report",
      );
    } finally {
      setExporting("");
    }
  };

  const reports = [
    {
      title: "Enterprise Risk Overview",
      description: "Risk exposure, severity and mitigation status.",
      type: "risks" as const,
      format: "CSV",
    },
    {
      title: "Regulatory Compliance Summary",
      description: "Compliance records and framework progress.",
      type: "compliance" as const,
      format: "CSV",
    },
    {
      title: "Audit Management Report",
      description: "Audit records, scope and current status.",
      type: "audits" as const,
      format: "CSV",
    },
    {
      title: "Audit Findings Report",
      description: "Finding severity, corrective actions and due dates.",
      type: "findings" as const,
      format: "CSV",
    },
    {
      title: "Compliance Assessment Report",
      description: "Assessment results, remarks and recommendations.",
      type: "assessments" as const,
      format: "CSV",
    },
    {
      title: "Complete Organization Report",
      description: "Combined risk, compliance, audit and assessment data.",
      type: "pdf" as const,
      format: "PDF",
    },
  ];

  return (
    <>
      <PageHeading
        eyebrow="ANALYTICS & EXPORTS"
        title="Reports & insights"
        description="Live organization analytics and downloadable reports."
        action={
          <Button variant="secondary" onClick={() => void loadReports()}>
            <RefreshCw size={15} /> Refresh analytics
          </Button>
        }
      />

      <section className="panel page-panel">
        <div className="panel-head">
          <div>
            <h3>Report date range</h3>
            <p>Choose an optional date range for exported reports.</p>
          </div>
          <div className="toolbar">
            <input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(event) => setFrom(event.target.value)}
              aria-label="From date"
            />
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(event) => setTo(event.target.value)}
              aria-label="To date"
            />
            <Button
              variant="secondary"
              onClick={() => {
                setFrom("");
                setTo("");
              }}
            >
              Clear dates
            </Button>
          </div>
        </div>
      </section>

      <section className="panel page-panel">
        <div className="panel-head">
          <div>
            <h3>Available reports</h3>
            <p>Generate CSV and PDF reports using live backend data.</p>
          </div>
        </div>

        <div className="report-grid">
          {reports.map((report) => (
            <div className="panel report-card" key={report.type}>
              <div className="report-icon">
                <FileCheck2 size={21} />
              </div>

              <span className="report-type">{report.format} REPORT</span>

              <h3>{report.title}</h3>
              <p>{report.description}</p>

              <div className="report-card-footer">
                <span>Live data</span>
                <button
                  disabled={exporting !== ""}
                  onClick={() => void exportReport(report.type)}
                >
                  <Download size={14} />
                  {exporting === report.type ? "Exporting..." : "Download"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel page-panel">
        <div className="panel-head">
          <div>
            <h3>Live analytics</h3>
            <p>Data returned by your organization's reporting APIs.</p>
          </div>
          <span className="report-type">
            {Object.keys(analytics).length} / 10 LOADED
          </span>
        </div>

        {loading ? (
          <p className="empty-state">Loading live report analytics...</p>
        ) : (
          <>
            {error && (
              <div className="notice-box">
                {error}
              </div>
            )}

            {Object.keys(analytics).length === 0 ? (
              <p className="empty-state">No analytics data available.</p>
            ) : (
              <div className="report-grid">
                {Object.entries(analytics).map(([name, value]) => (
                  <div className="panel report-card" key={name}>
                    <h3>{name}</h3>
                    <pre
                      style={{
                        whiteSpace: "pre-wrap",
                        overflowX: "auto",
                        maxHeight: 280,
                        fontSize: 12,
                      }}
                    >
                      {JSON.stringify(value, null, 2)}
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}

function Audit() {
  return (
    <>
      <PageHeading
        eyebrow="GOVERNANCE"
        title="Audit Management"
        description="A traceable record of important actions across your organization."
        action={
          <Button
            variant="secondary"
            onClick={() => toast.info("Connect audit export API.")}
          >
            <Download size={15} /> Export logs
          </Button>
        }
      />
      <div className="stats-grid compact-stats">
        <StatCard
          label="Events this month"
          value="2,841"
          change="12.2%"
          positive
          icon={Activity}
          tone="blue"
          sub="vs. last month"
        />
        <StatCard
          label="User actions"
          value="1,920"
          change="8.4%"
          positive
          icon={Users}
          tone="violet"
          sub="recorded events"
        />
        <StatCard
          label="Security events"
          value="18"
          change="2 new"
          positive={false}
          icon={LockKeyhole}
          tone="orange"
          sub="need review"
        />
        <StatCard
          label="Failed logins"
          value="07"
          change="3 fewer"
          positive
          icon={Shield}
          tone="green"
          sub="last 30 days"
        />
      </div>
      <section className="panel page-panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>TIMESTAMP</th>
                <th>ACTOR</th>
                <th>EVENT</th>
                <th>RESOURCE</th>
                <th>IP ADDRESS</th>
                <th>RESULT</th>
              </tr>
            </thead>
            <tbody>
              {auditEvents.map((r, i) => (
                <tr key={i}>
                  <td>{r.time}</td>
                  <td>{r.actor}</td>
                  <td>{r.event}</td>
                  <td>{r.resource}</td>
                  <td>{r.ip}</td>
                  <td>
                    <Status
                      status={r.result === "Success" ? "Mitigated" : "Open"}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
function UsersPage() {
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [adding, setAdding] = useState(false);

  const loadMembers = async () => {
    try {
      setLoading(true);
      const result = await userService.list();
      setMembers(result);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load members",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMembers();
  }, []);

  const addMember = async () => {
    const userId = window.prompt(
      "Enter the MongoDB User ID of an already registered user:",
    )?.trim();

    if (!userId) return;

    try {
      setAdding(true);
      await userService.add(userId, "employee");
      toast.success("Member added successfully.");
      await loadMembers();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to add member",
      );
    } finally {
      setAdding(false);
    }
  };

  const updateMember = async (
    member: OrganizationMember,
    changes: Partial<Pick<OrganizationMember, "role" | "status">>,
  ) => {
    try {
      setSavingId(member._id);
      await userService.update(member._id, changes);
      toast.success("Member updated successfully.");
      await loadMembers();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to update member",
      );
    } finally {
      setSavingId("");
    }
  };

  const removeMember = async (member: OrganizationMember) => {
    if (member.role === "owner") {
      toast.error("The organization owner cannot be removed.");
      return;
    }

    if (!window.confirm(`Remove ${member.user?.name || "this member"} from the organization?`)) {
      return;
    }

    try {
      setSavingId(member._id);
      await userService.remove(member._id);
      setMembers((current) =>
        current.filter((item) => item._id !== member._id),
      );
      toast.success("Member removed successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to remove member",
      );
    } finally {
      setSavingId("");
    }
  };

  const activeCount = members.filter((member) => member.status === "active").length;
  const adminCount = members.filter(
    (member) => member.role === "admin" || member.role === "owner",
  ).length;
  const suspendedCount = members.filter(
    (member) => member.status === "suspended",
  ).length;

  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE ADMINISTRATION"
        title="People & access"
        description="Manage registered organization members, roles and access status."
        action={
          <Button onClick={() => void addMember()}>
            <Users size={15} /> {adding ? "Adding..." : "Add existing user"}
          </Button>
        }
      />

      <div className="stats-grid compact-stats">
        <StatCard
          label="Workspace members"
          value={String(members.length)}
          change={`${activeCount} active`}
          positive
          icon={Users}
          tone="violet"
          sub="organization members"
        />
        <StatCard
          label="Administrators"
          value={String(adminCount)}
          change="Owner + admins"
          icon={Shield}
          tone="blue"
          sub="privileged access"
        />
        <StatCard
          label="Suspended members"
          value={String(suspendedCount)}
          change="Current status"
          positive={false}
          icon={LockKeyhole}
          tone="orange"
          sub="access disabled"
        />
        <StatCard
          label="Active access"
          value={`${members.length ? Math.round((activeCount / members.length) * 100) : 0}%`}
          change={`${activeCount}/${members.length} members`}
          positive
          icon={CheckCircle2}
          tone="green"
          sub="active membership"
        />
      </div>

      <section className="panel page-panel">
        <div className="panel-head">
          <div>
            <h3>Organization members</h3>
            <p>Data loaded from the organization members API</p>
          </div>
          <Button variant="secondary" onClick={() => void loadMembers()}>
            Refresh
          </Button>
        </div>

        {loading ? (
          <div className="empty-state">Loading organization members...</div>
        ) : members.length === 0 ? (
          <div className="empty-state">No members found for this organization.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>MEMBER</th>
                  <th>ROLE</th>
                  <th>STATUS</th>
                  <th>JOINED</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member._id}>
                    <td>
                      <b>{member.user?.name || "Unknown user"}</b>
                      <br />
                      <small>{member.user?.email || "No email available"}</small>
                    </td>
                    <td>
                      <select
                        value={member.role}
                        disabled={
                          savingId === member._id || member.role === "owner"
                        }
                        onChange={(event) =>
                          void updateMember(member, {
                            role: event.target.value as MemberRole,
                          })
                        }
                      >
                        <option value="employee">Employee</option>
                        <option value="manager">Manager</option>
                        <option value="admin">Admin</option>
                        {member.role === "owner" && (
                          <option value="owner">Owner</option>
                        )}
                      </select>
                    </td>
                    <td>
                      <select
                        value={member.status}
                        onChange={(event) =>
                          void updateMember(member, {
                            status: event.target.value as MemberStatus,
                          })
                        }
                      >
                        <option value="active">Active</option>
                        <option value="suspended">Suspended</option>
                      </select>
                    </td>
                    <td>
                      {member.createdAt
                        ? new Date(member.createdAt).toLocaleDateString()
                        : "—"}
                    </td>
                    <td>
                      <Button
                        variant="secondary"
                        onClick={() => void removeMember(member)}
                      >
                        Remove
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="rag-footnote">
          Adding a member requires the MongoDB User ID of an already registered
          account. This backend does not currently provide email invitations.
          Organization owners and administrator permissions are enforced by
          the backend.
        </div>
      </section>
    </>
  );
}

function Settings() {
  const organizationId = localStorage.getItem("ercp_organization_id") || "";
  const [tab, setTab] = useState("General");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    industry: "",
    website: "",
  });

  useEffect(() => {
    if (!organizationId) {
      setLoading(false);
      return;
    }

    organizationService
      .getSettings(organizationId)
      .then((organization) => {
        setForm({
          name: organization.name || "",
          industry: organization.industry || "",
          website: organization.website || "",
        });
      })
      .catch((error) => {
        toast.error(
          error instanceof Error
            ? error.message
            : "Unable to load settings"
        );
      })
      .finally(() => setLoading(false));
  }, [organizationId]);

  const save = async () => {
    if (!organizationId) {
      toast.error("Please select an organization first.");
      return;
    }

    setSaving(true);

    try {
      const organization =
        await organizationService.updateSettings(
          organizationId,
          form
        );

      setForm({
        name: organization.name,
        industry: organization.industry || "",
        website: organization.website || "",
      });

      toast.success("Organization settings saved successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save settings"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE CONFIGURATION"
        title="Settings"
        description="Manage organization profile and workspace configuration."
      />

      <div className="settings-layout">
        <div className="panel settings-nav">
          {["General", "Security", "Notifications", "Integrations", "Billing"].map(
            (item) => (
              <button
                key={item}
                className={tab === item ? "selected" : ""}
                onClick={() => setTab(item)}
              >
                {item}
              </button>
            )
          )}
        </div>

        <section className="panel settings-panel">
          <div className="panel-head">
            <div>
              <h3>{tab} settings</h3>
              <p>
                {tab === "General"
                  ? "These values are saved to your organization database."
                  : "This section does not have backend configuration yet."}
              </p>
            </div>
          </div>

          {tab === "General" ? (
            loading ? (
              <p>Loading organization settings...</p>
            ) : (
              <>
                <label className="form-label">
                  Organization name
                  <input
                    value={form.name}
                    onChange={(event) =>
                      setForm({ ...form, name: event.target.value })
                    }
                  />
                </label>

                <label className="form-label">
                  Industry
                  <input
                    value={form.industry}
                    onChange={(event) =>
                      setForm({ ...form, industry: event.target.value })
                    }
                  />
                </label>

                <label className="form-label">
                  Website
                  <input
                    value={form.website}
                    placeholder="https://example.com"
                    onChange={(event) =>
                      setForm({ ...form, website: event.target.value })
                    }
                  />
                </label>

                <div className="settings-footer">
                  <Button onClick={() => void save()} disabled={saving || loading}>
                    {saving ? "Saving..." : "Save changes"}
                  </Button>
                </div>
              </>
            )
          ) : (
            <div className="empty-state">
              {tab} settings are not connected to the backend yet.
            </div>
          )}
        </section>
      </div>
    </>
  );
}


export { Documents, Assistant, Fraud, Reports, Audit, UsersPage, Settings };
