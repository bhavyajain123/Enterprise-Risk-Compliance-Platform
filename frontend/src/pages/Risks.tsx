
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Plus,
  Search,
  SlidersHorizontal,
  X,
  Save,
  Gauge,
  ShieldCheck,
  CheckCircle2,
  Download,
} from "lucide-react";
import { toast } from "sonner";
import { riskService, type ApiRisk, type RiskPrediction } from "../services/riskService";
import {
  Button,
  PageHeading,
  StatCard,
  Status,
} from "../components/ui/Primitives";
import { useDebounce } from "../hooks/useDebounce";

type RiskStatus = ApiRisk["status"];

export default function Risks() {
  const [items, setItems] = useState<ApiRisk[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [severity, setSeverity] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<ApiRisk | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Cybersecurity");
  const [likelihood, setLikelihood] = useState("3");
  const [impact, setImpact] = useState("3");
  const [showPrediction, setShowPrediction] = useState(false);
  const [predicting, setPredicting] = useState(false);
  const [prediction, setPrediction] = useState<RiskPrediction | null>(null);

  const [predictionInput, setPredictionInput] = useState({
    likelihood: "3",
    impact: "3",
    control_effectiveness: "0.6",
    exposure_days: "30",
    financial_exposure: "100000",
    incident_count: "0",
  });
  const q = useDebounce(query);

  const loadRisks = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await riskService.list({
        limit: 100,
        page: 1,
      });

      setItems(response.risks ?? []);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to load risks";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRisks();
  }, []);

  const filtered = useMemo(() => {
    return items.filter((r) => {
      const matchesStatus =
        status === "All" || r.status === status;

      const matchesSeverity =
        severity === "All" ||
        r.severity === severity.toLowerCase();

      const matchesQuery =
        `${r.title} ${r._id} ${r.category} ${r.createdBy?.name ?? ""}`
          .toLowerCase()
          .includes(q.toLowerCase());

      return matchesStatus && matchesSeverity && matchesQuery;
    });
  }, [items, status, severity, q]);

    const runPrediction = async () => {
    if (predicting) return;

    try {
      setPredicting(true);
      setPrediction(null);

      const result = await riskService.predict({
        likelihood: Number(predictionInput.likelihood),
        impact: Number(predictionInput.impact),
        control_effectiveness: Number(predictionInput.control_effectiveness),
        exposure_days: Number(predictionInput.exposure_days),
        financial_exposure: Number(predictionInput.financial_exposure),
        incident_count: Number(predictionInput.incident_count),
      });

      setPrediction(result);
      toast.success("Risk assessment completed");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to generate risk prediction"
      );
    } finally {
      setPredicting(false);
    }
  };

  const save = async () => {
    if (saving) return;
    if (title.trim().length < 3) {
      toast.error("Enter a valid risk title");
      return;
    }

    if (description.trim().length < 10) {
      toast.error("Description must contain at least 10 characters");
      return;
    }

    try {
      setSaving(true);

      await riskService.create({
        title: title.trim(),
        description: description.trim(),
        category,
        likelihood: Number(likelihood),
        impact: Number(impact),
      });

      toast.success("Risk created successfully");

      setShowForm(false);
      setTitle("");
      setDescription("");
      setCategory("Cybersecurity");
      setLikelihood("3");
      setImpact("3");

      await loadRisks();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to create risk"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this risk?")) {
      return;
    }

    try {
      await riskService.remove(id);

      toast.success("Risk deleted successfully");

      if (selected?._id === id) {
        setSelected(null);
      }

      await loadRisks();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to delete risk"
      );
    }
  };

  const handleStatusUpdate = async (nextStatus: RiskStatus) => {
    if (!selected) return;

    try {
      const updated = await riskService.update(selected._id, {
        status: nextStatus,
      });

      setSelected(updated);
      await loadRisks();

      toast.success("Risk status updated");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to update status"
      );
    }
  };

  const total = items.length;
  const critical = items.filter(
    (r) => r.severity === "critical" && r.status !== "closed"
  ).length;
  const inProgress = items.filter(
    (r) => r.status === "in-progress"
  ).length;
  const mitigated = items.filter(
    (r) => r.status === "mitigated"
  ).length;

  return (
    <>
      <PageHeading
        eyebrow="RISK INTELLIGENCE"
        title="Risk management"
        description="Identify, assess, prioritize and monitor enterprise risks."
        action={
          <Button onClick={() => setShowForm(true)}>
            <Plus size={16} /> Add new risk
          </Button>
        }
        
      />
            <section className="panel page-panel ai-prediction-panel">
        <div className="modal-head">
          <div>
            <h3>AI Risk Prediction</h3>
            <p>
              Assess risk using likelihood, impact, controls and exposure data.
            </p>
          </div>

          <Button
            variant="secondary"
            onClick={() => setShowPrediction(!showPrediction)}
          >
            <Gauge size={16} />
            {showPrediction ? "Close assessment" : "Assess a risk"}
          </Button>
        </div>

        {showPrediction && (
          <div className="form-grid">
            <label>
              Likelihood (1–5)
              <select
                value={predictionInput.likelihood}
                onChange={(e) =>
                  setPredictionInput({
                    ...predictionInput,
                    likelihood: e.target.value,
                  })
                }
              >
                {[1, 2, 3, 4, 5].map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>

            <label>
              Impact (1–5)
              <select
                value={predictionInput.impact}
                onChange={(e) =>
                  setPredictionInput({
                    ...predictionInput,
                    impact: e.target.value,
                  })
                }
              >
                {[1, 2, 3, 4, 5].map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>

            <label>
              Control Effectiveness (0–1)
              <input
                type="number"
                min="0"
                max="1"
                step="0.1"
                value={predictionInput.control_effectiveness}
                onChange={(e) =>
                  setPredictionInput({
                    ...predictionInput,
                    control_effectiveness: e.target.value,
                  })
                }
              />
            </label>

            <label>
              Exposure Days
              <input
                type="number"
                min="0"
                value={predictionInput.exposure_days}
                onChange={(e) =>
                  setPredictionInput({
                    ...predictionInput,
                    exposure_days: e.target.value,
                  })
                }
              />
            </label>

            <label>
              Financial Exposure
              <input
                type="number"
                min="0"
                value={predictionInput.financial_exposure}
                onChange={(e) =>
                  setPredictionInput({
                    ...predictionInput,
                    financial_exposure: e.target.value,
                  })
                }
              />
            </label>

            <label>
              Incident Count
              <input
                type="number"
                min="0"
                value={predictionInput.incident_count}
                onChange={(e) =>
                  setPredictionInput({
                    ...predictionInput,
                    incident_count: e.target.value,
                  })
                }
              />
            </label>

            <div>
              <Button onClick={runPrediction} disabled={predicting}>
                <Gauge size={16} />
                {predicting ? "Assessing..." : "Generate prediction"}
              </Button>
            </div>
          </div>
        )}

        {prediction && (
          <div className="detail-grid">
            <div>
              <span>Predicted risk score</span>
              <b>{prediction.score}/100</b>
            </div>

            <div>
              <span>Risk level</span>
              <b>{prediction.level}</b>
            </div>

            <div>
              <span>Contributing factors</span>
              <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {JSON.stringify(prediction.factors ?? [], null, 2)}
              </pre>
            </div>
          </div>
        )}
      </section>

      <div className="stats-grid compact-stats">
        <StatCard
          label="Total identified"
          value={String(total)}
          change="Live records"
          positive
          icon={ShieldCheck}
          tone="violet"
          sub="Total risks in database"
        />

        <StatCard
          label="Critical exposure"
          value={String(critical)}
          change="Critical risks"
          positive={false}
          icon={AlertTriangle}
          tone="red"
          sub="Open critical risks"
        />

        <StatCard
          label="Under mitigation"
          value={String(inProgress)}
          change="In progress"
          positive
          icon={Gauge}
          tone="blue"
          sub="Active risk records"
        />

        <StatCard
          label="Mitigated risks"
          value={String(mitigated)}
          change="Mitigated"
          positive
          icon={CheckCircle2}
          tone="green"
          sub="Currently mitigated"
        />
      </div>

      <section className="panel page-panel">
        <div className="toolbar">
          <div className="search-field">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search risks, IDs, owners..."
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="All">All statuses</option>
            <option value="open">Open</option>
            <option value="in-progress">In progress</option>
            <option value="mitigated">Mitigated</option>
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

          <Button variant="secondary">
            <SlidersHorizontal size={15} /> Advanced filters
          </Button>

          <Button
            variant="secondary"
            onClick={() => toast.info("CSV export endpoint is not connected yet.")}
          >
            <Download size={15} /> Export
          </Button>
        </div>

        {loading && (
          <div className="empty-state">Loading risks from database...</div>
        )}

        {!loading && error && (
          <div className="empty-state">
            {error}
            <button onClick={loadRisks}>Retry</button>
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>RISK DETAILS</th>
                    <th>CATEGORY</th>
                    <th>DEPARTMENT</th>
                    <th>OWNER</th>
                    <th>IMPACT</th>
                    <th>SCORE</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {filtered.map((r) => (
                    <tr key={r._id}>
                      <td>
                        <button
                          className="table-title"
                          onClick={() => setSelected(r)}
                        >
                          {r.title}
                          <small>
                            {r._id} ·{" "}
                            {new Date(r.createdAt).toLocaleDateString()}
                          </small>
                        </button>
                      </td>

                      <td>{r.category}</td>
                      <td>Enterprise</td>
                      <td>
                        {r.createdBy?.name ||
                          r.createdBy?.email ||
                          "Unassigned"}
                      </td>
                      <td>{r.impact}/5</td>

                      <td>
                        <span
                          className={`score-pill ${
                            (r.riskScore ?? 0) > 80
                              ? "red"
                              : (r.riskScore ?? 0) > 60
                                ? "orange"
                                : "blue"
                          }`}
                        >
                          {r.riskScore ?? "—"}
                        </span>
                      </td>

                      <td>
                        <Status status={r.status} />
                      </td>

                      <td>
                        <button
                          className="row-action"
                          onClick={() => setSelected(r)}
                        >
                          View
                        </button>

                        <button
                          className="row-action danger"
                          onClick={() => handleDelete(r._id)}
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
                  No risks found in your database.
                </div>
              )}
            </div>

            <div className="table-foot">
              <span>
                Showing {filtered.length} risk records · Live database
              </span>
              <span>Page 1 of 1</span>
            </div>
          </>
        )}
      </section>

      {showForm && (
        <div
          className="modal-backdrop"
          onClick={() => setShowForm(false)}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h3>Create risk record</h3>
                <p>Create a new risk in your organization workspace.</p>
              </div>

              <button onClick={() => setShowForm(false)}>
                <X size={18} />
              </button>
            </div>

            <label>
              Risk title
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Critical vendor access exposure"
              />
            </label>

            <label>
              Description
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the identified risk..."
                rows={3}
              />
            </label>

            <label>
              Category
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {[
                  "Cybersecurity",
                  "Technology",
                  "Regulatory",
                  "Financial",
                  "Operational",
                  "Third-party",
                ].map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Likelihood (1–5)
              <select
                value={likelihood}
                onChange={(e) => setLikelihood(e.target.value)}
              >
                {[1, 2, 3, 4, 5].map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Impact (1–5)
              <select
                value={impact}
                onChange={(e) => setImpact(e.target.value)}
              >
                {[1, 2, 3, 4, 5].map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </select>
            </label>

            <div className="modal-actions">
              <Button
                variant="secondary"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </Button>

<Button onClick={save}>
  <Save size={15} />
  {saving ? "Saving..." : "Save risk"}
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
                <span>Risk score</span>
                <b>{selected.riskScore ?? "—"}</b>
              </div>

              <div>
                <span>Likelihood</span>
                <b>{selected.likelihood}/5</b>
              </div>

              <div>
                <span>Impact</span>
                <b>{selected.impact}/5</b>
              </div>

              <div>
                <span>Category</span>
                <b>{selected.category}</b>
              </div>

              <div>
                <span>Severity</span>
                <b>{selected.severity}</b>
              </div>

              <div>
                <span>Status</span>
                <b>{selected.status}</b>
              </div>
            </div>

            <label>
              Update status
              <select
                value={selected.status}
                onChange={(e) =>
                  handleStatusUpdate(e.target.value as RiskStatus)
                }
              >
                <option value="open">Open</option>
                <option value="in-progress">In progress</option>
                <option value="mitigated">Mitigated</option>
                <option value="closed">Closed</option>
              </select>
            </label>

            <div className="modal-actions">
              <Button onClick={() => setSelected(null)}>Done</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
