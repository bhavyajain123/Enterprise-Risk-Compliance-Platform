import { AlertCircle } from "lucide-react";
export default function ErrorState({ message }: { message: string }) {
  return (
    <div className="empty-state">
      <AlertCircle size={22} />
      <b>Unable to load this view</b>
      <span>{message}</span>
    </div>
  );
}
