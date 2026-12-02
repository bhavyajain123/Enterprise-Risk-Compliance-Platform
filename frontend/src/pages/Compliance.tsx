
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ClipboardCheck,
  ShieldCheck,
  Clock3,
  AlertTriangle,
  ArrowUpRight,
  Eye,
  X,
  Plus,
  History as HistoryIcon,
  FileText,
Download,
Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { complianceService } from "../services/complianceService";
import {
  Button,
  PageHeading,
  StatCard,
  Status,
} from "../components/ui/Primitives";

interface Framework {
  _id: string;
  name: string;
  code: string;
  version: string;
  description: string;
  status: string;
}

interface Control {
  _id: string;
  framework: string;
  controlId: string;
  title: string;
  category: string;
  description: string;
  mandatory: boolean;
  guidance?: string;
}

interface Assessment {
  _id: string;
  control: string;
  status: "compliant" | "non-compliant" | "partially-compliant";
  assessmentDate: string;
  dueDate?: string;
  remarks: string;
  recommendations?: string;
  category?: string;
  assessedBy?: {
    name?: string;
    email?: string;
  };
  controlSnapshot?: {
    controlId: string;
    title: string;
    category: string;
  };
  evidence?: {
  document: {
    _id: string;
    originalName: string;
    mimeType: string;
    size: number;
    description?: string;
    status: string;
     category?: string;
  } | null;
  attachedBy?: {
    name?: string;
    email?: string;
  };
  attachedAt?: string;
}[];
}

interface Gap {
  control: Control;
  assessment: Assessment;
  frameworkName: string;
}

export default function Compliance() {
  const [frameworks, setFrameworks] = useState<Framework[]>([]);
  const [controls, setControls] = useState<Control[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [active, setActive] = useState("All");
  const [selectedFramework, setSelectedFramework] = useState<Framework | null>(null);
  const [selectedControl, setSelectedControl] = useState<Control | null>(null);
  const [remarks, setRemarks] = useState("");
  const [recommendations, setRecommendations] = useState("");
  const [assessmentStatus, setAssessmentStatus] =
    useState<Assessment["status"]>("compliant");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);
const [showFrameworkModal, setShowFrameworkModal] = useState(false);
const [savingFramework, setSavingFramework] = useState(false);
const [showControlModal, setShowControlModal] = useState(false);
const [savingControl, setSavingControl] = useState(false);
const [historyControl, setHistoryControl] = useState<Control | null>(null);
const [historyItems, setHistoryItems] = useState<Assessment[]>([]);
const [historyLoading, setHistoryLoading] = useState(false);
const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
const [evidenceDescription, setEvidenceDescription] = useState("");
const [evidenceLoading, setEvidenceLoading] = useState(false);
const [controlForm, setControlForm] = useState({
  controlId: "",
  title: "",
  category: "",
  description: "",
  mandatory: true,
  guidance: "",
});
const [frameworkForm, setFrameworkForm] = useState({
  name: "",
  code: "",
  version: "1.0",
  description: "",
  status: "active" as "active" | "inactive" | "archived",
});
  const loadCompliance = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const frameworkData = await complianceService.frameworks();
      const frameworkList: Framework[] = frameworkData ?? [];

      setFrameworks(frameworkList);

      const controlResults = await Promise.all(
        frameworkList.map((framework) =>
          complianceService.controls(framework._id)
        )
      );

      const allControls: Control[] = controlResults.flat();
      setControls(allControls);

      const historyResults = await Promise.all(
        allControls.map(async (control) => {
          try {
            return await complianceService.assessmentHistory(control._id);
          } catch {
            return [];
          }
        })
      );

      const allAssessments: Assessment[] = historyResults.flat();
      setAssessments(allAssessments);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to load compliance data";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCompliance();
  }, [loadCompliance]);

  // Latest assessment for each control
  const latestAssessments = useMemo(() => {
    const map = new Map<string, Assessment>();

    const sorted = [...assessments].sort(
      (a, b) =>
        new Date(b.assessmentDate).getTime() -
        new Date(a.assessmentDate).getTime()
    );

    sorted.forEach((assessment) => {
      if (!map.has(assessment.control)) {
        map.set(assessment.control, assessment);
      }
    });

    return map;
  }, [assessments]);

  const compliantCount = controls.filter(
    (control) => latestAssessments.get(control._id)?.status === "compliant"
  ).length;

  const failedCount = controls.filter(
    (control) => latestAssessments.get(control._id)?.status === "non-compliant"
  ).length;

  const reviewCount = controls.filter(
    (control) =>
      latestAssessments.get(control._id)?.status === "partially-compliant" ||
      !latestAssessments.has(control._id)
  ).length;

  const complianceScore =
    controls.length > 0
      ? ((compliantCount / controls.length) * 100).toFixed(1)
      : "0.0";

  const gaps: Gap[] = controls.flatMap((control) => {
    const assessment = latestAssessments.get(control._id);

    if (!assessment || assessment.status === "compliant") {
      return [];
    }

    const framework = frameworks.find(
      (item) => item._id === control.framework
    );

    return [{
      control,
      assessment,
      frameworkName: framework?.name ?? "Unknown framework",
    }];
  });

  const filteredGaps = gaps.filter((gap) => {
    if (active === "All") return true;
    if (active === "Open") return gap.assessment.status === "non-compliant";
    if (active === "In progress") {
      return gap.assessment.status === "partially-compliant";
    }
    if (active === "Under review") {
      return !gap.assessment.remarks;
    }
    return true;
  });

  const openAssessmentHistory = async (control: Control) => {
  setHistoryControl(control);
  setHistoryItems([]);

  try {
    setHistoryLoading(true);

    const history = await complianceService.assessmentHistory(
      control._id
    );

    setHistoryItems(history ?? []);
  } catch (error) {
    toast.error("Unable to load assessment history.");
    setHistoryControl(null);
  } finally {
    setHistoryLoading(false);
  }
};

