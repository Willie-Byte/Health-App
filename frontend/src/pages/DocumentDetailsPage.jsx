import React, { useEffect, useState } from "react";
import {
  getDocumentById,
  getExtractionPreview,
  runOcrForDocument,
  parseAndSaveDocument,
} from "../api/intakeApi";
import StatusBadge from "../components/StatusBadge";

export default function DocumentDetailsPage({
  documentId,
  onPanelCreated,
  onRefreshDocuments,
}) {
  const [document, setDocument] = useState(null);
  const [extractionPreview, setExtractionPreview] = useState(null);
  const [editableExtraction, setEditableExtraction] = useState(null);
  const [loadingAction, setLoadingAction] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    if (documentId) {
      loadDocument();
      setExtractionPreview(null);
      setEditableExtraction(null);
      setMessage({ type: "", text: "" });
    }
  }, [documentId]);

  const loadDocument = async () => {
    try {
      const data = await getDocumentById(documentId);
      setDocument(data);
    } catch (error) {
      console.error("Failed to load document:", error);
      setMessage({ type: "error", text: "Failed to load document details." });
    }
  };

  const handleRunOcr = async () => {
    try {
      setLoadingAction("ocr");
      setMessage({ type: "", text: "" });
      setExtractionPreview(null);
      setEditableExtraction(null);
      await runOcrForDocument(documentId);
      await loadDocument();
      if (onRefreshDocuments) await onRefreshDocuments();
      setMessage({ type: "success", text: "OCR completed successfully." });
    } catch (error) {
      console.error("OCR failed:", error);
      setMessage({
        type: "error",
        text: error.response?.data?.detail || "OCR failed.",
      });
    } finally {
      setLoadingAction("");
    }
  };

  const handleExtract = async () => {
    try {
      setLoadingAction("extract");
      setMessage({ type: "", text: "" });
      const data = await getExtractionPreview(documentId);
      setExtractionPreview(data);
      setEditableExtraction(JSON.parse(JSON.stringify(data)));
      await loadDocument();
      setMessage({ type: "success", text: "Extraction preview loaded." });
    } catch (error) {
      console.error("Extraction failed:", error);
      setMessage({
        type: "error",
        text: error.response?.data?.detail || "Extraction failed.",
      });
    } finally {
      setLoadingAction("");
    }
  };

  const handleParseAndSave = async () => {
    if (!canParse) {
      setMessage({
        type: "error",
        text: "Run extraction preview and confirm extracted results exist before parsing.",
      });
      return;
    }

    try {
      setLoadingAction("parse");
      setMessage({ type: "", text: "" });
      const panel = await parseAndSaveDocument(
        documentId,
        editableExtraction || extractionPreview
      );
      if (onRefreshDocuments) await onRefreshDocuments();
      if (onPanelCreated) onPanelCreated(panel);
      setMessage({ type: "success", text: "Document parsed and panel created." });
    } catch (error) {
      console.error("Parse and save failed:", error);
      setMessage({
        type: "error",
        text: error.response?.data?.detail || "Parse and save failed.",
      });
    } finally {
      setLoadingAction("");
    }
  };

  const updateExtractionField = (field, value) => {
    setEditableExtraction((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const updateExtractionResultField = (index, field, value) => {
    setEditableExtraction((prev) => {
      const nextResults = [...(prev?.results || [])];
      nextResults[index] = {
        ...nextResults[index],
        [field]: value,
      };
      return {
        ...prev,
        results: nextResults,
      };
    });
  };

  if (!documentId) {
    return (
      <div
        style={{
          marginTop: "2rem",
          padding: "1.25rem",
          borderRadius: "12px",
          background: "#ffffff",
          border: "1px solid #e5e7eb",
          color: "#6b7280",
        }}
      >
        Select a document to view its details.
      </div>
    );
  }

  const hasOcrText = !!document?.ocr_text;
  const hasExtractionPreview = !!editableExtraction;
  const hasExtractedResults = (editableExtraction?.results ?? []).length > 0;
  const canParse = hasExtractionPreview && hasExtractedResults;
  const parseBlockers = [
    !hasExtractionPreview ? "Run extraction preview first." : null,
    hasExtractionPreview && !hasExtractedResults
      ? "No extracted results found. Parsing is blocked."
      : null,
  ].filter(Boolean);

  return (
    <div
      style={{
        marginTop: "2rem",
        padding: "1.5rem",
        borderRadius: "16px",
        background: "#f8fafc",
        border: "1px solid #e5e7eb",
      }}
    >
      <div style={{ marginBottom: "1.25rem" }}>
        <h2 style={{ margin: 0, fontSize: "1.7rem", color: "#111827" }}>
          Document Details
        </h2>
        <p style={{ margin: "0.4rem 0 0", color: "#6b7280" }}>
          View OCR output and extraction preview before parsing.
        </p>
      </div>

      {message.text && (
        <div
          style={{
            marginBottom: "1rem",
            padding: "0.9rem 1rem",
            borderRadius: "10px",
            border: `1px solid ${message.type === "success" ? "#86efac" : "#fca5a5"}`,
            background: message.type === "success" ? "#f0fdf4" : "#fef2f2",
            color: message.type === "success" ? "#166534" : "#991b1b",
            fontWeight: "600",
          }}
        >
          {message.text}
        </div>
      )}

      {document && (
        <>
          {!canParse && (
            <div
              style={{
                marginBottom: "1rem",
                padding: "1rem",
                borderRadius: "12px",
                border: "1px solid #fcd34d",
                background: "#fffbeb",
                color: "#92400e",
              }}
            >
              <div style={{ fontWeight: "700", marginBottom: "0.5rem" }}>
                Parse & Save is currently blocked
              </div>
              <ul style={{ margin: 0, paddingLeft: "1.2rem" }}>
                {parseBlockers.map((blocker, index) => (
                  <li key={index}>{blocker}</li>
                ))}
              </ul>
            </div>
          )}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "1rem",
              marginBottom: "1.5rem",
            }}
          >
            <InfoCard title="Document Info">
              <InfoRow label="Document ID" value={document.id} />
              <InfoRow label="Path" value={document.pdf_path} />
              <div style={{ marginBottom: "0.85rem" }}>
                <div
                  style={{
                    fontSize: "0.85rem",
                    color: "#6b7280",
                    marginBottom: "0.25rem",
                    fontWeight: "600",
                  }}
                >
                  Status
                </div>
                <StatusBadge status={document.status} />
              </div>
              <InfoRow label="Created" value={document.created_at} />
            </InfoCard>

            <InfoCard title="Workflow Status">
              <WorkflowRow
                label="OCR Ready"
                status={hasOcrText ? "success" : "pending_review"}
                text={hasOcrText ? "OCR text available" : "Run OCR first"}
              />
              <WorkflowRow
                label="Extraction Ready"
                status={hasExtractionPreview ? "success" : "pending_review"}
                text={
                  hasExtractionPreview
                    ? "Extraction preview loaded"
                    : "Preview extract required"
                }
              />
              <WorkflowRow
                label="Results Found"
                status={hasExtractedResults ? "success" : "pending_review"}
                text={
                  hasExtractedResults
                    ? `${editableExtraction.results.length} extracted result(s)`
                    : "No extracted results yet"
                }
              />
              <WorkflowRow
                label="Ready to Parse"
                status={canParse ? "success" : "pending_review"}
                text={canParse ? "Safe to create panel" : "Blocked"}
              />
            </InfoCard>

            <InfoCard title="Actions">
              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                <button
                  onClick={handleRunOcr}
                  disabled={loadingAction !== ""}
                  style={getButtonStyle("#7c3aed", loadingAction !== "")}
                >
                  {loadingAction === "ocr" ? "Running OCR..." : "Run OCR"}
                </button>

                <button
                  onClick={handleExtract}
                  disabled={loadingAction !== "" || !hasOcrText}
                  style={getButtonStyle(
                    "#2563eb",
                    loadingAction !== "" || !hasOcrText
                  )}
                >
                  {loadingAction === "extract" ? "Extracting..." : "Preview Extract"}
                </button>

                <button
                  onClick={handleParseAndSave}
                  disabled={loadingAction !== "" || !canParse}
                  style={getButtonStyle(
                    "#16a34a",
                    loadingAction !== "" || !canParse
                  )}
                >
                  {loadingAction === "parse" ? "Parsing..." : "Parse & Save"}
                </button>
              </div>
            </InfoCard>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "1rem",
            }}
          >
            <InfoCard title="OCR Text Preview">
              <pre
                style={{
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                  margin: 0,
                  fontFamily: "monospace",
                  fontSize: "0.92rem",
                  lineHeight: "1.5",
                  color: "#374151",
                  maxHeight: "420px",
                  overflowY: "auto",
                }}
              >
                {document.ocr_text || "No OCR text available yet."}
              </pre>
            </InfoCard>

            <InfoCard title="Extraction Preview">
              {!editableExtraction ? (
                <div style={{ color: "#6b7280" }}>
                  Run Preview Extract to see extracted data.
                </div>
              ) : (
                <div>
                  <EditableField
                    label="Patient Name"
                    value={editableExtraction.patient_name || ""}
                    onChange={(value) => updateExtractionField("patient_name", value)}
                  />
                  <EditableField
                    label="DOB"
                    value={editableExtraction.dob || ""}
                    onChange={(value) => updateExtractionField("dob", value)}
                  />
                  <EditableField
                    label="Sex"
                    value={editableExtraction.sex || ""}
                    onChange={(value) => updateExtractionField("sex", value)}
                  />
                  <EditableField
                    label="Collection Date"
                    value={editableExtraction.collection_date || ""}
                    onChange={(value) =>
                      updateExtractionField("collection_date", value)
                    }
                  />
                  <EditableField
                    label="Reported Date"
                    value={editableExtraction.reported_date || ""}
                    onChange={(value) =>
                      updateExtractionField("reported_date", value)
                    }
                  />

                  <div style={{ marginTop: "1rem" }}>
                    <div
                      style={{
                        fontSize: "0.95rem",
                        fontWeight: "700",
                        color: "#111827",
                        marginBottom: "0.5rem",
                      }}
                    >
                      Extracted Results
                    </div>

                    {editableExtraction.results?.length ? (
                      <div style={{ display: "grid", gap: "0.75rem" }}>
                        {editableExtraction.results.map((result, index) => (
                          <div
                            key={index}
                            style={{
                              border: "1px solid #e5e7eb",
                              borderRadius: "10px",
                              padding: "0.75rem",
                              background: "#f9fafb",
                            }}
                          >
                            <div><b>Raw Test:</b> {result.raw_test_name}</div>
                            <div><b>Canonical:</b> {result.canonical_test_name}</div>
                            <div><b>LOINC:</b> {result.loinc_code}</div>

                            <EditableField
                              label="Value"
                              value={result.value || ""}
                              onChange={(value) =>
                                updateExtractionResultField(index, "value", value)
                              }
                            />

                            <EditableField
                              label="Units"
                              value={result.units || ""}
                              onChange={(value) =>
                                updateExtractionResultField(index, "units", value)
                              }
                            />

                            <EditableField
                              label="Reference Range"
                              value={result.reference_range || ""}
                              onChange={(value) =>
                                updateExtractionResultField(
                                  index,
                                  "reference_range",
                                  value
                                )
                              }
                            />

                            <EditableField
                              label="Flag"
                              value={result.flag || ""}
                              onChange={(value) =>
                                updateExtractionResultField(index, "flag", value)
                              }
                            />

                            <div><b>Validation:</b> {result.validation_status}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ color: "#6b7280" }}>No extracted results found.</div>
                    )}
                  </div>
                </div>
              )}
            </InfoCard>
          </div>
        </>
      )}
    </div>
  );
}

