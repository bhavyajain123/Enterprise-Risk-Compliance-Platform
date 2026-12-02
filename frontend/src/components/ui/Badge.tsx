import type { ReactNode } from "react";
export default function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: string;
}) {
  return <span className={`ui-badge ${tone}`}>{children}</span>;
}
