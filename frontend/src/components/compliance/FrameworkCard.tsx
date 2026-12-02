import type { Framework } from "../../types";
export default function FrameworkCard({ framework }: { framework: Framework }) {
  return (
    <div className="panel framework-card">
      <h3>{framework.name}</h3>
      <p>{framework.subtitle}</p>
      <b>{framework.progress}%</b>
      <div className="progress-track">
        <i
          style={{
            width: `${framework.progress}%`,
            background: framework.color,
          }}
        />
      </div>
      <small>
        {framework.passed}/{framework.controls} controls passed
      </small>
    </div>
  );
}
