import { PageHeading } from "../components/ui/Primitives";
export default function Tasks() {
  return (
    <>
      <PageHeading
        eyebrow="WORK MANAGEMENT"
        title="Tasks & remediation"
        description="Track remediation actions, owners and due dates."
      />
      <section className="panel page-panel">
        <h3>Remediation queue</h3>
        <p>Assign, prioritize and track corrective actions.</p>
      </section>
    </>
  );
}
