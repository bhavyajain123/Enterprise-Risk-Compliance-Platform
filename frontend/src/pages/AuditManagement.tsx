
import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  Pencil,
  Trash2,
} from "lucide-react";
import {toast} from "sonner";

import {
  PageHeading,
  Button,
  StatCard,
} from "../components/ui/Primitives";

import {
  auditService,
  type ApiAudit,
  type AuditPayload,
  type AuditFramework,
  type AuditStatus,
} from "../services/auditService";

const frameworks: AuditFramework[] = [
  "ISO 27001",
  "GDPR",
  "DPDP",
  "SOC 2",
];

const statusOptions: AuditStatus[] = [
  "planned",
  "in-progress",
  "completed",
  "cancelled",
];

const initialForm: AuditPayload = {
  title: "",
  framework: "ISO 27001",
  scope: "",
  auditor: "",
  startDate: "",
  endDate: "",
  findings: "",
};

const formatDate = (date: string) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStatusLabel = (status: string) => {
  const labels: Record<string, string> = {
    planned: "Planned",
    "in-progress": "In Progress",
    completed: "Completed",
    cancelled: "Cancelled",
  };

  return labels[status] || status;
};

function AuditManagement() {
  const [audits, setAudits] = useState<ApiAudit[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const [search, setSearch] = useState("");
  const [framework, setFramework] = useState("");
  const [status, setStatus] = useState("");
const [editingAudit, setEditingAudit] = useState<ApiAudit | null>(null);


  const [form, setForm] = useState<AuditPayload>(initialForm);

  const [pagination, setPagination] = useState({
    totalRecords: 0,
    currentPage: 1,
    pageSize: 10,
    totalPages: 0,
  });

  const fetchAudits = async (page = 1) => {
    try {
      setLoading(true);

      const result = await auditService.listAudits({
        page,
        limit: 10,
        search: search.trim() || undefined,
        framework: framework || undefined,
        status: status || undefined,
      });

      setAudits(result.audits || []);
      setPagination(
        result.pagination || {
          totalRecords: 0,
          currentPage: 1,
          pageSize: 10,
          totalPages: 0,
        }
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to fetch audits"
      );
      setAudits([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAudits(1);
  }, [search, framework, status]);

  const plannedCount = audits.filter(
    (audit) => audit.status === "planned"
  ).length;

  const activeCount = audits.filter(
    (audit) => audit.status === "in-progress"
  ).length;

  const completedCount = audits.filter(
    (audit) => audit.status === "completed"
  ).length;
const handleSaveAudit = async (
  event: React.FormEvent<HTMLFormElement>
) => {
  event.preventDefault();

  if (new Date(form.endDate) < new Date(form.startDate)) {
    toast.error("End date cannot be before start date");
    return;
  }

  try {
    setSaving(true);

    if (editingAudit) {
      await auditService.updateAudit(editingAudit._id, {
        ...form,
        findings: form.findings || "",
      });

      toast.success("Audit updated successfully");
    } else {
      await auditService.createAudit({
        ...form,
        findings: form.findings || "",
      });

      toast.success("Audit created successfully");
    }

    setShowModal(false);
    setEditingAudit(null);
    setForm(initialForm);

    await fetchAudits(1);
  } catch (error) {
    toast.error(
      error instanceof Error
        ? error.message
        : "Unable to save audit"
    );
  } finally {
    setSaving(false);
  }
};

  const handleStatusChange = async (
    audit: ApiAudit,
    nextStatus: AuditStatus
  ) => {
    try {
      await auditService.updateAudit(audit._id, {
        status: nextStatus,
      });

      toast.success("Audit status updated");

      await fetchAudits(pagination.currentPage);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update audit"
      );
    }
  };
  const handleEditAudit = (audit: ApiAudit) => {
  setEditingAudit(audit);

  setForm({
    title: audit.title,
    framework: audit.framework,
    scope: audit.scope,
    auditor: audit.auditor,
    startDate: audit.startDate
      ? new Date(audit.startDate).toISOString().split("T")[0]
      : "",
    endDate: audit.endDate
      ? new Date(audit.endDate).toISOString().split("T")[0]
      : "",
    findings: audit.findings || "",
  });

  setShowModal(true);
};

const handleDeleteAudit = async (audit: ApiAudit) => {
  const confirmed = window.confirm(
    `Are you sure you want to delete "${audit.title}"? This action cannot be undone.`
  );

  if (!confirmed) return;

  try {
    await auditService.deleteAudit(audit._id);

    toast.success("Audit deleted successfully");

    await fetchAudits(
      audits.length === 1 && pagination.currentPage > 1
        ? pagination.currentPage - 1
        : pagination.currentPage
    );
  } catch (error) {
    toast.error(
      error instanceof Error
        ? error.message
        : "Unable to delete audit"
    );
  }
};

  const updateForm = (
    field: keyof AuditPayload,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  return (
    <>
      <PageHeading
        eyebrow="GOVERNANCE & ASSURANCE"
        title="Audit Management"
        description="Plan audits, monitor execution and manage audit activities across your organization."
        action={
          <Button onClick={() => setShowModal(true)}>
            <Plus size={16} />
            Create Audit
          </Button>
        }
      />

      <div className="stats-grid compact-stats">


<StatCard
  label="Planned audits"
  value={String(plannedCount)}
  change="Awaiting execution"
  icon={CalendarDays}
  tone="blue"
  sub="awaiting execution"
/>

        <StatCard
  label="Completed Audits"
  value={String(completedCount)}
  change="Completed audits"
  icon={ShieldCheck}
  tone="green"
  sub="Audits completed"
/>
<StatCard
  label="Active Audits"
  value={String(activeCount)}
  change="Currently in progress"
  icon={ShieldCheck}
  tone="blue"
  sub="Audits in progress"
/>

<StatCard
  label="Completed Audits"
  value={String(completedCount)}
  change="Successfully completed"
  icon={ShieldCheck}
  tone="green"
  sub="Audits completed"
/>
      </div>

      <section className="panel page-panel">
        <div className="panel-head">
          <div>
            <h3>Audit register</h3>
            <p>
              View and manage your organization's audits
            </p>
          </div>

          <Button
            variant="secondary"
            onClick={() => fetchAudits(pagination.currentPage)}
          >
            <RefreshCw size={14} />
            Refresh
          </Button>
        </div>

        <div
          style={{
            display: "flex",
            gap: "12px",
            flexWrap: "wrap",
            marginBottom: "20px",
          }}
        >
          <div
            style={{
              position: "relative",
              flex: "1",
              minWidth: "200px",
            }}
          >
            <Search
              size={16}
              style={{
                position: "absolute",
                left: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                opacity: 0.6,
              }}
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search audits..."
              style={{
                width: "100%",
                padding: "11px 12px 11px 38px",
                borderRadius: "8px",
                border: "1px solid var(--border, #ddd)",
                background: "var(--surface, transparent)",
                color: "inherit",
              }}
            />
          </div>

          <select
            value={framework}
            onChange={(event) => setFramework(event.target.value)}
            style={{
              padding: "10px",
              borderRadius: "8px",
              border: "1px solid var(--border, #ddd)",
              background: "var(--surface, transparent)",
              color: "inherit",
            }}
          >
            <option value="">All frameworks</option>
            {frameworks.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            style={{
              padding: "10px",
              borderRadius: "8px",
              border: "1px solid var(--border, #ddd)",
              background: "var(--surface, transparent)",
              color: "inherit",
            }}
          >
            <option value="">All statuses</option>
            {statusOptions.map((item) => (
              <option key={item} value={item}>
                {getStatusLabel(item)}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="empty-state">
            Loading audits...
          </div>
        ) : audits.length === 0 ? (
          <div className="empty-state">
            <ClipboardCheck size={32} />
            <h3>No audits found</h3>
            <p>
              Create your first audit or change the search filters.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>AUDIT</th>
                  <th>FRAMEWORK</th>
                  <th>AUDITOR</th>
                  <th>START DATE</th>
                  <th>END DATE</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>


<tbody>
  {audits.map((audit) => (
    <tr key={audit._id}>
      {/* Audit */}
      <td>
        <b>{audit.title}</b>
        <div
          style={{
            fontSize: "12px",
            opacity: 0.65,
            marginTop: "4px",
          }}
        >
          {audit.scope}
        </div>
      </td>

      {/* Framework */}
      <td>{audit.framework}</td>

      {/* Auditor */}
      <td>{audit.auditor}</td>

      {/* Start Date */}
      <td>{formatDate(audit.startDate)}</td>

      {/* End Date */}
      <td>{formatDate(audit.endDate)}</td>

      {/* Status */}
      <td>
        <select
          value={audit.status}
          onChange={(event) =>
            handleStatusChange(
              audit,
              event.target.value as AuditStatus
            )
          }
          style={{
            padding: "7px",
            borderRadius: "7px",
            border: "1px solid var(--border, #ddd)",
            background: "var(--surface, transparent)",
            color: "inherit",
          }}
        >
          {statusOptions.map((item) => (
            <option key={item} value={item}>
              {getStatusLabel(item)}
            </option>
          ))}
        </select>
      </td>

      {/* Actions */}
      <td>
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            onClick={() => handleEditAudit(audit)}
            title="Edit audit"
            style={{
              padding: "8px",
              borderRadius: "7px",
              border: "1px solid var(--border, #ddd)",
              background: "var(--surface, transparent)",
              color: "inherit",
              cursor: "pointer",
            }}
          >
            <Pencil size={15} />
          </button>

          <button
            type="button"
            onClick={() => handleDeleteAudit(audit)}
            title="Delete audit"
            style={{
              padding: "8px",
              borderRadius: "7px",
              border: "1px solid rgba(239,68,68,0.3)",
              background: "rgba(239,68,68,0.08)",
              color: "#ef4444",
              cursor: "pointer",
            }}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </td>
    </tr>
  ))}
</tbody>

            </table>
          </div>
        )}

        {!loading && pagination.totalPages > 1 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: "20px",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <span style={{ fontSize: "13px", opacity: 0.7 }}>
              Page {pagination.currentPage} of {pagination.totalPages}
            </span>

            <div style={{ display: "flex", gap: "8px" }}>
           <Button
  variant="secondary"
  onClick={() => fetchAudits(pagination.currentPage - 1)}
>
  Previous
</Button>
              

           <Button
  variant="secondary"
  onClick={() => fetchAudits(pagination.currentPage + 1)}
>
  Next
</Button>
            </div>
          </div>
        )}
      </section>

      {showModal && (
        <div
          onClick={() => !saving && setShowModal(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            overflowY: "auto",
          }}
        >
          <div
            className="panel"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "650px",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "24px",
            }}
          >
            <div className="panel-head">
              <div>
                <h3>{editingAudit ? "Edit audit" : "Create new audit"}</h3>
                <p>Enter the audit planning details</p>
              </div>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                
                aria-label="Close modal"
                style={{
                  border: "none",
                  background: "transparent",
                  color: "inherit",
                  cursor: "pointer",
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveAudit}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "16px",
                }}
              >
                <label className="form-label">
                  Audit title *
                  <input
                    required
                    minLength={3}
                    value={form.title}
                    onChange={(event) =>
                      updateForm("title", event.target.value)
                    }
                    placeholder="e.g. Annual Security Audit"
                  />
                </label>

                <label className="form-label">
                  Framework *
                  <select
                    value={form.framework}
                    onChange={(event) =>
                      updateForm("framework", event.target.value)
                    }
                    required
                  >
                    {frameworks.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="form-label">
                  Auditor *
                  <input
                    required
                    minLength={2}
                    value={form.auditor}
                    onChange={(event) =>
                      updateForm("auditor", event.target.value)
                    }
                    placeholder="Auditor name"
                  />
                </label>

                <label className="form-label">
                  Start date *
                  <input
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(event) =>
                      updateForm("startDate", event.target.value)
                    }
                  />
                </label>

                <label className="form-label">
                  End date *
                  <input
                    type="date"
                    required
                    min={form.startDate || undefined}
                    value={form.endDate}
                    onChange={(event) =>
                      updateForm("endDate", event.target.value)
                    }
                  />
                </label>
              </div>

              <label className="form-label">
                Audit scope *
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={form.scope}
                  onChange={(event) =>
                    updateForm("scope", event.target.value)
                  }
                  placeholder="Describe the systems, departments or processes covered..."
                />
              </label>

              <label className="form-label">
                Initial findings / notes
                <textarea
                  rows={3}
                  value={form.findings}
                  onChange={(event) =>
                    updateForm("findings", event.target.value)
                  }
                  placeholder="Optional notes"
                />
              </label>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  marginTop: "20px",
                }}
              >
<Button
  type="button"
  variant="secondary"
  onClick={() => setShowModal(false)}
>
  Cancel
</Button>

<Button type="submit" disabled={saving}>
  {saving
    ? "Saving..."
    : editingAudit
      ? "Update Audit"
      : "Create Audit"}
</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default AuditManagement;