const openAssessment = async (control: Control) => {
  setSelectedControl(control);
  setRemarks("");
  setRecommendations("");
  setAssessmentStatus("compliant");
  setDueDate("");

  try {
    const history = await complianceService.assessmentHistory(
      control._id
    );

    if (history.length > 0) {
      const latest = history[0] as Assessment;

      setAssessmentStatus(latest.status);
      setRemarks(latest.remarks ?? "");
      setRecommendations(latest.recommendations ?? "");

      setDueDate(
        latest.dueDate
          ? new Date(latest.dueDate).toISOString().split("T")[0]
          : ""
      );
    }
  } catch {
   
  }
};

 
const saveAssessment = async () => {
  if (!selectedControl) return;

  if (!remarks.trim()) {
    toast.error("Please enter assessment remarks");
    return;
  }

  if (evidenceFile) {
    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    ];

    if (!allowedTypes.includes(evidenceFile.type)) {
      toast.error("Only PDF, DOCX and XLSX files are allowed.");
      return;
    }

    if (evidenceFile.size > 10 * 1024 * 1024) {
      toast.error("File size cannot exceed 10 MB.");
      return;
    }
  }

  try {
    setSaving(true);

    const assessment = await complianceService.createAssessment({
      controlId: selectedControl._id,
      status: assessmentStatus,
      assessmentDate: new Date().toISOString(),
      ...(dueDate ? { dueDate } : {}),
      remarks: remarks.trim(),
      recommendations: recommendations.trim()
    });

    if (evidenceFile) {
      setEvidenceLoading(true);

      const document = await complianceService.uploadEvidence(
        evidenceFile,
        evidenceDescription.trim()
      );

      await complianceService.attachEvidence(
        assessment._id,
        document.id ?? document._id
      );
    }

    toast.success(
      evidenceFile
        ? "Assessment saved and evidence attached successfully."
        : "Compliance assessment saved successfully."
    );

    setSelectedControl(null);
    setEvidenceFile(null);
    setEvidenceDescription("");

    await loadCompliance();
  } catch (err: any) {
    toast.error(
      err?.response?.data?.message ||
      err?.message ||
      "Unable to save assessment or attach evidence."
    );
  } finally {
    setSaving(false);
    setEvidenceLoading(false);
  }
};


  const getFrameworkProgress = (frameworkId: string) => {
    const frameworkControls = controls.filter(
      (control) => control.framework === frameworkId
    );

    const passed = frameworkControls.filter(
      (control) => latestAssessments.get(control._id)?.status === "compliant"
    ).length;

    return {
      total: frameworkControls.length,
      passed,
      progress:
        frameworkControls.length > 0
          ? Math.round((passed / frameworkControls.length) * 100)
          : 0,
    };
  };
  const handleCreateFramework = async () => {
  try {
    const organizationId = localStorage.getItem(
      "ercp_organization_id"
    );

    if (!organizationId) {
      toast.error("Please select an organization first.");
      return;
    }

    if (
      frameworkForm.name.trim().length < 3 ||
      frameworkForm.description.trim().length < 10
    ) {
      toast.error("Please enter valid framework details.");
      return;
    }

    setSavingFramework(true);

    await complianceService.createFramework({
      organizationId,
      name: frameworkForm.name.trim(),
      code: frameworkForm.code.trim().toUpperCase(),
      version: frameworkForm.version.trim() || undefined,
      description: frameworkForm.description.trim(),
      status: frameworkForm.status,
    });

    toast.success("Framework created successfully!");

    setShowFrameworkModal(false);

    setFrameworkForm({
      name: "",
      code: "",
      version: "1.0",
      description: "",
      status: "active",
    });

    await loadCompliance();
  } catch (error: any) {
    toast.error(
      error?.response?.data?.message ||
      "Failed to create framework."
    );
  } finally {
    setSavingFramework(false);
  }
};
const handleCreateControl = async () => {
  if (!selectedFramework) return;

  if (
    controlForm.controlId.trim().length < 2 ||
    controlForm.title.trim().length < 3 ||
    controlForm.category.trim().length < 2 ||
    controlForm.description.trim().length < 10
  ) {
    toast.error("Please enter valid control details.");
    return;
  }

  try {
    setSavingControl(true);

    await complianceService.createControl({
      frameworkId: selectedFramework._id,
      controlId: controlForm.controlId.trim(),
      title: controlForm.title.trim(),
      category: controlForm.category.trim(),
      description: controlForm.description.trim(),
      mandatory: controlForm.mandatory,
      guidance: controlForm.guidance.trim(),
    });

    toast.success("Compliance control created successfully!");

    setShowControlModal(false);

    setControlForm({
      controlId: "",
      title: "",
      category: "",
      description: "",
      mandatory: true,
      guidance: "",
    });

    await loadCompliance();
  } catch (error: any) {
    toast.error(
      error?.response?.data?.message ||
      "Unable to create compliance control."
    );
  } finally {
    setSavingControl(false);
  }
};

