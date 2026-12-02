
import { useEffect, useState, type FormEvent } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  Trash2,
  ClipboardList,
   AlertTriangle,
  CalendarDays,
  X,
Paperclip,
Download,
FileText,
Clock,
} from "lucide-react";
import {toast} from "sonner";
import {documentService, type ApiDocument} from "../services/documentService";
import {
  auditService,
  type ApiAudit,
  type ApiAuditFinding,
  type FindingPayload,
  type FindingSeverity,
  type FindingStatus,
} from "../services/auditService";

const severityOptions: FindingSeverity[] =[
  "low",
  "medium",
  "high",
  "critical",
];

const statusOptions: FindingStatus[] =[
  "open",
  "in-progress",
  "resolved",
  "closed",
];

interface FindingHistoryEvent {
  _id: string;
  action: string;
  module: string;
  description: string;
  sequence: number;
  previousHash: string;
  currentHash: string;
  createdAt: string;
  user?: { name?: string; email?: string; role?: string } | null;
  changes?: {
    after?: { eventType?: string; documentId?: string; documentName?: string } | null;
  };
}

const initialForm: FindingPayload = {
  audit: "",
  title: "",
  description: "",
  severity: "medium",
  evidence: "",
  correctiveAction: "",
  assignedTo: "",
  dueDate: "",
};

const formatDate = (date: string) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getAuditName = (audit: ApiAuditFinding["audit"]) => {
  if (typeof audit === "object" && audit !== null) {
    return audit.title;
  }

  return "Audit";
};

const getAuditId = (audit: ApiAuditFinding["audit"]) => {
  if (typeof audit === "object" && audit !== null) {
    return audit._id;
  }

  return audit;
};

const severityColor: Record<FindingSeverity, string> = {
  low: "#16a34a",
  medium: "#d97706",
  high: "#ea580c",
  critical: "#dc2626",
};

const statusColor: Record<FindingStatus, string> = {
  open: "#dc2626",
  "in-progress": "#d97706",
  resolved: "#16a34a",
  closed: "#64748b",
};

const styles = {
  panel: {
    background: "#111c30",
    border: "1px solid #26354d",
    borderRadius: "12px",
    padding: "22px",
    marginTop: "24px",
  } as React.CSSProperties,

  input: {
    width: "100%",
    padding: "11px 12px",
    borderRadius: "8px",
    border: "1px solid #34445f",
    background: "#111c30",
    color: "#e2e8f0",
    outline: "none",
    boxSizing: "border-box" as const,
  },

  label: {
    display: "block",
    marginBottom: "7px",
    fontSize: "13px",
    color: "#aabbd4",
  } as React.CSSProperties,

  button: {
    padding: "10px 15px",
    borderRadius: "8px",
    border: "1px solid #34445f",
    background: "#1d2a43",
    color: "#e2e8f0",
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    gap: "7px",
  } as React.CSSProperties,
};

function AuditFindings() {
  const [findings, setFindings] = useState<ApiAuditFinding[]>([]);
  const [audits, setAudits] = useState<ApiAudit[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
const [showEvidenceModal, setShowEvidenceModal] = useState(false);
const [evidenceFinding, setEvidenceFinding] =
  useState<ApiAuditFinding | null>(null);

const [documents, setDocuments] = useState<ApiDocument[]>([]);
const [selectedDocuments, setSelectedDocuments] = useState<string[]>([]);
const [evidenceLoading, setEvidenceLoading] = useState(false);
const [evidenceSaving, setEvidenceSaving] = useState(false);
  const [evidenceTab, setEvidenceTab] = useState<"documents" | "history">("documents");
  const [history, setHistory] = useState<FindingHistoryEvent[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [severity, setSeverity] = useState("");
  const [selectedAudit, setSelectedAudit] = useState("");

  const [form, setForm] = useState<FindingPayload>(initialForm);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalRecords: 0,
  });

  const loadAudits = async () => {
    try {
      const result = await auditService.listAudits({
        page: 1,
        limit: 100,
      });

      setAudits(result.audits || []);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to load audits",
      );
    }
  };

  const loadFindings = async (page = 1) => {
    setLoading(true);

    try {
      const result = await auditService.listFindings({
        page,
        limit: 10,
        search: search || undefined,
        status: status || undefined,
        severity: severity || undefined,
        audit: selectedAudit || undefined,
      });

      setFindings(result.findings || []);

      setPagination({
        currentPage: result.pagination?.currentPage || page,
        totalPages: result.pagination?.totalPages || 1,
        totalRecords: result.pagination?.totalRecords || 0,
      });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load audit findings",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAudits();
    void loadFindings(1);
  }, []);

  const handleSearch = () => {
    void loadFindings(1);
  };

  const handleCreateFinding = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form.audit) {
      toast.error("Please select an audit.");
      return;
    }

    if (!form.title.trim() || !form.description.trim()) {
      toast.error("Please enter the finding title and description.");
      return;
    }

    if (!form.correctiveAction.trim() || !form.assignedTo.trim()) {
      toast.error("Please enter the corrective action and assigned person.");
      return;
    }

    setSaving(true);

    try {
      await auditService.createFinding(form);

      toast.success("Audit finding created successfully.");

      setShowModal(false);
      setForm(initialForm);

      await loadFindings(1);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to create finding",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (
    id: string,
    newStatus: FindingStatus,
  ) => {
    try {
      await auditService.updateFinding(id, {
        status: newStatus,
      });

      toast.success("Finding status updated.");
      await loadFindings(pagination.currentPage);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update status",
      );
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this finding?")) {
      return;
    }

    try {
      await auditService.deleteFinding(id);

      toast.success("Finding deleted successfully.");

      const nextPage =
        findings.length === 1 && pagination.currentPage > 1
          ? pagination.currentPage - 1
          : pagination.currentPage;

      await loadFindings(nextPage);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to delete finding",
      );
    }
  };

