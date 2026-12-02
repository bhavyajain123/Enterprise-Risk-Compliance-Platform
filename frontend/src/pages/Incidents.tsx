
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Plus,
  Search,
  X,
  Save,
  ShieldCheck,
  CheckCircle2,
  Gauge,
  ClipboardList,
  Pencil,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { incidentService, type ApiIncident, type IncidentStatus, type IncidentSeverity, type IncidentPriority } from "../services/incidentService";
import { userService, type OrganizationMember } from "../services/userService";
import {
  Button,
  PageHeading,
  StatCard,
  Status,
} from "../components/ui/Primitives";
import { useDebounce } from "../hooks/useDebounce";

export default function Incidents() {
  const [items, setItems] = useState<ApiIncident[]>([]);
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [severity, setSeverity] = useState("All");
  const [priority, setPriority] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<ApiIncident | null>(null);
  const [editing, setEditing] = useState<ApiIncident | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Security");
  const [formSeverity, setFormSeverity] = useState<IncidentSeverity>("medium");
  const [formPriority, setFormPriority] = useState<IncidentPriority>("medium");

  const [resolutionNotes, setResolutionNotes] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const q = useDebounce(query);

  const loadIncidents = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await incidentService.list({
        limit: 100,
        page: 1,
      });

      setItems(response.incidents ?? []);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to load incidents";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const loadMembers = async () => {
    try {
      const response = await userService.list();
      setMembers(
        response.filter(
          (member) => member.status === "active" && member.user,
        ),
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to load organization members",
      );
    }
  };

  useEffect(() => {
    loadIncidents();
    loadMembers();
  }, []);

  const filtered = useMemo(() => {
    return items.filter((incident) => {
      const matchesStatus =
        status === "All" || incident.status === status;

      const matchesSeverity =
        severity === "All" || incident.severity === severity;

      const matchesPriority =
        priority === "All" || incident.priority === priority;

      const matchesQuery =
        `${incident.title} ${incident._id} ${incident.category} ${incident.createdBy?.name ?? ""} ${incident.assignedTo?.name ?? ""}`
          .toLowerCase()
          .includes(q.toLowerCase());

      return (
        matchesStatus &&
        matchesSeverity &&
        matchesPriority &&
        matchesQuery
      );
    });
  }, [items, status, severity, priority, q]);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setCategory("Security");
    setFormSeverity("medium");
    setFormPriority("medium");
    setEditing(null);
  };

  const openCreateForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (incident: ApiIncident) => {
    setEditing(incident);
    setTitle(incident.title);
    setDescription(incident.description);
    setCategory(incident.category);
    setFormSeverity(incident.severity);
    setFormPriority(incident.priority);
    setSelected(null);
    setShowForm(true);
  };

  const saveIncident = async () => {
    if (saving) return;

    if (title.trim().length < 3) {
      toast.error("Incident title must contain at least 3 characters");
      return;
    }

    if (description.trim().length < 10) {
      toast.error("Description must contain at least 10 characters");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        title: title.trim(),
        description: description.trim(),
        category,
        severity: formSeverity,
        priority: formPriority,
      };

      if (editing) {
        await incidentService.update(editing._id, payload);
        toast.success("Incident updated successfully");
      } else {
        await incidentService.create(payload);
        toast.success("Incident created successfully");
      }

      setShowForm(false);
      resetForm();
      await loadIncidents();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to save incident",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this incident?")) {
      return;
    }

    try {
      await incidentService.remove(id);

      toast.success("Incident deleted successfully");

      if (selected?._id === id) {
        setSelected(null);
      }

      await loadIncidents();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to delete incident",
      );
    }
  };

  const handleAssign = async (userId: string) => {
    if (!selected || !userId || assigning) return;

    try {
      setAssigning(true);

      const updated = await incidentService.assign(selected._id, userId);

      setSelected(updated);
      await loadIncidents();

      toast.success("Incident assigned successfully");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to assign incident",
      );
    } finally {
      setAssigning(false);
    }
  };

  const handleStatusUpdate = async (nextStatus: IncidentStatus) => {
    if (!selected || updatingStatus) return;

    if (nextStatus === "resolved" && !resolutionNotes.trim()) {
      toast.error("Add resolution notes before resolving the incident");
      return;
    }

    try {
      setUpdatingStatus(true);

      const updated = await incidentService.updateStatus(
        selected._id,
        nextStatus,
        resolutionNotes.trim() || undefined,
      );

      setSelected(updated);
      await loadIncidents();

      toast.success("Incident status updated");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to update status",
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  const total = items.length;
  const critical = items.filter(
    (incident) =>
      incident.severity === "critical" &&
      incident.status !== "closed" &&
      incident.status !== "resolved",
  ).length;
  const investigating = items.filter(
    (incident) => incident.status === "investigating",
  ).length;
  const resolved = items.filter(
    (incident) => incident.status === "resolved",
  ).length;

  return (
    <>
      <PageHeading
        eyebrow="INCIDENT RESPONSE"
        title="Incident management"
        description="Coordinate response, assign owners and maintain evidence."
        action={
          <Button onClick={openCreateForm}>
            <Plus size={16} /> Create incident
          </Button>
        }
      />

      <div className="stats-grid compact-stats">
        <StatCard
          label="Total incidents"
          value={String(total)}
          change="Live records"
          positive
          icon={ClipboardList}
          tone="violet"
          sub="Total incidents in database"
        />

        <StatCard
          label="Critical incidents"
          value={String(critical)}
          change="Critical severity"
          positive={false}
          icon={AlertTriangle}
          tone="red"
          sub="Unresolved critical incidents"
        />

        <StatCard
          label="Under investigation"
          value={String(investigating)}
          change="Investigating"
          positive={false}
          icon={Gauge}
          tone="blue"
          sub="Active response records"
        />

        <StatCard
          label="Resolved incidents"
          value={String(resolved)}
          change="Resolved"
          positive
          icon={CheckCircle2}
          tone="green"
          sub="Successfully resolved"
        />
      </div>

      <section className="panel page-panel">
        <div className="toolbar">
          <div className="search-field">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search incidents, IDs, owners..."
            />
          </div>

          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="All">All statuses</option>
            <option value="open">Open</option>
            <option value="investigating">Investigating</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>

          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
          >
            <option value="All">All severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="All">All priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        {loading && (
          <div className="empty-state">Loading incidents from database...</div>
        )}

        {!loading && error && (
          <div className="empty-state">
            {error}
            <button onClick={loadIncidents}>Retry</button>
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>INCIDENT DETAILS</th>
                    <th>CATEGORY</th>
                    <th>SEVERITY</th>
                    <th>PRIORITY</th>
                    <th>ASSIGNED TO</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {filtered.map((incident) => (
                    <tr key={incident._id}>
                      <td>
                        <button
                          className="table-title"
                          onClick={() => {
                            setSelected(incident);
                            setResolutionNotes(incident.resolutionNotes ?? "");
                          }}
                        >
                          {incident.title}
                          <small>
                            {incident._id} ·{" "}
                            {new Date(incident.createdAt).toLocaleDateString()}
                          </small>
                        </button>
                      </td>

                      <td>{incident.category}</td>
                      <td>
                        <Status status={incident.severity} />
                      </td>
                      <td>
                        <Status status={incident.priority} />
                      </td>
                      <td>
                        {incident.assignedTo?.name ||
                          incident.assignedTo?.email ||
                          "Unassigned"}
                      </td>
                      <td>
                        <Status status={incident.status} />
                      </td>
                      <td>
                        <button
                          className="row-action"
                          onClick={() => {
                            setSelected(incident);
                            setResolutionNotes(incident.resolutionNotes ?? "");
                          }}
                        >
                          View
                        </button>

                        <button
                          className="row-action danger"
                          onClick={() => handleDelete(incident._id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filtered.length === 0 && (
                <div className="empty-state">
                  No incidents found in your organization.
                </div>
              )}
            </div>

            <div className="table-foot">
              <span>
                Showing {filtered.length} incident records · Live database
              </span>
              <span>Page 1 of 1</span>
            </div>
          </>
        )}
      </section>

      {showForm && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setShowForm(false);
            resetForm();
          }}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h3>{editing ? "Update incident" : "Create incident"}</h3>
                <p>
                  {editing
                    ? "Update the incident details."
                    : "Create a new incident in your organization workspace."}
                </p>
              </div>

              <button
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
              >
                <X size={18} />
              </button>
            </div>

            <label>
              Incident title
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Unauthorized database access"
              />
            </label>

            <label>
              Description
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the incident and its impact..."
                rows={4}
              />
            </label>

            <label>
              Category
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {[
                  "Security",
                  "Data Breach",
                  "Technology",
                  "Operational",
                  "Compliance",
                  "Financial",
                  "Third-party",
                  "Other",
                ].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Severity
              <select
                value={formSeverity}
                onChange={(e) =>
                  setFormSeverity(e.target.value as IncidentSeverity)
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </label>

            <label>
              Priority
              <select
                value={formPriority}
                onChange={(e) =>
                  setFormPriority(e.target.value as IncidentPriority)
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>

            <div className="modal-actions">
              <Button
                variant="secondary"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>

              <Button onClick={saveIncident} disabled={saving}>
                <Save size={15} />
                {saving ? "Saving..." : editing ? "Update incident" : "Save incident"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {selected && (
        <div
          className="modal-backdrop"
          onClick={() => setSelected(null)}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">{selected._id}</div>
                <h3>{selected.title}</h3>
              </div>

              <button onClick={() => setSelected(null)}>
                <X size={18} />
              </button>
            </div>

            <p className="modal-description">
              {selected.description || "No description available."}
            </p>

            <div className="detail-grid">
              <div>
                <span>Category</span>
                <b>{selected.category}</b>
              </div>

              <div>
                <span>Severity</span>
                <b>{selected.severity}</b>
              </div>

              <div>
                <span>Priority</span>
                <b>{selected.priority}</b>
              </div>

              <div>
                <span>Status</span>
                <b>{selected.status}</b>
              </div>

              <div>
                <span>Created by</span>
                <b>
                  {selected.createdBy?.name ||
                    selected.createdBy?.email ||
                    "Unknown"}
                </b>
              </div>

              <div>
                <span>Created on</span>
                <b>{new Date(selected.createdAt).toLocaleDateString()}</b>
              </div>

              {selected.resolvedAt && (
                <div>
                  <span>Resolved on</span>
                  <b>{new Date(selected.resolvedAt).toLocaleDateString()}</b>
                </div>
              )}

              {selected.closedAt && (
                <div>
                  <span>Closed on</span>
                  <b>{new Date(selected.closedAt).toLocaleDateString()}</b>
                </div>
              )}
            </div>

            <div className="incident-section">
              <label>
                <UserRound size={15} /> Assign to organization member
                <select
                  value={selected.assignedTo?._id ?? ""}
                  disabled={assigning || selected.status === "closed"}
                  onChange={(e) => handleAssign(e.target.value)}
                >
                  <option value="" disabled>
                    {selected.assignedTo ? "Select member" : "Not assigned"}
                  </option>

                  {members.map((member) => (
                    <option
                      key={member._id}
                      value={member.user?._id}
                    >
                      {member.user?.name} ({member.role})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="incident-section">
              <label>
                Resolution notes
                <textarea
                  rows={3}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Add investigation or resolution notes..."
                  disabled={selected.status === "closed"}
                />
              </label>

              <label>
                Update status
                <select
                  value={selected.status}
                  disabled={updatingStatus || selected.status === "closed"}
                  onChange={(e) =>
                    handleStatusUpdate(e.target.value as IncidentStatus)
                  }
                >
                  <option value="open">Open</option>
                  <option value="investigating">Investigating</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </label>
            </div>

            {selected.resolutionNotes && (
              <div className="incident-section">
                <span className="detail-label">Saved resolution notes</span>
                <p className="modal-description">
                  {selected.resolutionNotes}
                </p>
              </div>
            )}

            <div className="modal-actions">
              <Button
                variant="secondary"
                onClick={() => openEditForm(selected)}
                disabled={selected.status === "closed"}
              >
                <Pencil size={15} /> Edit
              </Button>

              <Button
                variant="secondary"
                onClick={() => handleDelete(selected._id)}
              >
                <Trash2 size={15} /> Delete
              </Button>

              <Button onClick={() => setSelected(null)}>Done</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
