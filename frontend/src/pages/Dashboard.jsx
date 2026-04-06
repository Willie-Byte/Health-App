import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getDocuments } from "../api/intakeApi";
import { useAuth } from "../context/AuthContext";
import UploadPage from "./UploadPage";
import DocumentTable from "../components/DocumentTable";
import ReviewPanelPage from "./ReviewPanelPage";
import DocumentDetailsPage from "./DocumentDetailsPage";

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [documents, setDocuments] = useState([]);
  const [selectedPanelId, setSelectedPanelId] = useState(null);
  const [selectedDocumentId, setSelectedDocumentId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDocuments = async () => {
    try {
      setError("");
      setLoading(true);

      const data = await getDocuments();
      setDocuments(data);

      if (!selectedDocumentId && data.length > 0) {
        setSelectedDocumentId(data[0].id);
      }
    } catch (error) {
      console.error("Failed to load documents:", error);

      if (error?.response?.status === 401 || error?.response?.status === 403) {
        logout();
        navigate("/login");
        return;
      }

      setError("Failed to load documents.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div style={{ padding: "2rem", fontFamily: "Arial, sans-serif" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1rem",
          gap: "1rem",
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1 style={{ marginBottom: "0.5rem" }}>Lab Ingestion Dashboard</h1>
          <p style={{ margin: 0 }}>
            Signed in as <strong>{user?.full_name}</strong> ({user?.role})
          </p>
        </div>

        <button onClick={handleLogout}>Logout</button>
      </div>

      {error ? (
        <div style={{ marginBottom: "1rem", color: "red" }}>{error}</div>
      ) : null}

      <UploadPage onUploadSuccess={loadDocuments} />

      {loading ? (
        <p>Loading documents...</p>
      ) : (
        <>
          <DocumentTable
            documents={documents}
            onRefresh={loadDocuments}
            onPanelCreated={(panel) => setSelectedPanelId(panel.id)}
            onSelectDocument={(documentId) => setSelectedDocumentId(documentId)}
          />

          <DocumentDetailsPage
            documentId={selectedDocumentId}
            onPanelCreated={(panel) => setSelectedPanelId(panel.id)}
            onRefreshDocuments={loadDocuments}
          />

          <div style={{ marginTop: "2rem" }}>
            <ReviewPanelPage forcedPanelId={selectedPanelId} />
          </div>
        </>
      )}
    </div>
  );
}