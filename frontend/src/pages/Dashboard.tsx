import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  ClipboardCheck,
  ClipboardList,
  Download,
  Gauge,
  Plus,
  ShieldAlert,
  Sparkles,
  MoreHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { dashboardService } from "../services/dashboardService";
import { riskService } from "../services/riskService";
import {
  Button,
  PageHeading,
  StatCard,
  Status,
} from "../components/ui/Primitives";
import {
  ComplianceDonut,
  RiskTrendChart,
} from "../components/charts/RiskCharts";
import {
  incidentService,
  type ApiIncident,
} from "../services/incidentService";


interface DashboardSummary {
  risks: {
    total: number;
    open: number;
    severity: {
      critical: number;
      high: number;
      medium: number;
      low: number;
    };
  };
  compliance: {
    total: number;
    compliant: number;
    nonCompliant: number;
    partiallyCompliant: number;
    notAssessed: number;
  };
  audits: {
    total: number;
    planned: number;
    inProgress: number;
    completed: number;
    cancelled: number;
  };
  findings: {
    total: number;
    open: number;
    inProgress: number;
    resolved: number;
    closed: number;
    severity: {
      critical: number;
      high: number;
    };
  };
}

interface Risk {
  _id: string;
  title: string;
  category: string;
  severity: string;
  status: string;
  riskScore?: number;
  likelihood?: number;
  impact?: number;
  createdBy?: {
    name?: string;
    email?: string;
  };
}
interface RiskTrendItem {
  month: string;
  critical: number;
  high: number;
  medium: number;
}

