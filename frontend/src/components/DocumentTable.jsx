import React, { useState } from "react";
import {
  runOcrForDocument,
  extractDocumentData,
  parseAndSaveDocument,
} from "../api/intakeApi";
import StatusBadge from "./StatusBadge";

export default function DocumentTable({
  documents = [],
  onRefresh,
  onPanelCreated,
  onSelectDocument,
}) {
  const [loadingId, setLoadingId] = useState(null);

  const handleRunOcr = async (documentId) => {
    try {
      setLoadingId(documentId);
      await runOcrForDocument(documentId);
      if (onRefresh) onRefresh();
    } catch (error) {
      console.error("OCR failed:", error);
    } finally {
      setLoadingId(null);
    }
  };

  const handleExtract = async (documentId) => {
    try {
      setLoadingId(documentId);
      await extractDocumentData(documentId);
      if (onRefresh) onRefresh();
      if (onSelectDocument) onSelectDocument(documentId);
    } catch (error) {
      console.error("Extract failed:", error);
    } finally {
      setLoadingId(null);
    }
  };

  const handleParseAndSave = async (documentId) => {
    try {
      setLoadingId(documentId);
      const panel = await parseAndSaveDocument(documentId);
      if (onRefresh) onRefresh();
      if (onPanelCreated) onPanelCreated(panel);
      if (onSelectDocument) onSelectDocument(documentId);
    } catch (error) {
      console.error("Parse and save failed:", error);
    } finally {
      setLoadingId(null);
    }
  };

  if (!documents.length) {
    return <p>No uploaded documents found.</p>;
  }

  return (
    <div
      style={{
        border: "1px solid #d1d5db",
        borderRadius: "12px",
        padding: "1.25rem",
        background: "#ffffff",
        boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
      }}
    >
      <h2 style={{ marginTop: 0, marginBottom: "1rem" }}>Uploaded Documents</h2>

      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            minWidth: "980px",
          }}
        >
          <thead>
            <tr style={{ background: "#f3f4f6" }}>
              <th style={thStyle}>ID</th>
              <th style={thStyle}>Path</th>
              <th style={thStyle}>Status</th>
              <th style={thStyle}>Created</th>
              <th style={thStyle}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {documents.map((doc, index) => (
              <tr
                key={doc.id}
                style={{
                  background: index % 2 === 0 ? "#ffffff" : "#f9fafb",
                  borderBottom: "1px solid #e5e7eb",
                }}
              >
                <td style={tdStyle}>{doc.id}</td>
                <td style={tdStyle}>{doc.pdf_path}</td>
                <td style={tdStyle}>
                  <StatusBadge status={doc.status} />
                </td>
                <td style={tdStyle}>{doc.created_at}</td>
                <td style={tdStyle}>
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    <button
                      onClick={() => onSelectDocument && onSelectDocument(doc.id)}
                      style={buttonStyle}
                    >
                      View
                    </button>

                    <button
                      onClick={() => handleRunOcr(doc.id)}
                      disabled={loadingId === doc.id}
                      style={buttonStyle}
                    >
                      OCR
                    </button>

                    <button
                      onClick={() => handleExtract(doc.id)}
                      disabled={loadingId === doc.id}
                      style={buttonStyle}
                    >
                      Extract
                    </button>

                    <button
                      onClick={() => handleParseAndSave(doc.id)}
                      disabled={loadingId === doc.id}
                      style={buttonStyle}
                    >
                      Parse & Save
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const thStyle = {
  textAlign: "left",
  padding: "0.85rem",
  fontSize: "0.95rem",
  fontWeight: "700",
  color: "#111827",
};

const tdStyle = {
  padding: "0.85rem",
  verticalAlign: "top",
  color: "#1f2937",
  fontSize: "0.95rem",
};

const buttonStyle = {
  padding: "0.45rem 0.8rem",
  borderRadius: "8px",
  border: "1px solid #d1d5db",
  background: "#ffffff",
  cursor: "pointer",
  fontWeight: "600",
};