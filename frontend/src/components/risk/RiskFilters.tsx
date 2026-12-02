import { Search } from "lucide-react";
export interface RiskFilterValues {
  query: string;
  status: string;
  severity: string;
}
export default function RiskFilters({
  value,
  onChange,
}: {
  value: RiskFilterValues;
  onChange: (v: RiskFilterValues) => void;
}) {
  return (
    <div className="toolbar">
      <div className="search-field">
        <Search size={15} />
        <input
          value={value.query}
          onChange={(e) => onChange({ ...value, query: e.target.value })}
          placeholder="Search risks..."
        />
      </div>
      <select
        value={value.status}
        onChange={(e) => onChange({ ...value, status: e.target.value })}
      >
        <option>All</option>
        <option>Open</option>
        <option>In progress</option>
        <option>Mitigated</option>
      </select>
    </div>
  );
}