const handleDownloadEvidence = async (document: {
  _id: string;
  originalName: string;
}) => {
  try {
    const blob = await complianceService.downloadEvidence(document._id);
    const url = window.URL.createObjectURL(blob);

    const link = window.document.createElement("a");
    link.href = url;
    link.download = document.originalName;
    window.document.body.appendChild(link);
    link.click();
    link.remove();

    window.URL.revokeObjectURL(url);
  } catch {
    toast.error("Unable to download evidence.");
  }
};

const handleRemoveEvidence = async (
  assessmentId: string,
  documentId: string
) => {
  const confirmed = window.confirm(
    "Remove this evidence from the assessment? The original document will remain in the Document Library."
  );

  if (!confirmed) return;

  try {
    await complianceService.removeEvidence(
      assessmentId,
      documentId
    );

    const updatedHistory = await complianceService.assessmentHistory(
      historyControl!._id
    );

    setHistoryItems(updatedHistory ?? []);
    toast.success("Evidence detached successfully.");
    await loadCompliance();
  } catch (error: any) {
    toast.error(
      error?.response?.data?.message ||
      "Unable to remove evidence."
    );
  }
};


  return (
    <>
<PageHeading
  eyebrow="GOVERNANCE & CONTROLS"
  title="Compliance center"
  description="Track regulatory obligations, control effectiveness and compliance gaps."
  action={
    <Button onClick={() => setShowFrameworkModal(true)}>
      <Plus size={15} />
      Add Framework
    </Button>
  }
/>

      <div className="stats-grid compact-stats">
        <StatCard
          label="Overall compliance"
          value={`${complianceScore}%`}
          change="Live assessment data"
          positive
          icon={ShieldCheck}
          tone="green"
          sub="Based on latest control assessments"
        />

        <StatCard
          label="Active frameworks"
          value={String(frameworks.filter((f) => f.status === "active").length)}
          change="Database records"
          positive
          icon={ClipboardCheck}
          tone="violet"
          sub="Active configured frameworks"
        />

        <StatCard
          label="Controls to review"
          value={String(reviewCount)}
          change="Pending assessment"
          positive={false}
          icon={Clock3}
          tone="orange"
          sub="Partially compliant or not assessed"
        />

        <StatCard
          label="Failed controls"
          value={String(failedCount)}
          change="Non-compliant"
          positive={false}
          icon={AlertTriangle}
          tone="red"
          sub="Require remediation"
        />
      </div>

      {loading && (
        <div className="panel page-panel">Loading compliance data...</div>
      )}

      {!loading && error && (
        <div className="panel page-panel">
          <p>{error}</p>
          <Button onClick={loadCompliance}>Retry</Button>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="compliance-grid">
            {frameworks.map((framework, index) => {
              const progress = getFrameworkProgress(framework._id);
              const colors = ["#8b7cff", "#48c6a8", "#e9ad64", "#6f8cff"];
              const color = colors[index % colors.length];

              return (
                <div className="panel framework-card" key={framework._id}>
                  <div className="framework-head">
                    <div
                      className="framework-logo"
                      style={{ color, borderColor: `${color}55` }}
                    >
                      <ShieldCheck size={21} />
                    </div>

                    <div>
                      <h3>{framework.name}</h3>
                      <p>
                        {framework.code} · v{framework.version}
                      </p>
                    </div>

                    <button
                      className="more-btn"
                      onClick={() => setSelectedFramework(framework)}
                    >
                      ···
                    </button>
                  </div>

                  <div className="framework-progress">
                    <div>
                      <span>Implementation progress</span>
                      <b>{progress.progress}%</b>
                    </div>

                    <div className="progress-track">
                      <i
                        style={{
                          width: `${progress.progress}%`,
                          background: color,
                        }}
                      />
                    </div>
                  </div>

                  <div className="framework-metrics">
                    <div>
                      <b>{progress.total}</b>
                      <span>Total controls</span>
                    </div>
                    <div>
                      <b>{progress.passed}</b>
                      <span>Passed</span>
                    </div>
                    <div>
                      <b>{progress.total - progress.passed}</b>
                      <span>Remaining</span>
                    </div>
                  </div>

                  <div className="framework-footer">
                    <Status
                      status={
                        framework.status === "active"
                          ? "Mitigated"
                          : "Under review"
                      }
                    />

                    <button
                      className="text-link"
                      onClick={() => setSelectedFramework(framework)}
                    >
                      View controls <ArrowUpRight size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {frameworks.length === 0 && (
            <div className="panel page-panel">
              No compliance frameworks found for this organization.
            </div>
          )}

          <section className="panel page-panel">
            <div className="panel-head">
              <div>
                <h3>Priority compliance gaps</h3>
                <p>Controls with missing or insufficient evidence</p>
              </div>

              <div className="toolbar">
                <select
                  value={active}
                  onChange={(e) => setActive(e.target.value)}
                >
                  <option value="All">All</option>
                  <option value="Open">Open</option>
                  <option value="In progress">In progress</option>
                  <option value="Under review">Under review</option>
                </select>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>CONTROL</th>
                    <th>FRAMEWORK</th>
                    <th>GAP / REMARKS</th>
                    <th>OWNER</th>
                    <th>DUE DATE</th>
                    <th>STATUS</th>
                    <th>ACTION</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredGaps.map((gap) => (
                    <tr key={gap.assessment._id}>
                      <td>
                        <b>{gap.control.controlId}</b>
                        <small>{gap.control.title}</small>
                      </td>
                      <td>{gap.frameworkName}</td>
                      <td>{gap.assessment.remarks}</td>
                      <td>
                        {gap.assessment.assessedBy?.name ??
                          gap.assessment.assessedBy?.email ??
                          "Unassigned"}
                      </td>
                      <td>
                        {gap.assessment.dueDate
                          ? new Date(gap.assessment.dueDate).toLocaleDateString()
                          : "Not set"}
                      </td>
                      <td>
                        <Status
                          status={
                            gap.assessment.status === "non-compliant"
                              ? "Open"
                              : "In progress"
                          }
                        />
                      </td>
                      <td>
                        <button
                          className="text-link"
                          onClick={() => openAssessment(gap.control)}
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredGaps.length === 0 && (
                <div className="empty-state">
                  No compliance gaps found.
                </div>
              )}
            </div>
          </section>
        </>
      )}


{showFrameworkModal && (
  <div
    className="modal-backdrop"
    onClick={() => setShowFrameworkModal(false)}
  >
    <div
      className="modal"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="modal-head">
        <div>
          <h3>Add Compliance Framework</h3>
          <p>
            Configure a compliance framework for your organization.
          </p>
        </div>

        <button onClick={() => setShowFrameworkModal(false)}>
          <X size={18} />
        </button>
      </div>

      <label>
        Framework Name
        <input
          type="text"
          value={frameworkForm.name}
          placeholder="e.g. ISO 27001"
          onChange={(e) =>
            setFrameworkForm({
              ...frameworkForm,
              name: e.target.value,
            })
          }
        />
      </label>

      <label>
        Framework Code
        <input
          type="text"
          value={frameworkForm.code}
          placeholder="e.g. ISO27001"
          onChange={(e) =>
            setFrameworkForm({
              ...frameworkForm,
              code: e.target.value.toUpperCase(),
            })
          }
        />
      </label>

      <label>
        Version
        <input
          type="text"
          value={frameworkForm.version}
          placeholder="2022"
          onChange={(e) =>
            setFrameworkForm({
              ...frameworkForm,
              version: e.target.value,
            })
          }
        />
      </label>

      <label>
        Description
        <textarea
          rows={4}
          value={frameworkForm.description}
          placeholder="Describe the compliance framework..."
          onChange={(e) =>
            setFrameworkForm({
              ...frameworkForm,
              description: e.target.value,
            })
          }
        />
      </label>

      <label>
        Status
        <select
          value={frameworkForm.status}
          onChange={(e) =>
            setFrameworkForm({
              ...frameworkForm,
              status: e.target.value as
                "active" | "inactive" | "archived",
            })
          }
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="archived">Archived</option>
        </select>
      </label>

      <div className="modal-actions">
        <Button
          variant="secondary"
          onClick={() => setShowFrameworkModal(false)}
        >
          Cancel
        </Button>

        <Button onClick={handleCreateFramework}>
          {savingFramework ? "Creating..." : "Create Framework"}
        </Button>
      </div>
    </div>
  </div>
)}


      {selectedFramework && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedFramework(null)}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
           <div className="modal-head">
  <div>
    <h3>{selectedFramework.name}</h3>
    <p>{selectedFramework.description}</p>
  </div>

  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
    <Button onClick={() => setShowControlModal(true)}>
      <Plus size={15} />
      Add Control
    </Button>

    <button onClick={() => setSelectedFramework(null)}>
      <X size={18} />
    </button>
  </div>
</div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>CONTROL ID</th>
                    <th>TITLE</th>
                    <th>CATEGORY</th>
                    <th>STATUS</th>
                    <th>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {controls
                    .filter((c) => c.framework === selectedFramework._id)
                    .map((control) => {
                      const assessment = latestAssessments.get(control._id);

                      return (
                        <tr key={control._id}>
                          <td>{control.controlId}</td>
                          <td>{control.title}</td>
                          <td>{control.category}</td>
                          <td>
                            {assessment ? (
                              <Status status={assessment.status} />
                            ) : (
                              <Status status="Pending" />
                            )}
                          </td>
                          <td>
<div style={{ display: "flex", alignItems: "center", gap: 12 }}>
  <button
    className="text-link"
    onClick={() => openAssessment(control)}
  >
    Assess <Eye size={14} />
  </button>

  <button
    className="text-link"
    onClick={() => openAssessmentHistory(control)}
  >
    History <HistoryIcon size={14} />
  </button>
</div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {showControlModal && selectedFramework && (
  <div
    className="modal-backdrop"
    onClick={() => setShowControlModal(false)}
  >
    <div
      className="modal"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="modal-head">
        <div>
          <h3>Add Compliance Control</h3>
          <p>{selectedFramework.name}</p>
        </div>

        <button onClick={() => setShowControlModal(false)}>
          <X size={18} />
        </button>
      </div>

      <label>
        Control ID
        <input
          value={controlForm.controlId}
          placeholder="e.g. A.5.1"
          onChange={(e) =>
            setControlForm({
              ...controlForm,
              controlId: e.target.value,
            })
          }
        />
      </label>

      <label>
        Control Title
        <input
          value={controlForm.title}
          placeholder="e.g. Policies for Information Security"
          onChange={(e) =>
            setControlForm({
              ...controlForm,
              title: e.target.value,
            })
          }
        />
      </label>

      <label>
        Category
        <input
          value={controlForm.category}
          placeholder="e.g. Information Security"
          onChange={(e) =>
            setControlForm({
              ...controlForm,
              category: e.target.value,
            })
          }
        />
      </label>

      <label>
        Description
        <textarea
          rows={3}
          value={controlForm.description}
          placeholder="Describe the purpose of this control..."
          onChange={(e) =>
            setControlForm({
              ...controlForm,
              description: e.target.value,
            })
          }
        />
      </label>

      <label>
        Guidance (Optional)
        <textarea
          rows={3}
          value={controlForm.guidance}
          placeholder="Add implementation guidance..."
          onChange={(e) =>
            setControlForm({
              ...controlForm,
              guidance: e.target.value,
            })
          }
        />
      </label>

      <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <input
          type="checkbox"
          checked={controlForm.mandatory}
          onChange={(e) =>
            setControlForm({
              ...controlForm,
              mandatory: e.target.checked,
            })
          }
        />
        Mandatory control
      </label>

      <div className="modal-actions">
        <Button
          variant="secondary"
          onClick={() => setShowControlModal(false)}
        >
          Cancel
        </Button>

        <Button onClick={handleCreateControl}>
          {savingControl ? "Creating..." : "Create Control"}
        </Button>
      </div>
    </div>
  </div>
)}

{historyControl && (
  <div
    className="modal-backdrop"
    onClick={() => setHistoryControl(null)}
  >
<div
  className="modal history-modal"
  onClick={(e) => e.stopPropagation()}
>
      <div className="modal-head">
        <div>
          <h3>Assessment History</h3>
          <p>
            {historyControl.controlId} · {historyControl.title}
          </p>
        </div>

        <button onClick={() => setHistoryControl(null)}>
          <X size={18} />
        </button>
      </div>

      {historyLoading ? (
        <div className="empty-state">
          Loading assessment history...
        </div>
      ) : historyItems.length === 0 ? (
        <div className="empty-state">
          No assessment history found for this control.
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ASSESSMENT DATE</th>
                <th>STATUS</th>
                <th>ASSESSED BY</th>
                <th>DUE DATE</th>
              </tr>
            </thead>

            <tbody>
              {historyItems.map((item) => (
                <tr key={item._id}>
                  <td>
                    {new Date(item.assessmentDate).toLocaleDateString()}
                  </td>

                  <td>
                    <Status status={item.status} />
                  </td>

                  <td>
                    {item.assessedBy?.name ??
                      item.assessedBy?.email ??
                      "Unknown"}
                  </td>

                  <td>
                    {item.dueDate
                      ? new Date(item.dueDate).toLocaleDateString()
                      : "Not set"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {historyItems.map((item, index) => (
            <div
              key={`${item._id}-details`}
              className="panel"
              style={{ marginTop: 12, padding: 14 }}
            >
              <div className="panel-head">
                <div>
                  <h3>
                    Assessment #{historyItems.length - index}
                  </h3>
                  <p>
                    {new Date(item.assessmentDate).toLocaleString()}
                  </p>
                </div>

                <Status status={item.status} />
              </div>

              <div style={{ marginBottom: 12 }}>
                <strong>Remarks</strong>
                <p>{item.remarks || "No remarks provided."}</p>
              </div>

              <div>
                <strong>Recommendations</strong>
                <p>
                  {item.recommendations ||
                    "No recommendations provided."}
                </p>
              </div>
              <div style={{ marginTop: 14 }}>
  <strong>Attached Evidence</strong>

  {!item.evidence?.length ? (
    <p>No evidence attached.</p>
  ) : (
    <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
      {item.evidence.map((entry, evidenceIndex) => {
        const document = entry.document;

        if (!document) return null;

        return (
          <div
            key={`${item._id}-${document._id}`}
            className="panel"
            style={{
              padding: 12,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <FileText size={20} />

              <div>
                <strong>{document.originalName}</strong>
                <p style={{ margin: 0, fontSize: 12 }}>
                  {(document.size / 1024).toFixed(1)} KB
                  {" · "}
                  {document.category ?? "Compliance"}
                </p>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button
                className="text-link"
                onClick={() => handleDownloadEvidence(document)}
                title="Download evidence"
              >
                <Download size={16} />
              </button>

              <button
                className="text-link"
                onClick={() =>
                  handleRemoveEvidence(item._id, document._id)
                }
                title="Remove evidence"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  )}
</div>
            </div>
          ))}
        </div>
      )}

      <div className="modal-actions">
        <Button
          variant="secondary"
          onClick={() => setHistoryControl(null)}
        >
          Close
        </Button>
      </div>
    </div>
  </div>
)}

      {selectedControl && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedControl(null)}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h3>Assess control</h3>
                <p>
                  {selectedControl.controlId} · {selectedControl.title}
                </p>
              </div>
              <button onClick={() => setSelectedControl(null)}>
                <X size={18} />
              </button>
            </div>

            <p>{selectedControl.description}</p>

            <label>
              Assessment status
              <select
                value={assessmentStatus}
                onChange={(e) =>
                  setAssessmentStatus(
                    e.target.value as Assessment["status"]
                  )
                }
              >
                <option value="compliant">Compliant</option>
                <option value="partially-compliant">
                  Partially compliant
                </option>
                <option value="non-compliant">Non-compliant</option>
              </select>
            </label>

            <label>
              Assessment remarks
              <textarea
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Enter assessment evidence and findings..."
              />
            </label>

            <label>
              Recommendations
              <textarea
                rows={3}
                value={recommendations}
                onChange={(e) => setRecommendations(e.target.value)}
                placeholder="Recommended remediation steps..."
              />
            </label>
            <label>
  Attach Evidence (Optional)
  <input
    type="file"
    accept=".pdf,.docx,.xlsx"
    onChange={(e) => {
      setEvidenceFile(e.target.files?.[0] ?? null);
    }}
  />
</label>

{evidenceFile && (
  <div className="panel" style={{ padding: 12, marginBottom: 12 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <FileText size={18} />
      <span>{evidenceFile.name}</span>

      <button
        type="button"
        className="text-link"
        onClick={() => setEvidenceFile(null)}
      >
        Remove
      </button>
    </div>
  </div>
)}

<label>
  Evidence Description (Optional)
  <input
    type="text"
    value={evidenceDescription}
    maxLength={1000}
    placeholder="Describe the supporting document..."
    onChange={(e) => setEvidenceDescription(e.target.value)}
  />
</label>

            <label>
              Due date (optional)
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </label>

            <div className="modal-actions">
              <Button
                variant="secondary"
                onClick={() => setSelectedControl(null)}
              >
                Cancel
              </Button>

<Button onClick={saveAssessment}>
  {saving
    ? evidenceLoading
      ? "Uploading evidence..."
      : "Saving..."
    : "Save assessment"}
</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
