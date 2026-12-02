export default function ProgressBar({
  value,
  color = "#8b7cff",
}: {
  value: number;
  color?: string;
}) {
  return (
    <div className="progress-track">
      <i
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          background: color,
        }}
      />
    </div>
  );
}
