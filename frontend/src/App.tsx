import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout";
import ProtectedRoute from "./components/layout/ProtectedRoute";
import AuditManagement from "./pages/AuditManagement";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Risks from "./pages/Risks";
import Compliance from "./pages/Compliance";
import AuditFindings from "./pages/AuditFindings";
import Register from "./pages/Register";


import {
  Documents,
  Assistant,
  Fraud,
  Reports,
  Audit,
  UsersPage,
  Settings,
} from "./pages/Operations";

import Vendors from "./pages/Vendors";
import Incidents from "./pages/Incidents";
import Policies from "./pages/Policies";
import Tasks from "./pages/Tasks";
import Analytics from "./pages/Analytics";
import GeospatialMap from "./pages/GeospatialMap";
import AIStudio from "./pages/AIStudio";
import NLPWorkbench from "./pages/NLPWorkbench";
import KnowledgeBase from "./pages/KnowledgeBase";
import AuditLogs from "./pages/AuditLogs";


export default function App() {
  return (
    <Routes>
      {}
      <Route path="/login" element={<Login />} />
<Route path="/register" element={<Register />} />
      {}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="risks" element={<Risks />} />
        <Route path="compliance" element={<Compliance />} />
        <Route path="documents" element={<Documents />} />
        <Route path="assistant" element={<Assistant />} />
        <Route path="fraud" element={<Fraud />} />
        <Route path="reports" element={<Reports />} />
       <Route path="audit" element={<AuditManagement />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="vendors" element={<Vendors />} />
        <Route path="incidents" element={<Incidents />} />
        <Route path="policies" element={<Policies />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="map" element={<GeospatialMap />} />
        <Route path="ai-studio" element={<AIStudio />} />
        <Route path="nlp-workbench" element={<NLPWorkbench />} />
        <Route path="knowledge-base" element={<KnowledgeBase />} />
        <Route path="settings" element={<Settings />} />
        <Route path="audit-findings" element={<AuditFindings />} />
        <Route path="audit-logs" element={<AuditLogs />} />

        
      </Route>

      {}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}