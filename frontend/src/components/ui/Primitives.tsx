import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
export function Button({
  children,
  onClick,
  variant = "primary",
  type = "button",
  disabled = false,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost";
  type?: "button" | "submit";
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      className={`btn ${variant}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="heading-action">{action}</div>}
    </div>
  );
}
export function Status({ status }: { status: string }) {
  const key = status.toLowerCase().replace(/ /g, "-");
  return (
    <span className={`status ${key}`}>
      <i />
      {status}
    </span>
  );
}
export function StatCard({
  label,
  value,
  change,
  positive,
  icon: Icon,
  tone,
  sub,
}: {
  label: string;
  value: string;
  change: string;
  positive?: boolean;
  icon: any;
  tone: string;
  sub: string;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <div className={`stat-icon ${tone}`}>
          <Icon size={18} />
        </div>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-bottom">
        <span className={`change ${positive ? "positive" : "negative"}`}>
          {positive ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}{" "}
          {change}
        </span>
        <span>{sub}</span>
      </div>
    </div>
  );
}
export function EmptyState({
  title,
  detail,
}: {
  title: string;
  detail: string;
}) {
  return (
    <div className="empty-state">
      <b>{title}</b>
      <span>{detail}</span>
    </div>
  );
}
