export default function RiskScore({ score }: { score: number }) {
  const tone = score >= 80 ? "red" : score >= 60 ? "orange" : "blue";
  return <span className={`score-pill ${tone}`}>{score}/100</span>;
}