export default function Dashboard() {
  const navigate = useNavigate();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [risks, setRisks] = useState<Risk[]>([]);
  const [riskTrends, setRiskTrends] = useState<RiskTrendItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
const [incidents, setIncidents] = useState<ApiIncident[]>([]);
useEffect(() => {
  let cancelled = false;

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

const [summaryResponse, risksResponse, trendsResponse] =
  await Promise.all([
    dashboardService.summary(),
    riskService.list({ limit: 4, page: 1 }),
    dashboardService.monthlyRiskTrends(),
  ]);

      if (!summaryResponse.success) {
        throw new Error("Unable to load dashboard summary");
      }

      if (cancelled) return;

      setSummary(summaryResponse);
      const riskList = Array.isArray(risksResponse)
  ? risksResponse
  : Array.isArray(risksResponse?.risks)
    ? risksResponse.risks
    : Array.isArray(risksResponse?.data?.risks)
      ? risksResponse.data.risks
      : Array.isArray(risksResponse?.data)
        ? risksResponse.data
        : [];

setRisks(riskList);
      setRiskTrends(
  (trendsResponse.trends ?? []).map((item: any) => ({
    month: new Date(
      item.year,
      item.month - 1
    ).toLocaleString("en-US", { month: "short" }),

    critical: item.critical ?? 0,
    high: item.high ?? 0,
    medium: item.medium ?? 0,
  }))
);
try {
  const incidentResponse = await incidentService.list({
    limit: 4,
    page: 1,
  });

  if (!cancelled) {
    setIncidents(incidentResponse.incidents ?? []);
  }
} catch (incidentError) {
  if (!cancelled) {
    console.error("Unable to load dashboard incidents:", incidentError);
  }
}
    } catch (err) {
      if (cancelled) return;

      const message =
        err instanceof Error
          ? err.message
          : "Unable to load dashboard";

      setError(message);
      toast.error(message);
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  };

  loadDashboard();

  return () => {
    cancelled = true;
  };
}, []);

  const complianceScore =
    summary && summary.compliance.total > 0
      ? (
          (summary.compliance.compliant / summary.compliance.total) *
          100
        ).toFixed(1)
      : "0.0";

  return (
    <>
      <PageHeading
        eyebrow="RISK & COMPLIANCE OVERVIEW"
        title="Dashboard"
        description="Here's what's happening across your risk and compliance landscape."
        action={
          <>
            <Button
              variant="secondary"
              onClick={() => toast.info("Report export API is not connected yet.")}
            >
              <Download size={15} /> Export report
            </Button>

            <Button onClick={() => navigate("/risks")}>
              <Plus size={16} /> Create risk
            </Button>
          </>
        }
      />

      {error && (
        <div className="panel" style={{ padding: 16, marginBottom: 16 }}>
          <b>Dashboard data could not be loaded.</b>
          <p>{error}</p>
          <Button onClick={() => window.location.reload()}>
            Retry
          </Button>
        </div>
      )}

      <div className="insight-banner">
        <div className="insight-symbol">
          <Sparkles size={20} />
        </div>
        <div>
          <b>AI executive insight</b>
          <p>
            Live risk and compliance information is displayed below.
            AI-generated insights are not connected yet.
          </p>
        </div>
        <button onClick={() => navigate("/assistant")}>
          Explore insight <ArrowUpRight size={14} />
        </button>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Overall risk score"
          value="—"
          change="Not available"
          positive={false}
          icon={Gauge}
          tone="violet"
          sub="Risk score endpoint not configured"
        />

        <StatCard
          label="Active risks"
          value={loading ? "..." : String(summary?.risks.open ?? 0)}
          change={`${summary?.risks.total ?? 0} total`}
          positive={true}
          icon={ShieldAlert}
          tone="orange"
          sub="Currently open risks"
        />

        <StatCard
          label="Compliance score"
          value={loading ? "..." : `${complianceScore}%`}
          change={`${summary?.compliance.compliant ?? 0} compliant`}
          positive={true}
          icon={ClipboardCheck}
          tone="green"
          sub={`${summary?.compliance.total ?? 0} total compliance records`}
        />

        <StatCard
          label="Open critical alerts"
          value={
            loading
              ? "..."
              : String(summary?.risks.severity.critical ?? 0)
          }
          change={`${summary?.findings.open ?? 0} open findings`}
          positive={false}
          icon={AlertTriangle}
          tone="red"
          sub="Critical risk records"
        />
      </div>

<div className="stats-grid compact-stats">
  <StatCard
    label="Total incidents"
    value={loading ? "..." : String(incidents.length)}
    change="Live records"
    positive
    icon={ClipboardList}
    tone="violet"
    sub="Total incidents in workspace"
  />

  <StatCard
    label="Open incidents"
    value={
      loading
        ? "..."
        : String(
            incidents.filter(
              (incident) =>
                incident.status === "open" ||
                incident.status === "investigating",
            ).length,
          )
    }
    change="Requires attention"
    positive={false}
    icon={Activity}
    tone="orange"
    sub="Open and investigating incidents"
  />

  <StatCard
    label="Critical incidents"
    value={
      loading
        ? "..."
        : String(
            incidents.filter(
              (incident) =>
                incident.severity === "critical" &&
                incident.status !== "resolved" &&
                incident.status !== "closed",
            ).length,
          )
    }
    change="Unresolved critical"
    positive={false}
    icon={AlertTriangle}
    tone="red"
    sub="Critical incidents requiring action"
  />
</div>


      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <div className="panel-head">
            <div>
              <h3>Risk exposure trend</h3>
              <p>Risk distribution over the last six months</p>
            </div>
            <select defaultValue="6m">
              <option value="6m">Last 6 months</option>
              <option>Last 30 days</option>
              <option>Last 12 months</option>
            </select>
          </div>

          <div className="chart-legend">
            <span>
              <i className="legend-dot critical" />
              Critical
            </span>
            <span>
              <i className="legend-dot high" />
              High
            </span>
            <span>
              <i className="legend-dot medium" />
              Medium
            </span>
          </div>

        <RiskTrendChart data={riskTrends} />
        </section>

        <section className="panel chart-panel">
          <div className="panel-head">
            <div>
              <h3>Compliance posture</h3>
              <p>Across compliance records</p>
            </div>
            <MoreHorizontal size={18} />
          </div>

          <ComplianceDonut
  compliant={summary?.compliance.compliant ?? 0}
  needsReview={
    (summary?.compliance.partiallyCompliant ?? 0) +
    (summary?.compliance.notAssessed ?? 0)
  }
  nonCompliant={summary?.compliance.nonCompliant ?? 0}
/>

          <div className="posture-breakdown">
            <div>
              <span>
                <i className="legend-dot passed" />
                Compliant
              </span>
              <b>{summary?.compliance.compliant ?? 0}</b>
            </div>
            <div>
              <span>
                <i className="legend-dot pending" />
                Needs review
              </span>
              <b>
                {(summary?.compliance.partiallyCompliant ?? 0) +
                  (summary?.compliance.notAssessed ?? 0)}
              </b>
            </div>
            <div>
              <span>
                <i className="legend-dot failed" />
                Non-compliant
              </span>
              <b>{summary?.compliance.nonCompliant ?? 0}</b>
            </div>
          </div>
        </section>
      </div>

      <div className="lower-grid">
        <section className="panel table-panel">
          <div className="panel-head">
            <div>
              <h3>Priority risks</h3>
              <p>Latest risks from your database</p>
            </div>

            <button className="text-link" onClick={() => navigate("/risks")}>
              View all <ArrowUpRight size={14} />
            </button>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>RISK</th>
                  <th>CATEGORY</th>
                  <th>OWNER</th>
                  <th>SCORE</th>
                  <th>STATUS</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5}>Loading risks...</td>
                  </tr>
                ) : risks.length === 0 ? (
                  <tr>
                    <td colSpan={5}>No risks found in database.</td>
                  </tr>
                ) : (
                  risks.map((risk) => {
                    const score =
                      risk.riskScore ??
                      (risk.likelihood ?? 0) * (risk.impact ?? 0);

                    return (
                      <tr key={risk._id}>
                        <td>
                          <b>{risk.title}</b>
                          <small>{risk._id}</small>
                        </td>

                        <td>{risk.category}</td>

                        <td>
                          {risk.createdBy?.name ||
                            risk.createdBy?.email ||
                            "Unassigned"}
                        </td>

                        <td>
                          <span
                            className={`score-pill ${
                              score > 80
                                ? "red"
                                : score > 60
                                  ? "orange"
                                  : "blue"
                            }`}
                          >
                            {score}
                          </span>
                        </td>

                        <td>
                          <Status status={risk.status} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel framework-panel">
          <div className="panel-head">
            <div>
              <h3>Governance overview</h3>
              <p>Live audit and finding summary</p>
            </div>
            <button
              className="text-link"
              onClick={() => navigate("/compliance")}
            >
              Details
            </button>
          </div>

          <div className="framework-line">
            <div>
              <b>Total audits</b>
              <strong>{summary?.audits.total ?? 0}</strong>
            </div>
            <small>
              {summary?.audits.completed ?? 0} completed ·{" "}
              {summary?.audits.inProgress ?? 0} in progress
            </small>
          </div>

          <div className="framework-line">
            <div>
              <b>Open findings</b>
              <strong>{summary?.findings.open ?? 0}</strong>
            </div>
            <small>
              {summary?.findings.resolved ?? 0} resolved ·{" "}
              {summary?.findings.closed ?? 0} closed
            </small>
          </div>

          <div className="framework-line">
            <div>
              <b>High severity findings</b>
              <strong>{summary?.findings.severity.high ?? 0}</strong>
            </div>
            <small>
              {summary?.findings.severity.critical ?? 0} critical findings
            </small>
          </div>
        </section>
      </div>

<section className="panel table-panel">
  <div className="panel-head">
    <div>
      <h3>Recent incidents</h3>
      <p>Latest incident records from your organization</p>
    </div>

    <button
      className="text-link"
      onClick={() => navigate("/incidents")}
    >
      View all <ArrowUpRight size={14} />
    </button>
  </div>

  <div className="table-wrap">
    <table>
      <thead>
        <tr>
          <th>INCIDENT</th>
          <th>SEVERITY</th>
          <th>PRIORITY</th>
          <th>ASSIGNED TO</th>
          <th>STATUS</th>
        </tr>
      </thead>

      <tbody>
        {loading ? (
          <tr>
            <td colSpan={5}>Loading incidents...</td>
          </tr>
        ) : incidents.length === 0 ? (
          <tr>
            <td colSpan={5}>No incidents found in your organization.</td>
          </tr>
        ) : (
          incidents.map((incident) => (
            <tr key={incident._id}>
              <td>
                <b>{incident.title}</b>
                <small>{incident._id}</small>
              </td>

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
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
</section>


      <div className="quick-actions">
        <div>
          <b>Quick actions</b>
          <span>Common tasks in your workspace</span>
        </div>

        <button onClick={() => navigate("/documents")}>
          <Plus size={15} /> Upload evidence
        </button>

        <button onClick={() => navigate("/compliance")}>
          <ClipboardCheck size={15} /> Review controls
        </button>

        <button onClick={() => navigate("/reports")}>
          <Activity size={15} /> Generate report
        </button>
      </div>
    </>
  );
}