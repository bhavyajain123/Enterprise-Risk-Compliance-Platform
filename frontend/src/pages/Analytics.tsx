import { PageHeading } from "../components/ui/Primitives";
import { RiskTrendChart } from "../components/charts/RiskCharts";
export default function Analytics() {
  return (
    <>
      <PageHeading
        eyebrow="BUSINESS INTELLIGENCE"
        title="Advanced analytics"
        description="Explore risk patterns, exposure trends and operational indicators."
      />
      <section className="panel chart-panel">
        <h3>Risk exposure by severity</h3>
        <div style={{ height: 260 }}>
          <RiskTrendChart data={[]} />
        </div>
      </section>
    </>
  );
}
