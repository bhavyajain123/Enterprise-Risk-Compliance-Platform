import { useState } from "react";
import {
  ScanText,
  FileText,
  Tags,
  Languages,
  Sparkles,
  Play,
  RotateCcw,
} from "lucide-react";
import { aiService } from "../services/aiService";
export default function NLPWorkbench() {
  const [text, setText] = useState(
    "Multiple suspicious transactions were detected from a third-party vendor operating in New Delhi. The vendor has not submitted its latest security assessment and may be processing customer data outside the approved region.",
  );
  const [result, setResult] = useState<any>(null),
    [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function analyze() {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const r = await aiService.analyzeText(text);
      setResult(r);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "NLP analysis API is not connected yet.",
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">NATURAL LANGUAGE PROCESSING</div>
          <h1>NLP intelligence workbench</h1>
          <p>
            Extract entities, classify risk signals and structure unstructured
            reports.
          </p>
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => {
            setText("");
            setResult(null);
            setError("");
          }}
        >
          <RotateCcw size={15} /> Reset
        </button>
      </div>
      <div className="nlp-grid">
        <section className="panel nlp-input">
          <div className="panel-head">
            <div>
              <b>Source text</b>
              <small>
                Paste a report, incident description or policy excerpt
              </small>
            </div>
            <FileText size={18} />
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste unstructured text here..."
            rows={11}
          />
          <div className="nlp-actions">
            <span>{text.length} characters</span>
            <button
              className="btn btn-primary"
              disabled={!text.trim() || loading}
              onClick={analyze}
            >
              <Play size={14} />
              {loading ? "Analyzing..." : "Run NLP analysis"}
            </button>
          </div>
        </section>
        <section className="panel nlp-results">
          <div className="panel-head">
            <div>
              <b>Structured intelligence</b>
              <small>Model output · entity and risk extraction</small>
            </div>
            <ScanText size={18} />
          </div>
          {error ? (
            <div className="nlp-empty">
              <b>NLP API unavailable</b>
              <span>{error}</span>
            </div>
          ) : !result ? (
            <div className="nlp-empty">
              <Sparkles size={28} />
              <b>Analysis results will appear here</b>
              <span>
                Run NLP analysis to extract entities and classify the text.
              </span>
            </div>
          ) : (
            <div className="nlp-output">
              <div className="nlp-summary">
                <small>AI SUMMARY</small>
                <p>{result.summary}</p>
              </div>
              <div className="nlp-metrics">
                <div>
                  <small>Classification</small>
                  <b>{result.classification}</b>
                </div>
                <div>
                  <small>Sentiment</small>
                  <b>{result.sentiment}</b>
                </div>
                <div>
                  <small>Severity</small>
                  <b className="severity-high">{result.severity}</b>
                </div>
              </div>
              <div className="nlp-block">
                <h3>
                  <Tags size={15} /> Named entities
                </h3>
                <div className="entity-list">
                  {result.entities?.map((e: any, i: number) => (
                    <span key={i}>
                      <b>{e.text}</b>
                      <small>{e.type}</small>
                    </span>
                  ))}
                </div>
              </div>
              <div className="nlp-block">
                <h3>
                  <Languages size={15} /> Extracted keywords
                </h3>
                <div className="keyword-list">
                  {result.keywords?.map((k: string) => (
                    <span key={k}>{k}</span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
