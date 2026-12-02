import { Bot, User } from "lucide-react";
export default function ChatMessage({
  role,
  text,
}: {
  role: "user" | "assistant";
  text: string;
}) {
  return (
    <div className={`message ${role}`}>
      <div className="message-avatar">
        {role === "assistant" ? <Bot size={14} /> : <User size={14} />}
      </div>
      <div className="message-bubble">
        <small>{role === "assistant" ? "ERCIP Assistant" : "You"}</small>
        <p>{text}</p>
      </div>
    </div>
  );
}
