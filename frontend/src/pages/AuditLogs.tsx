
import { useEffect, useState } from "react";
import {
  Activity,
  Search,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  FileText,
  User,
  Calendar,
  Hash,
} from "lucide-react";
import { toast } from "sonner";
import { api } from "../services/api";
import { PageHeading } from "../components/ui/Primitives";

type AuditAction = "CREATE" | "UPDATE" | "DELETE" | "DOWNLOAD";

type AuditModule =
  | "RISK"
  | "COMPLIANCE"
  | "AUDIT"
  | "AUDIT_FINDING"
  | "DOCUMENT"
  | "FRAUD"
  | "INCIDENT";

interface AuditUser {
  _id?: string;
  name?: string;
  email?: string;
  role?: string;
}

interface AuditLog {
  _id: string;
  user?: AuditUser;
  action: AuditAction;
  module: AuditModule;
  resourceId: string;
  resourceTitle: string;
  
  description: string;
  
  changes?: {
    before?: Record<string, unknown> | null;
    after?: Record<string, unknown> | null;
  };
  ipAddress?: string;
  userAgent?: string;
  sequence: number;
  previousHash: string;
  currentHash: string;
  createdAt: string;
}

interface Pagination {
  totalRecords: number;
  currentPage: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

interface IntegrityResult {
  valid?: boolean;
  totalRecords?: number;
  chainedRecords?: number;
  unchainedRecords?: number;
  verifiedRecords?: number;
  lastSequence?: number;
  chainHeadMatches?: boolean;
  errors?: string[];
  message?: string;
}

const ACTIONS = ["CREATE", "UPDATE", "DELETE", "DOWNLOAD"];
const MODULES = [
  "RISK",
  "COMPLIANCE",
  "AUDIT",
  "AUDIT_FINDING",
  "DOCUMENT",
  "FRAUD",
  "INCIDENT",
];

const formatDate = (value?: string) => {
  if (!value) return "N/A";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "N/A";

  return date.toLocaleString();
};

const getActionClass = (action: string) => {
  switch (action) {
    case "CREATE":
      return "audit-action create";
    case "UPDATE":
      return "audit-action update";
    case "DELETE":
      return "audit-action delete";
    case "DOWNLOAD":
      return "audit-action download";
    default:
      return "audit-action";
  }
};

const formatSnapshotValue = (value: unknown) => {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value, null, 2);
  return String(value);
};

const formatFieldName = (field: string) =>
  field
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (character) => character.toUpperCase());

const getSnapshotFields = (
  before?: Record<string, unknown> | null,
  after?: Record<string, unknown> | null
) => {
  const beforeSnapshot = before ?? {};
  const afterSnapshot = after ?? {};
  const fields = new Set([
    ...Object.keys(beforeSnapshot),
    ...Object.keys(afterSnapshot),
  ]);

  return Array.from(fields).map((field) => {
    const beforeValue = beforeSnapshot[field];
    const afterValue = afterSnapshot[field];
    const existedBefore = Object.prototype.hasOwnProperty.call(
      beforeSnapshot,
      field
    );
    const existsAfter = Object.prototype.hasOwnProperty.call(
      afterSnapshot,
      field
    );
    const changed =
      existedBefore !== existsAfter ||
      JSON.stringify(beforeValue) !== JSON.stringify(afterValue);

    return {
      field,
      beforeValue,
      afterValue,
      existedBefore,
      existsAfter,
      changed,
      changeType: !existedBefore
        ? "added"
        : !existsAfter
          ? "removed"
          : changed
            ? "changed"
            : "unchanged",
    };
  });
};

export default function AuditLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);

  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [module, setModule] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