const openEvidenceModal = async (finding: ApiAuditFinding) => {
  setEvidenceFinding(finding);
  setSelectedDocuments([]);
  setEvidenceTab("documents");
  setHistory([]);
  setShowEvidenceModal(true);
  setEvidenceLoading(true);

  try {
    const result = await documentService.list();
    setDocuments(result);
  } catch (error) {
    toast.error(
      error instanceof Error ? error.message : "Unable to load documents"
    );
  } finally {
    setEvidenceLoading(false);
  }
};

const handleAttachEvidence = async () => {
  if (!evidenceFinding || selectedDocuments.length === 0) {
    toast.error("Please select at least one document.");
    return;
  }

  setEvidenceSaving(true);

  try {
    for (const documentId of selectedDocuments) {
      await auditService.attachEvidence(evidenceFinding._id, documentId);
    }

    toast.success("Evidence documents attached successfully.");
    setSelectedDocuments([]);

    await loadFindings(pagination.currentPage);

    const updated = await auditService.getFinding(evidenceFinding._id);
    setEvidenceFinding(updated);
  } catch (error) {
    toast.error(
      error instanceof Error ? error.message : "Unable to attach documents"
    );
  } finally {
    setEvidenceSaving(false);
  }
};

const handleDetachEvidence = async (documentId: string) => {
  if (!evidenceFinding) return;

  if (!window.confirm("Remove this document from the finding?")) return;

  try {
    await auditService.detachEvidence(evidenceFinding._id, documentId);

    toast.success("Evidence detached successfully.");

    await loadFindings(pagination.currentPage);

    const updated = await auditService.getFinding(evidenceFinding._id);
    setEvidenceFinding(updated);
  } catch (error) {
    toast.error(
      error instanceof Error ? error.message : "Unable to detach document"
    );
  }
};

const loadEvidenceHistory = async () => {
  if (!evidenceFinding) return;

  setHistoryLoading(true);
  try {
    const result = await auditService.getFindingEvidenceHistory(evidenceFinding._id);
    setHistory(result.history || []);
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Unable to load evidence history");
  } finally {
    setHistoryLoading(false);
  }
};

const handleEvidenceTabChange = (tab: "documents" | "history") => {
  setEvidenceTab(tab);
  if (tab === "history") void loadEvidenceHistory();
};

