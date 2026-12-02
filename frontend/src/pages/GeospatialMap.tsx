import { useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  ZoomControl,
} from "react-leaflet";
import {
  AlertTriangle,
  Layers3,
  MapPin,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import "leaflet/dist/leaflet.css";

type RiskPoint = {
  id: string;
  name: string;
  city: string;
  category: string;
  level: "Critical" | "High" | "Medium" | "Low";
  score: number;
  lat: number;
  lng: number;
  detail: string;
};
const points: RiskPoint[] = [
  {
    id: "R-1042",
    name: "Suspicious vendor payments",
    city: "New Delhi",
    category: "Fraud",
    level: "Critical",
    score: 94,
    lat: 28.6139,
    lng: 77.209,
    detail: "Repeated high-value payments flagged across 3 accounts.",
  },
  {
    id: "R-1038",
    name: "Data residency exposure",
    city: "Mumbai",
    category: "Data privacy",
    level: "High",
    score: 82,
    lat: 19.076,
    lng: 72.8777,
    detail: "Potential cross-border transfer without a recorded assessment.",
  },
  {
    id: "R-1029",
    name: "Supplier control gap",
    city: "Bengaluru",
    category: "Third-party",
    level: "High",
    score: 78,
    lat: 12.9716,
    lng: 77.5946,
    detail: "Critical supplier evidence is overdue.",
  },
  {
    id: "R-1021",
    name: "Access review overdue",
    city: "Hyderabad",
    category: "Access control",
    level: "Medium",
    score: 61,
    lat: 17.385,
    lng: 78.4867,
    detail: "Quarterly access certification is pending.",
  },
  {
    id: "R-1017",
    name: "Policy exception",
    city: "Chennai",
    category: "Compliance",
    level: "Low",
    score: 28,
    lat: 13.0827,
    lng: 80.2707,
    detail: "Low-impact exception with compensating control.",
  },
  {
    id: "R-1011",
    name: "Warehouse safety incident",
    city: "Pune",
    category: "Operations",
    level: "Medium",
    score: 56,
    lat: 18.5204,
    lng: 73.8567,
    detail: "Incident investigation is in progress.",
  },
];
const color = {
  Critical: "#fb6476",
  High: "#f59e0b",
  Medium: "#5b9cff",
  Low: "#36c99a",
};
export default function GeospatialMap() {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const visible = useMemo(
    () =>
      points.filter(
        (p) =>
          (filter === "All" || p.level === filter) &&
          `${p.name} ${p.city} ${p.category}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [filter, query],
  );
  const counts = ["Critical", "High", "Medium", "Low"].map((level) => ({
    level,
    count: points.filter((p) => p.level === level).length,
  }));
  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <div className="eyebrow">GEOSPATIAL INTELLIGENCE</div>
          <h1>Risk intelligence map</h1>
          <p>
            Explore location-linked exposure, incidents and compliance signals
            across regions.
          </p>
        </div>
        <div className="heading-action">
          <button className="btn btn-secondary">
            <Layers3 size={15} /> Layers
          </button>
          <button className="btn btn-primary">
            <SlidersHorizontal size={15} /> Configure view
          </button>
        </div>
      </div>
      <div className="geo-kpis">
        {counts.map((x) => (
          <div className="geo-kpi" key={x.level}>
            <span
              className="geo-dot"
              style={{ background: color[x.level as keyof typeof color] }}
            />
            <div>
              <b>{x.count}</b>
              <small>{x.level} risks</small>
            </div>
          </div>
        ))}
      </div>
      <div className="geo-layout">
        <section className="panel geo-map-panel">
          <div className="panel-head">
            <div>
              <b>Regional exposure</b>
              <small>India · Risk events by reported location</small>
            </div>
            <span className="live-pill">● LIVE VIEW</span>
          </div>
          <MapContainer
            center={[22.8, 79.2]}
            zoom={4.6}
            scrollWheelZoom={true}
            zoomControl={false}
            className="risk-map"
          >
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <ZoomControl position="bottomright" />
            {visible.map((p) => (
              <CircleMarker
                key={p.id}
                center={[p.lat, p.lng]}
                radius={Math.max(8, p.score / 8)}
                pathOptions={{
                  color: color[p.level],
                  fillColor: color[p.level],
                  fillOpacity: 0.72,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="map-popup">
                    <b>{p.name}</b>
                    <span>
                      {p.city} · {p.category}
                    </span>
                    <strong style={{ color: color[p.level] }}>
                      {p.level} · {p.score}/100
                    </strong>
                    <p>{p.detail}</p>
                    <small>{p.id}</small>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
          <div className="map-legend">
            {Object.entries(color).map(([k, v]) => (
              <span key={k}>
                <i style={{ background: v }} />
                {k}
              </span>
            ))}
          </div>
        </section>
        <aside className="panel geo-list">
          <div className="panel-head">
            <div>
              <b>Mapped risk events</b>
              <small>{visible.length} locations displayed</small>
            </div>
            <MapPin size={17} />
          </div>
          <div className="geo-search">
            <Search size={15} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search location or risk"
            />
          </div>
          <div className="filter-chips">
            {["All", "Critical", "High", "Medium", "Low"].map((x) => (
              <button
                className={filter === x ? "selected" : ""}
                key={x}
                onClick={() => setFilter(x)}
              >
                {x}
              </button>
            ))}
          </div>
          <div className="geo-event-list">
            {visible.map((p) => (
              <article className="geo-event" key={p.id}>
                <span
                  className="geo-event-dot"
                  style={{ background: color[p.level] }}
                />
                <div>
                  <b>{p.name}</b>
                  <small>
                    {p.city} · {p.category}
                  </small>
                  <p>{p.detail}</p>
                </div>
                <strong>{p.score}</strong>
              </article>
            ))}
          </div>
          <div className="geo-note">
            <AlertTriangle size={14} /> Demo geospatial records. Connect the
            risk API to load your organization's live incidents.
          </div>
        </aside>
      </div>
    </div>
  );
}