const [detailLoading, setDetailLoading] = useState(false);
  const [integrity, setIntegrity] = useState<IntegrityResult | null>(null);
  const [checkingIntegrity, setCheckingIntegrity] = useState(false);

  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadLogs = async () => {
      setLoading(true);

      try {
        const { data } = await api.get("/audit-logs", {
          params: {
            search: search || undefined,
            action: action || undefined,
            module: module || undefined,
            startDate: startDate || undefined,
            endDate: endDate || undefined,
            page,
            limit: 10,
          },
        });

        if (cancelled) return;

        setLogs(data.logs ?? []);
        setPagination(data.pagination ?? null);
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error instanceof Error
              ? error.message
              : "Unable to load audit logs"
          );
          setLogs([]);
          setPagination(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadLogs();

    return () => {
      cancelled = true;
    };
  }, [search, action, module, startDate, endDate, page, refreshKey]);

  const checkIntegrity = async () => {
    setCheckingIntegrity(true);

    try {
      const { data } = await api.get("/audit-logs/integrity");

      const result = data.integrity ?? data;
      setIntegrity(result);

      const isValid = result.valid ?? result.isValid;

      if (isValid === true) {
        toast.success("Audit log integrity verified successfully");
      } else if (isValid === false) {
        toast.error("Audit log integrity verification failed");
      } else {
        toast.success("Integrity verification completed");
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Integrity verification failed"
      );
      setIntegrity(null);
    } finally {
      setCheckingIntegrity(false);
    }
  };const viewAuditLog = async (id: string) => {
  try {
    setDetailLoading(true);

    const { data } = await api.get(`/audit-logs/${id}`);

    if (!data.log) {
      throw new Error("Audit log details not found");
    }

    setSelectedLog(data.log);
  } catch (error) {
    toast.error(
      error instanceof Error
        ? error.message
        : "Unable to load audit log details"
    );
  } finally {
    setDetailLoading(false);
  }
};

  const resetFilters = () => {
    setSearch("");
    setAction("");
    setModule("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const refreshLogs = () => {
    setRefreshKey((current) => current + 1);
  };

  return (
    <>
      <PageHeading
        eyebrow="GOVERNANCE & SECURITY"
        title="Audit Logs"
        description="Track system activities, review changes and verify the integrity of your audit trail."
      />

      <section className="audit-log-toolbar">
        <div>
          <div className="audit-log-heading">
            <Activity size={19} />
            <h3>System activity</h3>
          </div>
          <p>Immutable records of important platform activities.</p>
        </div>

        <div className="audit-log-actions">
          <button
            className="audit-outline-button"
            onClick={refreshLogs}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>

          <button
            className="audit-primary-button"
            onClick={checkIntegrity}
            disabled={checkingIntegrity}
          >
            <ShieldCheck size={16} />
            {checkingIntegrity ? "Verifying..." : "Verify integrity"}
          </button>
        </div>
      </section>

{integrity && (
  <section className="audit-integrity-panel">
    <div className="audit-integrity-icon">
      {integrity.valid ? (
        <ShieldCheck size={22} color="#22c55e" />
      ) : (
        <ShieldAlert size={22} color="#ef4444" />
      )}
    </div>

    <div className="audit-integrity-content">
      <strong>
        {integrity.valid
          ? "Audit trail integrity verified"
          : "Audit trail integrity check failed"}
      </strong>

      <p>{integrity.message}</p>

      <div className="audit-integrity-stats">
        <span>Total records: <b>{integrity.totalRecords}</b></span>
        <span>Chained records: <b>{integrity.chainedRecords}</b></span>
        <span>Verified records: <b>{integrity.verifiedRecords}</b></span>
        <span>Legacy records: <b>{integrity.unchainedRecords}</b></span>
        <span>Last sequence: <b>#{integrity.lastSequence}</b></span>
      </div>

      {integrity.unchainedRecords !== undefined &&
        integrity.unchainedRecords > 0 && (
          <p className="audit-legacy-warning">
            {integrity.unchainedRecords} legacy records are not included
            in cryptographic hash-chain verification.
          </p>
        )}

      {integrity.errors && integrity.errors.length > 0 && (
        <ul>
          {integrity.errors.map((error, index) => (
            <li key={index}>{error}</li>
          ))}
        </ul>
      )}
    </div>
  </section>
)}

      <section className="audit-log-filters">
        <div className="audit-search">
          <Search size={17} />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search activity or resource..."
          />
        </div>

        <select
          value={action}
          onChange={(event) => {
            setAction(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All actions</option>
          {ACTIONS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <select
          value={module}
          onChange={(event) => {
            setModule(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All modules</option>
          {MODULES.map((item) => (
            <option key={item} value={item}>
              {item.replace("_", " ")}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={startDate}
          onChange={(event) => {
            setStartDate(event.target.value);
            setPage(1);
          }}
          aria-label="Start date"
        />

        <input
          type="date"
          value={endDate}
          onChange={(event) => {
            setEndDate(event.target.value);
            setPage(1);
          }}
          aria-label="End date"
        />

        <button className="audit-reset-button" onClick={resetFilters}>
          Reset
        </button>
      </section>

      <section className="panel page-panel audit-log-panel">
        <div className="audit-log-table-header">
          <div>
            <h3>Activity history</h3>
            <p>
              {pagination
                ? `${pagination.totalRecords} records found`
                : "Latest system activity"}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="audit-empty-state">
            <RefreshCw className="audit-spin" size={25} />
            <p>Loading audit logs...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="audit-empty-state">
            <FileText size={30} />
            <strong>No audit records found</strong>
            <p>Try changing your search or filter criteria.</p>
          </div>
        ) : (
          <div className="audit-table-wrapper">
            <table className="audit-log-table">
              <thead>
                <tr>
                  <th>Activity</th>
                  <th>Action</th>
                  <th>Module</th>
                  <th>User</th>
                  <th>Date & time</th>
                  <th>Sequence</th>
                  <th>Details</th>
                </tr>
              </thead>

              <tbody>
                {logs.map((log) => (
                  <tr key={log._id}>
                    <td>
                      <div className="audit-resource">
                        <strong>{log.resourceTitle}</strong>
                        <span>{log.description}</span>
                      </div>
                    </td>

                    <td>
                      <span className={getActionClass(log.action)}>
                        {log.action}
                      </span>
                    </td>

                    <td>
                      <span className="audit-module">
                        {log.module?.replace("_", " ")}
                      </span>
                    </td>

                    <td>
                      <div className="audit-user">
                        <User size={15} />
                        <div>
                          <strong>{log.user?.name || "Unknown user"}</strong>
                          <span>{log.user?.email || "—"}</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="audit-date">
                        <Calendar size={14} />
                        {formatDate(log.createdAt)}
                      </span>
                    </td>

                    <td>
                      <span className="audit-sequence">
                        #{log.sequence}
                      </span>
                    </td>

                    <td>
                      <button
                        className="audit-view-button"
                        onClick={() => void viewAuditLog(log._id)}
disabled={detailLoading}
                        title="View audit details"
                      >
                        <Eye size={16} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination && pagination.totalPages > 0 && (
          <div className="audit-pagination">
            <span>
              Page {pagination.currentPage} of {pagination.totalPages}
            </span>

            <div>
              <button
                disabled={!pagination.hasPreviousPage}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                <ChevronLeft size={17} />
                Previous
              </button>

              <button
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}
      </section>

      {selectedLog && (
        <div
          className="audit-modal-overlay"
          onClick={() => setSelectedLog(null)}
        >
          <section
            className="audit-detail-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="audit-modal-header">
              <div>
                <span>ACTIVITY DETAILS</span>
                <h3>{selectedLog.resourceTitle}</h3>
              </div>

              <button
                className="audit-close-button"
                onClick={() => setSelectedLog(null)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="audit-detail-body">
              <div className="audit-detail-grid">
                <div>
                  <label>Action</label>
                  <span className={getActionClass(selectedLog.action)}>
                    {selectedLog.action}
                  </span>
                </div>

                <div>
                  <label>Module</label>
                  <strong>{selectedLog.module}</strong>
                </div>

                <div>
                  <label>Performed by</label>
                  <strong>{selectedLog.user?.name || "Unknown user"}</strong>
                </div>

                <div>
                  <label>Date & time</label>
                  <strong>{formatDate(selectedLog.createdAt)}</strong>
                </div>

                <div>
                  <label>Sequence</label>
                  <strong>#{selectedLog.sequence}</strong>
                </div>

                <div>
                  <label>Resource ID</label>
                  <strong className="audit-break">
                    {selectedLog.resourceId}
                  </strong>
                </div>
              </div>

              <div className="audit-description">
                <label>Description</label>
                <p>{selectedLog.description}</p>
              </div>

              <div className="audit-hash-section">
                <h4>
                  <Hash size={16} />
                  Cryptographic verification data
                </h4>

                <label>Previous hash</label>
                <code>{selectedLog.previousHash}</code>

                <label>Current hash</label>
                <code>{selectedLog.currentHash}</code>
              </div>

              <div className="audit-snapshot-section">
                <div className="audit-snapshot-heading">
                  <div>
                    <h4>Change comparison</h4>
                    <p>Review the values before and after this activity.</p>
                  </div>
                  <span className="audit-change-count">
                    {getSnapshotFields(
                      selectedLog.changes?.before,
                      selectedLog.changes?.after
                    ).filter((item) => item.changed).length}{" "}
                    changed
                  </span>
                </div>

                {!selectedLog.changes?.before &&
                !selectedLog.changes?.after ? (
                  <div className="audit-no-snapshot">
                    No before/after snapshots are available for this activity.
                  </div>
                ) : (
                  <div className="audit-change-table">
                    <div className="audit-change-header">
                      <span>Field</span>
                      <span>Before</span>
                      <span>After</span>
                    </div>

                    {getSnapshotFields(
                      selectedLog.changes?.before,
                      selectedLog.changes?.after
                    ).map((item) => (
                      <div
                        className={`audit-change-row ${
                          item.changed ? `is-${item.changeType}` : ""
                        }`}
                        key={item.field}
                      >
                        <strong>{formatFieldName(item.field)}</strong>
                        <pre>
                          {item.existedBefore
                            ? formatSnapshotValue(item.beforeValue)
                            : "Not present"}
                        </pre>
                        <pre>
                          {item.existsAfter
                            ? formatSnapshotValue(item.afterValue)
                            : "Removed"}
                        </pre>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="audit-description">
                <label>IP address</label>
                <p>{selectedLog.ipAddress || "Not available"}</p>

                <label>User agent</label>
                <p className="audit-break">
                  {selectedLog.userAgent || "Not available"}
                </p>
              </div>
            </div>

            <div className="audit-modal-footer">
              <button
                className="audit-primary-button"
                onClick={() => setSelectedLog(null)}
              >
                Close details
              </button>
            </div>
          </section>
        </div>
      )}


<style>{`
  /* Main toolbar */
  .audit-log-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 14px;
    width: 100%;
    min-width: 0;
    margin: 20px 0;
  }

  .audit-log-heading {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
  }

  .audit-log-heading h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 700;
  }

  .audit-log-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 10px;
    margin-left: auto;
  }

  /* Buttons */
  .audit-primary-button,
  .audit-outline-button,
  .audit-reset-button,
  .audit-view-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-height: 39px;
    padding: 9px 14px;
    border-radius: 8px;
    font-size: 12px;
    font-weight: 650;
    cursor: pointer;
    white-space: nowrap;
    transition: all .2s ease;
  }

  .audit-primary-button {
    min-height: 44px;
    padding: 11px 19px;
    background: #4f46e5;
    color: #fff;
    border: 1px solid #6366f1;
    box-shadow: 0 3px 12px rgba(79,70,229,.25);
  }

  .audit-primary-button:hover {
    background: #4338ca;
    transform: translateY(-1px);
  }

  .audit-outline-button,
  .audit-reset-button,
  .audit-view-button {
    background: transparent;
    color: inherit;
    border: 1px solid var(--border, #334155);
  }

  .audit-outline-button:hover,
  .audit-reset-button:hover,
  .audit-view-button:hover {
    background: rgba(99,102,241,.12);
    border-color: #6366f1;
  }

  .audit-primary-button:disabled,
  .audit-outline-button:disabled,
  .audit-pagination button:disabled {
    opacity: .5;
    cursor: not-allowed;
    transform: none;
  }

  .audit-view-button {
    min-height: 34px;
    padding: 6px 11px;
  }

  /* Integrity panel */
  .audit-integrity-panel {
    display: flex;
    align-items: flex-start;
    gap: 13px;
    padding: 16px;
    margin: 16px 0;
    border: 1px solid var(--border, #334155);
    border-radius: 10px;
    background: var(--surface, #111827);
  }

  .audit-integrity-icon {
    display: flex;
    flex-shrink: 0;
    padding: 8px;
    border-radius: 8px;
    background: var(--surface-secondary, #1e293b);
  }

  .audit-integrity-content strong {
    font-size: 14px;
  }

  .audit-integrity-content p {
    margin: 5px 0;
    font-size: 13px;
    color: var(--muted, #94a3b8);
  }

  .audit-integrity-content span {
    font-size: 12px;
    color: var(--muted, #94a3b8);
  }

  /* Search and filters */
  .audit-log-filters {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    width: 100%;
    min-width: 0;
    margin: 18px 0;
  }

  .audit-search {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1 1 240px;
    min-width: 180px;
    height: 42px;
    padding: 0 12px;
    border: 1px solid var(--border, #334155);
    border-radius: 8px;
    background: transparent;
  }

  .audit-search input {
    width: 100%;
    min-width: 0;
    border: 0;
    outline: 0;
    background: transparent;
    color: inherit;
    font-size: 12px;
  }

  .audit-search input::placeholder {
    color: var(--muted, #94a3b8);
  }

  .audit-log-filters select,
  .audit-log-filters input[type="date"] {
    flex: 0 1 130px;
    min-width: 110px;
    max-width: 150px;
    height: 42px;
    padding: 0 9px;
    border: 1px solid var(--border, #334155);
    border-radius: 8px;
    background: var(--surface, #111827);
    color: inherit;
    font-size: 11px;
  }

  /* Activity history card */
  .audit-log-table-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    margin-bottom: 15px;
  }

  .audit-log-table-header h3 {
    margin: 0;
    font-size: 16px;
  }

  /* Table */
  .audit-table-wrapper {
    width: 100%;
    max-width: 100%;
    overflow-x: auto;
    overflow-y: hidden;
    border-radius: 8px;
    scrollbar-width: thin;
  }

  .audit-log-table {
    width: 100%;
    min-width: 900px;
    table-layout: fixed;
    border-collapse: collapse;
    text-align: left;
  }

  .audit-log-table th {
    padding: 13px 9px;
    font-size: 10px;
    font-weight: 650;
    text-transform: uppercase;
    letter-spacing: .045em;
    color: var(--muted, #94a3b8);
    border-bottom: 1px solid var(--border, #334155);
    white-space: nowrap;
  }

  .audit-log-table td {
    padding: 12px 9px;
    border-bottom: 1px solid var(--border, #334155);
    font-size: 11px;
    vertical-align: middle;
    min-width: 0;
  }

  .audit-log-table tbody tr {
    transition: background .15s ease;
  }

  .audit-log-table tbody tr:hover {
    background: rgba(99,102,241,.045);
  }

  /* Column widths */
  .audit-log-table th:nth-child(1),
  .audit-log-table td:nth-child(1) {
    width: 27%;
  }

  .audit-log-table th:nth-child(2),
  .audit-log-table td:nth-child(2) {
    width: 9%;
  }

  .audit-log-table th:nth-child(3),
  .audit-log-table td:nth-child(3) {
    width: 9%;
  }

  .audit-log-table th:nth-child(4),
  .audit-log-table td:nth-child(4) {
    width: 15%;
  }

  .audit-log-table th:nth-child(5),
  .audit-log-table td:nth-child(5) {
    width: 18%;
  }

  .audit-log-table th:nth-child(6),
  .audit-log-table td:nth-child(6) {
    width: 9%;
  }

  .audit-log-table th:nth-child(7),
  .audit-log-table td:nth-child(7) {
    width: 13%;
  }

  /* Activity details */
  .audit-resource,
  .audit-user {
    display: flex;
    flex-direction: column;
    gap: 4px;
    width: 100%;
    max-width: 100%;
    min-width: 0;
  }

  .audit-resource strong,
  .audit-user strong {
    font-size: 11px;
    font-weight: 650;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  .audit-resource span,
  .audit-user span {
    display: block;
    max-width: 100%;
    font-size: 10px;
    line-height: 1.5;
    color: var(--muted, #94a3b8);
    white-space: normal;
    overflow-wrap: anywhere;
  }

  /* User information */
  .audit-user {
    flex-direction: row;
    align-items: center;
    gap: 7px;
  }

  .audit-user div {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  /* Action, module and sequence badges */
  .audit-action,
  .audit-module,
  .audit-sequence {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 5px 8px;
    border-radius: 6px;
    font-size: 9px;
    font-weight: 700;
    background: var(--surface-secondary, #1e293b);
    white-space: nowrap;
  }

  .audit-action.create {
    color: #22c55e;
  }

  .audit-action.update {
    color: #60a5fa;
  }

  .audit-action.delete {
    color: #f87171;
  }

  .audit-action.download {
    color: #fbbf24;
  }

  /* Date */
  .audit-date {
    display: flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
    font-size: 10px;
  }

  /* Pagination */
  .audit-pagination {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    padding-top: 17px;
    font-size: 11px;
    color: var(--muted, #94a3b8);
  }

  .audit-pagination div {
    display: flex;
    gap: 8px;
  }

  .audit-pagination button {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 8px 11px;
    border: 1px solid var(--border, #334155);
    border-radius: 7px;
    background: transparent;
    color: inherit;
    cursor: pointer;
    font-size: 11px;
  }

  .audit-pagination button:hover:not(:disabled) {
    border-color: #6366f1;
    background: rgba(99,102,241,.1);
  }

  /* Empty state */
  .audit-empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 55px 15px;
    color: var(--muted, #94a3b8);
    text-align: center;
  }

  .audit-empty-state strong {
    color: inherit;
  }

  .audit-empty-state p {
    margin: 0;
    font-size: 13px;
  }

  /* Loading animation */
  .audit-spin {
    animation: audit-spin 1s linear infinite;
  }

  @keyframes audit-spin {
    to {
      transform: rotate(360deg);
    }
  }

  /* Detail modal */
  .audit-modal-overlay {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 18px;
    background: rgba(0,0,0,.65);
  }

  .audit-detail-modal {
    width: min(760px, 100%);
    max-height: 90vh;
    overflow: auto;
    border-radius: 13px;
    background: #111827;
    color: #e5e7eb;
    box-shadow: 0 20px 60px rgba(0,0,0,.4);
  }

  .audit-detail-modal h3,
  .audit-detail-modal h4,
  .audit-detail-modal strong {
    color: #f9fafb;
  }

  .audit-detail-modal label,
  .audit-detail-modal .audit-modal-header span {
    color: #9ca3af;
  }

  .audit-detail-modal p {
    color: #d1d5db;
  }

  .audit-detail-modal .audit-action {
    background: #1e293b;
  }

  .audit-detail-modal .audit-hash-section,
  .audit-detail-modal .audit-snapshot-section pre {
    background: #1f2937;
    color: #e5e7eb;
  }

  .audit-detail-modal code {
    color: #93c5fd;
  }

  .audit-detail-modal .audit-close-button {
    color: #e5e7eb;
  }

  .audit-modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 19px;
    border-bottom: 1px solid #334155;
  }

  .audit-modal-header span {
    font-size: 10px;
    letter-spacing: .08em;
    color: #9ca3af;
  }

  .audit-modal-header h3 {
    margin: 5px 0 0;
    font-size: 17px;
  }

  .audit-close-button {
    display: flex;
    flex-shrink: 0;
    border: 0;
    background: transparent;
    color: inherit;
    cursor: pointer;
  }

  .audit-detail-body {
    padding: 19px;
  }

  .audit-detail-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0,1fr));
    gap: 18px;
  }

  .audit-detail-grid > div {
    display: flex;
    flex-direction: column;
    gap: 7px;
    min-width: 0;
  }

  .audit-detail-grid label,
  .audit-description label,
  .audit-hash-section label {
    font-size: 11px;
    color: #9ca3af;
  }

  .audit-detail-grid strong {
    font-size: 12px;
  }

  .audit-break {
    overflow-wrap: anywhere;
  }

  .audit-description {
    margin-top: 20px;
    padding-top: 16px;
    border-top: 1px solid #334155;
  }

  .audit-description p {
    font-size: 12px;
    line-height: 1.6;
    margin: 7px 0 14px;
  }

  .audit-hash-section {
    display: flex;
    flex-direction: column;
    gap: 9px;
    margin-top: 18px;
    padding: 15px;
    border-radius: 9px;
    background: #1f2937;
  }

  .audit-hash-section h4,
  .audit-snapshot-section h4 {
    display: flex;
    align-items: center;
    gap: 7px;
    margin: 0 0 5px;
    font-size: 13px;
  }

  .audit-hash-section code {
    display: block;
    overflow-wrap: anywhere;
    font-size: 10px;
    line-height: 1.6;
  }

  .audit-snapshot-section {
    margin-top: 20px;
  }

  .audit-snapshot-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;
  }

  .audit-snapshot-heading h4 {
    margin: 0;
  }

  .audit-snapshot-heading p {
    margin: 5px 0 0;
    color: #9ca3af;
    font-size: 11px;
  }

  .audit-change-count {
    flex-shrink: 0;
    padding: 5px 9px;
    border: 1px solid rgba(96, 165, 250, .3);
    border-radius: 20px;
    color: #93c5fd;
    background: rgba(59, 130, 246, .1);
    font-size: 10px;
    font-weight: 700;
  }

  .audit-change-table {
    overflow: hidden;
    border: 1px solid #334155;
    border-radius: 9px;
  }

  .audit-change-header,
  .audit-change-row {
    display: grid;
    grid-template-columns: minmax(105px, .7fr) minmax(0, 1fr) minmax(0, 1fr);
    gap: 10px;
    align-items: start;
    padding: 11px 12px;
  }

  .audit-change-header {
    background: #1f2937;
    color: #9ca3af;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: .04em;
  }

  .audit-change-row {
    border-top: 1px solid #334155;
    background: rgba(15, 23, 42, .45);
  }

  .audit-change-row > strong {
    font-size: 11px;
    overflow-wrap: anywhere;
  }

  .audit-change-row pre {
    min-width: 0;
    max-height: 180px;
    overflow: auto;
    margin: 0;
    padding: 7px 8px;
    border-radius: 6px;
    background: rgba(15, 23, 42, .65);
    color: #cbd5e1;
    font-size: 10px;
    line-height: 1.55;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .audit-change-row.is-changed {
    background: rgba(59, 130, 246, .08);
  }

  .audit-change-row.is-changed > strong {
    color: #93c5fd;
  }

  .audit-change-row.is-changed pre:last-child {
    border: 1px solid rgba(34, 197, 94, .28);
    background: rgba(34, 197, 94, .07);
    color: #86efac;
  }

  .audit-change-row.is-added {
    background: rgba(34, 197, 94, .06);
  }

  .audit-change-row.is-removed {
    background: rgba(248, 113, 113, .06);
  }

  .audit-change-row.is-added > strong,
  .audit-change-row.is-added pre:last-child {
    color: #86efac;
  }

  .audit-change-row.is-removed > strong,
  .audit-change-row.is-removed pre:first-of-type {
    color: #fca5a5;
  }

  .audit-no-snapshot {
    padding: 18px;
    border: 1px dashed #475569;
    border-radius: 8px;
    color: #9ca3af;
    font-size: 12px;
    text-align: center;
  }

  .audit-snapshot-section pre {
    max-height: 250px;
    overflow: auto;
    padding: 13px;
    border-radius: 8px;
    background: #1f2937;
    color: #e5e7eb;
    font-size: 11px;
    line-height: 1.6;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    margin: 10px 0 18px;
  }

  .audit-modal-footer {
    display: flex;
    justify-content: flex-end;
    padding: 15px 19px;
    border-top: 1px solid #334155;
  }

  /* Tablet */
  @media (max-width: 900px) {
    .audit-log-toolbar {
      align-items: flex-start;
    }

    .audit-log-actions {
      width: 100%;
      justify-content: flex-start;
      margin-left: 0;
    }

    .audit-log-filters {
      align-items: stretch;
    }

    .audit-search {
      flex-basis: 100%;
    }

    .audit-log-filters select,
    .audit-log-filters input[type="date"] {
      flex: 1 1 130px;
      max-width: none;
    }
  }

  /* Mobile */
  @media (max-width: 700px) {
    .audit-detail-grid {
      grid-template-columns: 1fr;
    }

    .audit-change-header,
    .audit-change-row {
      grid-template-columns: 1fr 1fr;
    }

    .audit-change-header span:first-child,
    .audit-change-row > strong {
      grid-column: 1 / -1;
    }

    .audit-modal-overlay {
      padding: 8px;
    }

    .audit-detail-modal {
      max-height: 94vh;
    }

    .audit-log-actions {
      justify-content: stretch;
    }

    .audit-log-actions button {
      flex: 1;
    }

    .audit-pagination {
      align-items: flex-start;
      flex-direction: column;
    }
  }

  @media (max-width: 480px) {
    .audit-log-filters > * {
      flex: 1 1 100%;
      max-width: 100%;
    }

    .audit-search {
      min-width: 100%;
    }

    .audit-log-actions button {
      min-width: 0;
      padding: 9px 10px;
    }

    .audit-detail-body {
      padding: 13px;
    }
  }
    .audit-integrity-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 22px;
  margin-top: 12px;
}

.audit-integrity-stats span {
  font-size: 12px;
  color: var(--muted, #94a3b8);
}

.audit-integrity-stats b {
  color: #e2e8f0;
}

.audit-legacy-warning {
  margin-top: 12px !important;
  padding: 9px 12px;
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: 7px;
  background: rgba(245, 158, 11, 0.08);
  color: #fbbf24 !important;
  font-size: 12px !important;
}
`}</style>

    </>
  );
}
