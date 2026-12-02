
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  PieChart,
  Pie,
  Cell,
} from "recharts";

interface RiskTrendItem {
  month: string;
  critical: number;
  high: number;
  medium: number;
}

interface ComplianceItem {
  name: string;
  value: number;
  color: string;
}

interface ComplianceDonutProps {
  compliant: number;
  needsReview: number;
  nonCompliant: number;
}

export function RiskTrendChart({
  data,
}: {
  data: RiskTrendItem[];
}) {
  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
        >
          <defs>
            <linearGradient id="riskRed" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ed6c79" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#ed6c79" stopOpacity={0} />
            </linearGradient>
          </defs>

          <CartesianGrid
            strokeDasharray="3 5"
            stroke="#273047"
            vertical={false}
          />

          <XAxis
            dataKey="month"
            tick={{ fill: "#77819a", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />

          <YAxis
            tick={{ fill: "#77819a", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />

          <Tooltip
            contentStyle={{
              background: "#151d30",
              border: "1px solid #2a3650",
              borderRadius: 10,
              color: "#fff",
            }}
          />

          <Area
            type="monotone"
            dataKey="critical"
            name="Critical"
            stroke="#ed6c79"
            strokeWidth={2}
            fill="url(#riskRed)"
          />

          <Area
            type="monotone"
            dataKey="high"
            name="High"
            stroke="#e9a34f"
            strokeWidth={2}
            fill="transparent"
          />

          <Area
            type="monotone"
            dataKey="medium"
            name="Medium"
            stroke="#6f8cff"
            strokeWidth={2}
            fill="transparent"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ComplianceDonut({
  compliant,
  needsReview,
  nonCompliant,
}: ComplianceDonutProps) {
  const data: ComplianceItem[] = [
    { name: "Compliant", value: compliant, color: "#8b7cff" },
    { name: "Needs review", value: needsReview, color: "#48c6a8" },
    { name: "Non-compliant", value: nonCompliant, color: "#e9ad64" },
  ];

  const total = compliant + needsReview + nonCompliant;

  const score =
    total > 0
      ? ((compliant / total) * 100).toFixed(1)
      : "0.0";

  return (
    <div className="donut-wrap">
      <ResponsiveContainer width="100%" height={160}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            innerRadius={52}
            outerRadius={69}
            paddingAngle={3}
            stroke="none"
          >
            {data.map((item) => (
              <Cell key={item.name} fill={item.color} />
            ))}
          </Pie>

          <Tooltip
            contentStyle={{
              background: "#151d30",
              border: "1px solid #2a3650",
              borderRadius: 8,
            }}
          />
        </PieChart>
      </ResponsiveContainer>

      <div className="donut-label">
        <b>{score}%</b>
        <span>Overall score</span>
      </div>
    </div>
  );
}