function EditableField({ label, value, onChange }) {
  return (
    <div style={{ marginBottom: "0.85rem", marginTop: "0.6rem" }}>
      <div
        style={{
          fontSize: "0.85rem",
          color: "#6b7280",
          marginBottom: "0.25rem",
          fontWeight: "600",
        }}
      >
        {label}
      </div>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: "100%",
          padding: "0.65rem 0.75rem",
          borderRadius: "8px",
          border: "1px solid #d1d5db",
          fontSize: "0.95rem",
          color: "#111827",
          background: "#ffffff",
        }}
      />
    </div>
  );
}

function WorkflowRow({ label, status, text }) {
  return (
    <div style={{ marginBottom: "1rem" }}>
      <div
        style={{
          fontSize: "0.85rem",
          color: "#6b7280",
          marginBottom: "0.25rem",
          fontWeight: "600",
        }}
      >
        {label}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.6rem",
          flexWrap: "wrap",
        }}
      >
        <StatusBadge status={status} />
        <span style={{ color: "#374151", fontSize: "0.95rem", fontWeight: "600" }}>
          {text}
        </span>
      </div>
    </div>
  );
}

function InfoCard({ title, children }) {
  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: "14px",
        padding: "1.25rem",
        boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
      }}
    >
      <h3
        style={{
          marginTop: 0,
          marginBottom: "1rem",
          fontSize: "1.25rem",
          color: "#111827",
        }}
      >
        {title}
      </h3>
      {children}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div style={{ marginBottom: "0.85rem" }}>
      <div
        style={{
          fontSize: "0.85rem",
          color: "#6b7280",
          marginBottom: "0.25rem",
          fontWeight: "600",
        }}
      >
        {label}
      </div>
      <div
        style={{
          color: "#111827",
          fontSize: "0.98rem",
          fontWeight: "600",
          wordBreak: "break-word",
        }}
      >
        {value || "—"}
      </div>
    </div>
  );
}

function getButtonStyle(background, disabled) {
  return {
    padding: "0.75rem 1.1rem",
    borderRadius: "10px",
    border: "none",
    background: disabled ? "#9ca3af" : background,
    color: "#ffffff",
    fontWeight: "700",
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.7 : 1,
  };
}