const handleDownloadEvidence = async (document: ApiDocument) => {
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
    toast.success("Document download started.");
  } catch (error) {
    toast.error(
      error instanceof Error ? error.message : "Unable to download document"
    );
  }
};


  const openCreateModal = () => {
    setForm({
      ...initialForm,
      audit: selectedAudit || audits[0]?._id || "",
    });

    setShowModal(true);
  };

  const openCount = findings.filter((item) => item.status === "open").length;
  const progressCount = findings.filter(
    (item) => item.status === "in-progress",
  ).length;
  const resolvedCount = findings.filter(
    (item) => item.status === "resolved" || item.status === "closed",
  ).length;

  return (
    <div style={{ padding: "26px", color: "#e2e8f0" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "16px",
          flexWrap: "wrap",
        }}
      >
        <div>
          <p
            style={{
              color: "#818cf8",
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "1.5px",
            }}
          >
            GOVERNANCE & ASSURANCE
          </p>

          <h1 style={{ fontSize: "27px", margin: "8px 0" }}>
            Audit Findings
          </h1>

          <p style={{ color: "#94a3b8", fontSize: "13px" }}>
            Track audit observations, assign corrective actions and monitor
            their resolution.
          </p>
        </div>

        <button
          style={{
            ...styles.button,
            background: "#6366f1",
            border: "none",
            fontWeight: 600,
          }}
          onClick={openCreateModal}
        >
          <Plus size={17} />
          Create Finding
        </button>
      </div>

      {/* Statistics */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: "14px",
          marginTop: "25px",
        }}
      >
        {[
          {
            label: "Total Findings",
            value: pagination.totalRecords,
            icon: ClipboardList,
          },
          {
            label: "Open Findings",
            value: openCount,
            icon: AlertTriangle,
          },
          {
            label: "In Progress",
            value: progressCount,
            icon: RefreshCw,
          },
          {
            label: "Resolved / Closed",
            value: resolvedCount,
            icon: CalendarDays,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              style={{
                ...styles.panel,
                marginTop: 0,
                padding: "19px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span style={{ color: "#94a3b8", fontSize: "13px" }}>
                  {item.label}
                </span>

                <Icon size={20} color="#818cf8" />
              </div>

              <h2 style={{ fontSize: "28px", margin: "15px 0 0" }}>
                {item.value}
              </h2>
            </div>
          );
        })}
      </div>

      {/* Findings register */}
      <div style={styles.panel}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
            marginBottom: "20px",
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: "16px" }}>
              Findings Register
            </h3>
            <p style={{ color: "#94a3b8", fontSize: "12px", marginBottom: 0 }}>
              Manage and monitor audit findings
            </p>
          </div>

          <button
            style={styles.button}
            onClick={() => void loadFindings(pagination.currentPage)}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(180px, 2fr) repeat(3, minmax(130px, 1fr)) auto",
            gap: "10px",
            marginBottom: "20px",
          }}
        >
          <input
            style={styles.input}
            placeholder="Search findings..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") handleSearch();
            }}
          />

          <select
            style={styles.input}
            value={selectedAudit}
            onChange={(event) => setSelectedAudit(event.target.value)}
          >
            <option value="">All audits</option>
            {audits.map((audit) => (
              <option key={audit._id} value={audit._id}>
                {audit.title}
              </option>
            ))}
          </select>

          <select
            style={styles.input}
            value={severity}
            onChange={(event) => setSeverity(event.target.value)}
          >
            <option value="">All severities</option>
            {severityOptions.map((item) => (
              <option key={item} value={item}>
                {item.toUpperCase()}
              </option>
            ))}
          </select>

          <select
            style={styles.input}
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">All statuses</option>
            {statusOptions.map((item) => (
              <option key={item} value={item}>
                {item.replace("-", " ").toUpperCase()}
              </option>
            ))}
          </select>

          <button style={styles.button} onClick={handleSearch}>
            <Search size={15} />
            Apply
          </button>
        </div>

        {loading ? (
          <div style={{ padding: "45px", textAlign: "center", color: "#94a3b8" }}>
            Loading audit findings...
          </div>
        ) : findings.length === 0 ? (
          <div
            style={{
              padding: "50px 20px",
              textAlign: "center",
              color: "#94a3b8",
            }}
          >
            <ClipboardList size={35} />
            <h3>No findings found</h3>
            <p>Create a finding or change your search filters.</p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                minWidth: "1050px",
                fontSize: "12px",
              }}
            >
              <thead>
                <tr style={{ color: "#8192ad", textAlign: "left" }}>
{[
  "FINDING",
  "AUDIT",
  "SEVERITY",
  "ASSIGNED TO",
  "DUE DATE",
  "STATUS",
  "EVIDENCE",
  "ACTION",
].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        padding: "13px 10px",
                        borderBottom: "1px solid #34445f",
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {findings.map((finding) => (
                  <tr key={finding._id}>
                    <td
                      style={{
                        padding: "16px 10px",
                        borderBottom: "1px solid #26354d",
                      }}
                    >
                      <strong>{finding.title}</strong>
                      <p
                        style={{
                          color: "#94a3b8",
                          margin: "5px 0 0",
                          maxWidth: "230px",
                        }}
                      >
                        {finding.description}
                      </p>
                    </td>

                    <td style={{ padding: "16px 10px" }}>
                      {getAuditName(finding.audit)}
                    </td>

                    <td style={{ padding: "16px 10px" }}>
                      <span
                        style={{
                          color: severityColor[finding.severity],
                          fontWeight: 700,
                        }}
                      >
                        {finding.severity.toUpperCase()}
                      </span>
                    </td>

                    <td style={{ padding: "16px 10px" }}>
                      {finding.assignedTo || "—"}
                    </td>

                    <td style={{ padding: "16px 10px" }}>
                      {formatDate(finding.dueDate)}
                    </td>

                    <td style={{ padding: "16px 10px" }}>
                      <select
                        value={finding.status}
                        onChange={(event) =>
                          void handleStatusChange(
                            finding._id,
                            event.target.value as FindingStatus,
                          )
                        }
                        style={{
                          ...styles.input,
                          width: "145px",
                          color: statusColor[finding.status],
                          fontWeight: 600,
                        }}
                      >
                        {statusOptions.map((item) => (
                          <option key={item} value={item}>
                            {item.replace("-", " ").toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </td>
<td style={{ padding: "16px 10px" }}>
  <button
    style={styles.button}
    onClick={() => void openEvidenceModal(finding)}
  >
    <Paperclip size={14} />
    Evidence ({finding.evidenceDocuments?.length || 0})
  </button>
</td>

                    <td style={{ padding: "16px 10px" }}>
                      <button
                        title="Delete finding"
                        onClick={() => void handleDelete(finding._id)}
                        style={{
                          ...styles.button,
                          padding: "8px",
                          color: "#f87171",
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && findings.length > 0 && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              marginTop: "20px",
              flexWrap: "wrap",
            }}
          >
            <span style={{ color: "#94a3b8", fontSize: "12px" }}>
              Total findings: {pagination.totalRecords}
            </span>

            <div style={{ display: "flex", gap: "8px" }}>
              <button
                style={{
                  ...styles.button,
                  opacity: pagination.currentPage <= 1 ? 0.45 : 1,
                }}
                disabled={pagination.currentPage <= 1}
                onClick={() =>
                  void loadFindings(pagination.currentPage - 1)
                }
              >
                Previous
              </button>

              <span style={{ padding: "10px", fontSize: "12px" }}>
                Page {pagination.currentPage} of {pagination.totalPages}
              </span>

              <button
                style={{
                  ...styles.button,
                  opacity:
                    pagination.currentPage >= pagination.totalPages
                      ? 0.45
                      : 1,
                }}
                disabled={pagination.currentPage >= pagination.totalPages}
                onClick={() =>
                  void loadFindings(pagination.currentPage + 1)
                }
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

{/* Evidence Management Modal */}
{showEvidenceModal && evidenceFinding && (
  <div
    onClick={() => setShowEvidenceModal(false)}
    style={{
      position: "fixed",
      inset: 0,
      zIndex: 1100,
      background: "rgba(2, 6, 23, 0.82)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      padding: "20px",
    }}
  >
    <div
      onClick={(event) => event.stopPropagation()}
      style={{
        background: "#111c30",
        border: "1px solid #34445f",
        borderRadius: "14px",
        padding: "24px",
        width: "100%",
        maxWidth: "650px",
        maxHeight: "85vh",
        overflowY: "auto",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "20px",
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>Evidence Management</h2>
          <p style={{ color: "#94a3b8", fontSize: "12px" }}>
            {evidenceFinding.title}
          </p>
        </div>

        <button
          style={styles.button}
          onClick={() => setShowEvidenceModal(false)}
        >
          <X size={17} />
        </button>
      </div>

      <div style={{ display: "flex", gap: "8px", marginBottom: "20px" }}>
        <button type="button" style={{ ...styles.button, background: evidenceTab === "documents" ? "#3730a3" : "#1d2a43" }} onClick={() => handleEvidenceTabChange("documents")}>
          <FileText size={15} /> Documents
        </button>
        <button type="button" style={{ ...styles.button, background: evidenceTab === "history" ? "#3730a3" : "#1d2a43" }} onClick={() => handleEvidenceTabChange("history")}>
          <Clock size={15} /> Activity History
        </button>
      </div>

      {evidenceTab === "documents" ? (
        <>
      <h3 style={{ fontSize: "14px" }}>
        Attached Documents (
        {evidenceFinding.evidenceDocuments?.length || 0})
      </h3>

      {!evidenceFinding.evidenceDocuments?.length ? (
        <p style={{ color: "#94a3b8", fontSize: "13px" }}>
          No documents attached yet.
        </p>
      ) : (
        evidenceFinding.evidenceDocuments.map((doc) => (
          <div
            key={doc._id}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              padding: "12px",
              marginBottom: "8px",
              border: "1px solid #34445f",
              borderRadius: "8px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <FileText size={20} color="#818cf8" />
              <div>
                <strong style={{ fontSize: "13px" }}>
                  {doc.originalName}
                </strong>
                <p style={{ margin: "4px 0 0", color: "#94a3b8", fontSize: "11px" }}>
                  {doc.category} · {(doc.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>

            <div style={{ display: "flex", gap: "7px" }}>
              <button
                title="Download document"
                style={styles.button}
                onClick={() => void handleDownloadEvidence(doc)}
              >
                <Download size={15} />
              </button>

              <button
                title="Detach document"
                style={{ ...styles.button, color: "#f87171" }}
                onClick={() => void handleDetachEvidence(doc._id)}
              >
                <X size={15} />
              </button>
            </div>
          </div>
        ))
      )}

      <div
        style={{
          borderTop: "1px solid #34445f",
          marginTop: "22px",
          paddingTop: "18px",
        }}
      >
        <h3 style={{ fontSize: "14px" }}>
          Attach from Document Hub
        </h3>

        {evidenceLoading ? (
          <p style={{ color: "#94a3b8" }}>Loading documents...</p>
        ) : documents.length === 0 ? (
          <p style={{ color: "#94a3b8", fontSize: "13px" }}>
            No documents available in Document Hub.
          </p>
        ) : (
          <div
            style={{
              maxHeight: "220px",
              overflowY: "auto",
              border: "1px solid #34445f",
              borderRadius: "8px",
            }}
          >
            {documents
              .filter(
                (doc) =>
                  !evidenceFinding.evidenceDocuments?.some(
                    (attached) => attached._id === doc._id
                  )
              )
              .map((doc) => (
                <label
                  key={doc._id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "12px",
                    borderBottom: "1px solid #26354d",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selectedDocuments.includes(doc._id)}
                    onChange={(event) => {
                      setSelectedDocuments((current) =>
                        event.target.checked
                          ? [...current, doc._id]
                          : current.filter((id) => id !== doc._id)
                      );
                    }}
                  />

                  <FileText size={17} color="#818cf8" />

                  <span style={{ fontSize: "13px" }}>
                    {doc.originalName}
                  </span>
                </label>
              ))}
          </div>
        )}

        <button
          disabled={evidenceSaving || selectedDocuments.length === 0}
          onClick={() => void handleAttachEvidence()}
          style={{
            ...styles.button,
            marginTop: "16px",
            background: "#6366f1",
            border: "none",
            opacity:
              evidenceSaving || selectedDocuments.length === 0 ? 0.5 : 1,
          }}
        >
          <Paperclip size={15} />
          {evidenceSaving
            ? "Attaching..."
            : `Attach Selected (${selectedDocuments.length})`}
        </button>
      </div>        </>
      ) : (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h3 style={{ fontSize: "14px", margin: 0 }}>Evidence Activity ({history.length})</h3>
            <button type="button" style={styles.button} onClick={() => void loadEvidenceHistory()}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {historyLoading ? (
            <p style={{ color: "#94a3b8", fontSize: "13px" }}>Loading activity history...</p>
          ) : history.length === 0 ? (
            <p style={{ color: "#94a3b8", fontSize: "13px" }}>No evidence activity recorded yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {history.map((event) => {
                const eventType = event.changes?.after?.eventType;
                const label =
                  eventType === "EVIDENCE_ATTACHED" ? "Evidence attached" :
                  eventType === "EVIDENCE_DETACHED" ? "Evidence detached" :
                  eventType === "EVIDENCE_DOWNLOADED" ? "Evidence downloaded" :
                  event.description;
                const documentName = event.changes?.after?.documentName;

                return (
                  <div key={event._id} style={{ border: "1px solid #34445f", borderRadius: "9px", padding: "13px", background: "#0f1a2d" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
                      <strong style={{ color: "#c7d2fe", fontSize: "13px" }}>{label}</strong>
                      <span style={{ color: "#8192ad", fontSize: "11px" }}>#{event.sequence}</span>
                    </div>
                    {documentName && (
                      <p style={{ margin: "7px 0", color: "#e2e8f0", fontSize: "12px" }}>
                        <FileText size={13} style={{ verticalAlign: "middle", marginRight: "6px" }} />
                        {documentName}
                      </p>
                    )}
                    <p style={{ margin: "6px 0", color: "#94a3b8", fontSize: "12px" }}>
                      {event.user?.name || event.user?.email || "Unknown user"}{event.user?.role ? ` · ${event.user.role}` : ""}
                    </p>
                    <p style={{ margin: "6px 0 0", color: "#8192ad", fontSize: "11px" }}>
                      {new Date(event.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                    </p>
                    <details style={{ marginTop: "10px", color: "#8192ad", fontSize: "11px" }}>
                      <summary style={{ cursor: "pointer" }}>Integrity details</summary>
                      <p style={{ overflowWrap: "anywhere" }}>Previous hash: {event.previousHash}</p>
                      <p style={{ overflowWrap: "anywhere" }}>Current hash: {event.currentHash}</p>
                    </details>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

    </div>
  </div>
)}


      {/* Create finding modal */}
      {showModal && (
        <div
          onClick={() => setShowModal(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(2, 6, 23, 0.78)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "20px",
            overflowY: "auto",
          }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            style={{
              background: "#111c30",
              border: "1px solid #34445f",
              borderRadius: "14px",
              padding: "25px",
              width: "100%",
              maxWidth: "650px",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "22px",
              }}
            >
              <div>
                <h2 style={{ margin: 0 }}>Create Audit Finding</h2>
                <p style={{ color: "#94a3b8", fontSize: "12px" }}>
                  Add a new observation to an audit.
                </p>
              </div>

              <button
                onClick={() => setShowModal(false)}
                style={{
                  ...styles.button,
                  padding: "7px",
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateFinding}>
              <div style={{ marginBottom: "15px" }}>
                <label style={styles.label}>Select Audit *</label>
                <select
                  required
                  style={styles.input}
                  value={form.audit}
                  onChange={(event) =>
                    setForm({ ...form, audit: event.target.value })
                  }
                >
                  <option value="">Select an audit</option>
                  {audits.map((audit) => (
                    <option key={audit._id} value={audit._id}>
                      {audit.title}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: "15px" }}>
                <label style={styles.label}>Finding Title *</label>
                <input
                  required
                  style={styles.input}
                  placeholder="e.g. Weak password policy"
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                />
              </div>

              <div style={{ marginBottom: "15px" }}>
                <label style={styles.label}>Description *</label>
                <textarea
                  required
                  rows={3}
                  style={styles.input}
                  placeholder="Describe the audit observation..."
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "14px",
                  marginBottom: "15px",
                }}
              >
                <div>
                  <label style={styles.label}>Severity *</label>
                  <select
                    style={styles.input}
                    value={form.severity}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        severity: event.target.value as FindingSeverity,
                      })
                    }
                  >
                    {severityOptions.map((item) => (
                      <option key={item} value={item}>
                        {item.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={styles.label}>Due Date *</label>
                  <input
                    required
                    type="date"
                    style={styles.input}
                    value={form.dueDate}
                    onChange={(event) =>
                      setForm({ ...form, dueDate: event.target.value })
                    }
                  />
                </div>
              </div>

              <div style={{ marginBottom: "15px" }}>
                <label style={styles.label}>Corrective Action *</label>
                <textarea
                  required
                  rows={3}
                  style={styles.input}
                  placeholder="Describe the action needed to resolve this finding..."
                  value={form.correctiveAction}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      correctiveAction: event.target.value,
                    })
                  }
                />
              </div>

              <div style={{ marginBottom: "15px" }}>
                <label style={styles.label}>Assigned To *</label>
                <input
                  required
                  style={styles.input}
                  placeholder="Responsible person's name"
                  value={form.assignedTo}
                  onChange={(event) =>
                    setForm({ ...form, assignedTo: event.target.value })
                  }
                />
              </div>

              <div style={{ marginBottom: "20px" }}>
                <label style={styles.label}>Evidence (Optional)</label>
                <textarea
                  rows={2}
                  style={styles.input}
                  placeholder="Evidence details or document reference"
                  value={form.evidence || ""}
                  onChange={(event) =>
                    setForm({ ...form, evidence: event.target.value })
                  }
                />
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                }}
              >
                <button
                  type="button"
                  style={styles.button}
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    ...styles.button,
                    background: "#6366f1",
                    border: "none",
                    opacity: saving ? 0.6 : 1,
                  }}
                >
                  <Plus size={16} />
                  {saving ? "Creating..." : "Create Finding"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AuditFindings;
