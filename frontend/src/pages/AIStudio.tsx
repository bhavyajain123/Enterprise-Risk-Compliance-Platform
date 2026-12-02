import { FormEvent, useState } from "react";
import {
  Bot,
  BrainCircuit,
  Send,
  Sparkles,
  ShieldAlert,
  FileSearch,
  RefreshCw,
  Copy,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { aiService } from "../services/aiService";

type Message = {
  role: "assistant" | "user";
  content: string;
  source?: string[];
};
const starter: Message[] = [
  {
    role: "assistant",
    content:
      "Hello! I’m the ERCIP Intelligence Copilot. I can investigate risk exposure, explain controls, summarize evidence and answer questions grounded in your connected knowledge base. What would you like to explore?",
    source: ["ERCIP Risk Framework"],
  },
];
const prompts = [
  "Summarize our highest priority risks",
  "What evidence is missing for ISO 27001?",
  "Explain the Delhi vendor risk and suggest controls",
  "Find policy gaps related to data privacy",
];
export default function AIStudio() {
  const [messages, setMessages] = useState<Message[]>(starter),
    [input, setInput] = useState(""),
    [busy, setBusy] = useState(false);
  async function send(e?: FormEvent, text = input) {
    e?.preventDefault();
    const q = text.trim();
    if (!q || busy) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: q }]);
    setBusy(true);
    try {
      const result = await aiService.chat(q);
      const answer =
        result?.answer ||
        result?.message ||
        "The AI service received your question. Connect the Python AI service and configure the LLM provider to enable grounded responses.";
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: answer,
          source: result?.sources?.map((s: any) => s.title || s.name) || [],
        },
      ]);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown API error";

      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: `AI request failed: ${errorMessage}`,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">GENERATIVE AI · RAG · REASONING</div>
          <h1>AI intelligence copilot</h1>
          <p>
            Ask questions across risks, controls, incidents and your
            organization's evidence.
          </p>
        </div>
        <span className="ai-status">
          <i /> AI workspace
        </span>
      </div>
      <div className="ai-layout">
        <section className="panel chat-panel">
          <div className="chat-top">
            <div className="ai-avatar">
              <Bot size={20} />
            </div>
            <div>
              <b>ERCIP Copilot</b>
              <small>
                LLM orchestration · RAG retrieval · grounded answers
              </small>
            </div>
            <span className="model-chip">RAG MODE</span>
          </div>
          <div className="chat-stream">
            {messages.map((m, i) => (
              <div className={`chat-row ${m.role}`} key={i}>
                <div className="chat-avatar">
                  {m.role === "assistant" ? <Sparkles size={16} /> : "SC"}
                </div>
                <div className="chat-bubble">
                  <p>{m.content}</p>
                  {m.source?.length ? (
                    <div className="source-tags">
                      <span>Sources</span>
                      {m.source.map((s) => (
                        <small key={s}>{s}</small>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
            {busy && (
              <div className="chat-row assistant">
                <div className="chat-avatar">
                  <Sparkles size={16} />
                </div>
                <div className="chat-bubble typing">
                  Retrieving context and reasoning<span> •••</span>
                </div>
              </div>
            )}
          </div>
          <div className="prompt-suggestions">
            {prompts.map((p) => (
              <button key={p} onClick={() => send(undefined, p)}>
                {p}
              </button>
            ))}
          </div>
          <form className="chat-compose" onSubmit={send}>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask ERCIP anything about risk, compliance or evidence..."
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
            />
            <button disabled={!input.trim() || busy}>
              <Send size={17} />
            </button>
          </form>
          <small className="chat-disclaimer">
            AI output is decision support, not legal advice. Verify critical
            findings against source evidence.
          </small>
        </section>
        <aside className="ai-side">
          <div className="panel ai-capabilities">
            <div className="panel-head">
              <b>Intelligence pipeline</b>
              <BrainCircuit size={18} />
            </div>
            {[
              {
                icon: FileSearch,
                title: "RAG retrieval",
                desc: "Search indexed policies, reports and evidence.",
              },
              {
                icon: BrainCircuit,
                title: "LLM reasoning",
                desc: "Synthesize context into explainable answers.",
              },
              {
                icon: ShieldAlert,
                title: "Risk grounding",
                desc: "Connect recommendations to risk records.",
              },
            ].map((x) => (
              <div className="capability" key={x.title}>
                <div>
                  <x.icon size={17} />
                </div>
                <section>
                  <b>{x.title}</b>
                  <small>{x.desc}</small>
                </section>
                <CheckCircle2 size={15} className="cap-check" />
              </div>
            ))}
          </div>
          <div className="panel ai-quick">
            <b>Suggested workflows</b>
            <button
              onClick={() =>
                send(
                  undefined,
                  "Create an executive summary of current enterprise risk exposure.",
                )
              }
            >
              {" "}
              <Sparkles size={15} /> Executive risk brief
            </button>
            <button
              onClick={() =>
                send(
                  undefined,
                  "Review the uploaded evidence for ISO 27001 control gaps.",
                )
              }
            >
              {" "}
              <FileSearch size={15} /> Evidence gap review
            </button>
            <button
              onClick={() =>
                send(
                  undefined,
                  "Recommend mitigation actions for all critical vendor risks.",
                )
              }
            >
              {" "}
              <ShieldAlert size={15} /> Mitigation plan
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
