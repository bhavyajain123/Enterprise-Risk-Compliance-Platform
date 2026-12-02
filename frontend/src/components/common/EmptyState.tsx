import { Inbox } from "lucide-react";
export default function EmptyState({
  title,
  detail,
}: {
  title: string;
  detail: string;
}) {
  return (
    <div className="empty-state">
      <Inbox size={24} />
      <b>{title}</b>
      <span>{detail}</span>
    </div>
  );
}
