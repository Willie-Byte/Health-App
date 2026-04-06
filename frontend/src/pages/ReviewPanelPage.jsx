import React, { useEffect, useState } from "react";
import {
  getParsedPanels,
  getParsedPanelById,
  getWritebackEvents,
  getPanelAudit,
  updateReviewStatus,
  triggerWriteback,
  matchPatientForPanel,
  updateParsedResult,
  resetReviewStatus,
} from "../api/intakeApi";
import ParsedResultsTable from "../components/ParsedResultsTable";
import StatusBadge from "../components/StatusBadge";

export default function ReviewPanelPage({ forcedPanelId = null }) {
  const [panels, setPanels] = useState([]);
  const [selectedPanelId, setSelectedPanelId] = useState(null);
  const [panel, setPanel] = useState(null);
  const [writebackEvents, setWritebackEvents] = useState([]);
  const [auditEvents, setAuditEvents] = useState([]);
  const [loadingAction, setLoadingAction] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    loadPanels();
  }, []);

  useEffect(() => {
    if (forcedPanelId) {
      setSelectedPanelId(forcedPanelId);
    }
  }, [forcedPanelId]);

  useEffect(() => {
    if (selectedPanelId) {
      loadPanelDetails(selectedPanelId);
      loadWritebackEvents(selectedPanelId);
      loadAuditEvents(selectedPanelId);
    }
  }, [selectedPanelId]);

  const loadPanels = async () => {
    try {
      const data = await getParsedPanels();
      setPanels(data);

      if (!selectedPanelId && data.length > 0 && !forcedPanelId) {
        setSelectedPanelId(data[0].id);
      }
    } catch (error) {
      console.error("Failed to load panels:", error);
    }
  };

  const loadPanelDetails = async (panelId) => {
    try {
      const data = await getParsedPanelById(panelId);
      setPanel(data);
    } catch (error) {
      console.error("Failed to load panel:", error);
    }
  };

  const loadWritebackEvents = async (panelId) => {
    try {
      const data = await getWritebackEvents(panelId);
      setWritebackEvents(data);
    } catch (error) {
      console.error("Failed to load writeback events:", error);
    }
  };

  const loadAuditEvents = async (panelId) => {
    try {
      const data = await getPanelAudit(panelId);
      setAuditEvents(data);
    } catch (error) {
      console.error("Failed to load audit events:", error);
    }
  };

  const refreshCurrentPanel = async () => {
    if (!selectedPanelId) return;
    await loadPanelDetails(selectedPanelId);
    await loadWritebackEvents(selectedPanelId);
    await loadAuditEvents(selectedPanelId);
    await loadPanels();
  };

  const clearMessage = () => {
    setMessage({ type: "", text: "" });
  };

  const handleReviewStatus = async (status) => {
    try {
      clearMessage();
      setLoadingAction(status === "approved" ? "approve" : "reject");
      await updateReviewStatus(selectedPanelId, status, "Wilson");
      await refreshCurrentPanel();
      setMessage({
        type: "success",
        text: `Panel ${status === "approved" ? "approved" : "rejected"} successfully.`,
      });
    } catch (error) {
      console.error("Failed to update review status:", error);
      setMessage({
        type: "error",
        text: error.response?.data?.detail || "Failed to update review status.",
      });
    } finally {
      setLoadingAction("");
    }
  };

  const handleResetReview = async () => {
    try {
      clearMessage();
      setLoadingAction("reset");
      await resetReviewStatus(selectedPanelId);
      await refreshCurrentPanel();
      setMessage({
        type: "success",
        text: "Panel reset to pending review.",
      });
    } catch (error) {
      console.error("Failed to reset review status:", error);
      setMessage({
        type: "error",
        text: error.response?.data?.detail || "Failed to reset review status.",
      });
    } finally {
      setLoadingAction("");
    }
  };

  const handleMatchPatient = async () => {
    try {
      clearMessage();
      setLoadingAction("match");
      await matchPatientForPanel(selectedPanelId);
      await refreshCurrentPanel();
      setMessage({
        type: "success",
        text: "Patient matched successfully.",
      });
    } catch (error) {
      console.error("Failed to match patient:", error);
      setMessage({
        type: "error",
        text: error.response?.data?.detail || "Failed to match patient.",
      });
    } finally {
      setLoadingAction("");
    }
  };

  const handleWriteback = async () => {
    try {
      clearMessage();
      setLoadingAction("writeback");
      await triggerWriteback(selectedPanelId);
      await refreshCurrentPanel();
      setMessage({
        type: "success",
        text: "Writeback completed successfully.",
      });
    } catch (error) {
      console.error("Failed to trigger writeback:", error);
      setMessage({
        type: "error",
        text: error.response?.data?.detail || "Writeback failed.",
      });
    } finally {
      setLoadingAction("");
    }
  };

  const handleEdit = async (resultId, updates) => {
    try {
      clearMessage();
      await updateParsedResult(selectedPanelId, resultId, updates);
      await refreshCurrentPanel();
      setMessage({
        type: "success",
        text: "Result updated successfully.",
      });
    } catch (error) {
      console.error("Failed to update parsed result:", error);
      setMessage({
        type: "error",
        text: error.response?.data?.detail || "Failed to update parsed result.",
      });
    }
  };

  const isMatched = !!panel?.patient_match_id;
  const isApproved = panel?.review_status === "approved";
  const isRejected = panel?.review_status === "rejected";
  const hasValidResults =
    (panel?.results ?? []).length > 0 &&
    (panel?.results ?? []).every(
      (result) => result.validation_status === "valid"
    );

  const canApprove = !!panel && isMatched && !isApproved && !isRejected;
  const canReject = !!panel && !isRejected;
  const canReset = !!panel && isRejected;
  const canWriteback = !!panel && isMatched && isApproved && hasValidResults;

  const writebackBlockers = [
    !isMatched ? "Patient must be matched before writeback." : null,
    !isApproved ? "Panel must be approved before writeback." : null,
    !hasValidResults ? "All parsed lab results must be valid before writeback." : null,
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
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
          flexWrap: "wrap",
          marginBottom: "1.5rem",
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: "2rem",
              color: "#111827",
            }}
          >
            Parsed Lab Panel Review
          </h1>
          <p
            style={{
              margin: "0.4rem 0 0",
              color: "#6b7280",
              fontSize: "0.95rem",
            }}
          >
            Review extracted lab data before writeback.
          </p>
        </div>

        <select
          value={selectedPanelId || ""}
          onChange={(e) => setSelectedPanelId(Number(e.target.value))}
          style={{
            padding: "0.75rem 1rem",
            borderRadius: "10px",
            border: "1px solid #d1d5db",
            background: "#ffffff",
            fontSize: "0.95rem",
            minWidth: "220px",
          }}
        >
          <option value="">Select a panel</option>
          {panels.map((p) => (
            <option key={p.id} value={p.id}>
              Panel #{p.id} - {p.patient_name}
            </option>
          ))}
        </select>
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

      {panel && !canWriteback && (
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
            Writeback is currently blocked
          </div>
          <ul style={{ margin: 0, paddingLeft: "1.2rem" }}>
            {writebackBlockers.map((blocker, index) => (
              <li key={index}>{blocker}</li>
            ))}
          </ul>
        </div>
      )}

      {panel && (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "1rem",
              marginBottom: "1.5rem",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e5e7eb",
                borderRadius: "14px",
                padding: "1.25rem",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <h2
                style={{
                  marginTop: 0,
                  marginBottom: "1rem",
                  fontSize: "1.35rem",
                  color: "#111827",
                }}
              >
                Patient Info
              </h2>

              <InfoRow label="Name" value={panel.patient_name} />
              <InfoRow label="DOB" value={panel.dob} />
              <InfoRow label="Collection Date" value={panel.collection_date} />
              <InfoRow label="Reported Date" value={panel.reported_date} />
            </div>

            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e5e7eb",
                borderRadius: "14px",
                padding: "1.25rem",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <h2
                style={{
                  marginTop: 0,
                  marginBottom: "1rem",
                  fontSize: "1.35rem",
                  color: "#111827",
                }}
              >
                Review Summary
              </h2>

              <InfoRow
                label="Patient Match ID"
                value={panel.patient_match_id ?? "—"}
              />
              <InfoRow
                label="Match Confidence"
                value={panel.patient_match_confidence ?? "—"}
              />
              <InfoRow
                label="Parse Confidence"
                value={panel.parse_confidence ?? "—"}
              />
              <div style={{ marginBottom: "0.85rem" }}>
                <div
                  style={{
                    fontSize: "0.85rem",
                    color: "#6b7280",
                    marginBottom: "0.35rem",
                    fontWeight: "600",
                  }}
                >
                  Status
                </div>
                <StatusBadge status={panel.review_status} />
              </div>

              <div style={{ marginTop: "1rem" }}>
                <div
                  style={{
                    fontSize: "0.85rem",
                    color: "#6b7280",
                    marginBottom: "0.35rem",
                    fontWeight: "600",
                  }}
                >
                  Ready for Writeback
                </div>
                <StatusBadge status={canWriteback ? "success" : "pending_review"} />
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              gap: "0.75rem",
              flexWrap: "wrap",
              marginBottom: "1.5rem",
            }}
          >
            <button
              onClick={handleMatchPatient}
              disabled={loadingAction !== "" || isMatched}
              style={getButtonStyle("#7c3aed", loadingAction !== "" || isMatched)}
            >
              {loadingAction === "match" ? "Matching..." : "Match Patient"}
            </button>

            <button
              onClick={handleResetReview}
              disabled={loadingAction !== "" || !canReset}
              style={getButtonStyle("#f59e0b", loadingAction !== "" || !canReset)}
            >
              {loadingAction === "reset" ? "Resetting..." : "Reset Review"}
            </button>

            <button
              onClick={() => handleReviewStatus("approved")}
              disabled={!canApprove || loadingAction !== ""}
              style={getButtonStyle("#16a34a", !canApprove || loadingAction !== "")}
            >
              {loadingAction === "approve" ? "Approving..." : "Approve"}
            </button>

            <button
              onClick={() => handleReviewStatus("rejected")}
              disabled={!canReject || loadingAction !== ""}
              style={getButtonStyle("#dc2626", !canReject || loadingAction !== "")}
            >
              {loadingAction === "reject" ? "Rejecting..." : "Reject"}
            </button>

            <button
              onClick={handleWriteback}
              disabled={!canWriteback || loadingAction !== ""}
              style={getButtonStyle("#2563eb", !canWriteback || loadingAction !== "")}
            >
              {loadingAction === "writeback" ? "Sending..." : "Send Writeback"}
            </button>
          </div>

          <div style={{ marginBottom: "2rem" }}>
            <h2
              style={{
                marginBottom: "0.9rem",
                fontSize: "1.4rem",
                color: "#111827",
              }}
            >
              Parsed Results
            </h2>
            <ParsedResultsTable results={panel.results} onEdit={handleEdit} />
          </div>

          <div style={{ marginBottom: "2rem" }}>
            <h2
              style={{
                marginBottom: "0.9rem",
                fontSize: "1.4rem",
                color: "#111827",
              }}
            >
              Review Audit
            </h2>

            {auditEvents.length === 0 ? (
              <div
                style={{
                  background: "#ffffff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "12px",
                  padding: "1rem",
                  color: "#6b7280",
                }}
              >
                No audit events yet.
              </div>
            ) : (
              <div style={{ display: "grid", gap: "1rem" }}>
                {auditEvents.map((event) => (
                  <div
                    key={event.id}
                    style={{
                      background: "#ffffff",
                      border: "1px solid #e5e7eb",
                      borderRadius: "12px",
                      padding: "1rem",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                    }}
                  >
                    <div
                      style={{
                        marginBottom: "0.5rem",
                        fontWeight: "700",
                        color: "#111827",
                      }}
                    >
                      {event.action}
                    </div>

                    <div style={{ color: "#4b5563", marginBottom: "0.35rem" }}>
                      Reviewer: {event.reviewer_name}
                    </div>

                    <div style={{ color: "#4b5563", marginBottom: "0.75rem" }}>
                      Timestamp: {event.timestamp}
                    </div>

                    <AuditDetails event={event} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2
              style={{
                marginBottom: "0.9rem",
                fontSize: "1.4rem",
                color: "#111827",
              }}
            >
              Writeback Events
            </h2>

            {writebackEvents.length === 0 ? (
              <div
                style={{
                  background: "#ffffff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "12px",
                  padding: "1rem",
                  color: "#6b7280",
                }}
              >
                No writeback events yet.
              </div>
            ) : (
              <div style={{ display: "grid", gap: "1rem" }}>
                {writebackEvents.map((event) => (
                  <div
                    key={event.id}
                    style={{
                      background: "#ffffff",
                      border: "1px solid #e5e7eb",
                      borderRadius: "12px",
                      padding: "1rem",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "1rem",
                        flexWrap: "wrap",
                        marginBottom: "0.85rem",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontSize: "0.85rem",
                            color: "#6b7280",
                            marginBottom: "0.35rem",
                            fontWeight: "600",
                          }}
                        >
                          Status
                        </div>
                        <StatusBadge status={event.status} />
                      </div>

                      <div>
                        <div
                          style={{
                            fontSize: "0.85rem",
                            color: "#6b7280",
                            marginBottom: "0.35rem",
                            fontWeight: "600",
                          }}
                        >
                          Patient ID
                        </div>
                        <div style={{ color: "#111827", fontWeight: "600" }}>
                          {event.elation_patient_id || "—"}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div
                        style={{
                          fontSize: "0.85rem",
                          color: "#6b7280",
                          marginBottom: "0.35rem",
                          fontWeight: "600",
                        }}
                      >
                        Response
                      </div>
                      <div
                        style={{
                          background: "#f9fafb",
                          border: "1px solid #e5e7eb",
                          borderRadius: "10px",
                          padding: "0.85rem",
                          color: "#374151",
                          fontSize: "0.95rem",
                          lineHeight: "1.5",
                          wordBreak: "break-word",
                        }}
                      >
                        {event.response_payload || "No response payload."}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function AuditDetails({ event }) {
  const parsed = parseCorrectionsJson(event.corrections_json);

  if (!parsed) {
    return (
      <div
        style={{
          background: "#f9fafb",
          border: "1px solid #e5e7eb",
          borderRadius: "10px",
          padding: "0.85rem",
          color: "#6b7280",
          fontSize: "0.9rem",
        }}
      >
        No field-level changes for this action.
      </div>
    );
  }

  const before = parsed.before || {};
  const after = parsed.after || {};
  const changedFields = Object.keys(after).filter(
    (key) => before[key] !== after[key]
  );

  return (
    <div
      style={{
        background: "#f9fafb",
        border: "1px solid #e5e7eb",
        borderRadius: "10px",
        padding: "0.85rem",
      }}
    >
      {parsed.raw_test_name && (
        <div style={{ marginBottom: "0.75rem", color: "#111827", fontWeight: "700" }}>
          Test: {parsed.raw_test_name}
        </div>
      )}

      {changedFields.length === 0 ? (
        <div style={{ color: "#6b7280", fontSize: "0.9rem" }}>
          No detected field changes.
        </div>
      ) : (
        <div style={{ display: "grid", gap: "0.75rem" }}>
          {changedFields.map((field) => (
            <div
              key={field}
              style={{
                background: "#ffffff",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
                padding: "0.75rem",
              }}
            >
              <div
                style={{
                  marginBottom: "0.4rem",
                  fontWeight: "700",
                  color: "#111827",
                  textTransform: "capitalize",
                }}
              >
                {formatFieldLabel(field)}
              </div>

              <div style={{ fontSize: "0.9rem", color: "#6b7280", marginBottom: "0.2rem" }}>
                Before: <span style={{ color: "#374151" }}>{formatAuditValue(before[field])}</span>
              </div>

              <div style={{ fontSize: "0.9rem", color: "#6b7280" }}>
                After: <span style={{ color: "#111827", fontWeight: "600" }}>{formatAuditValue(after[field])}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function parseCorrectionsJson(value) {
  if (!value) return null;

  if (typeof value === "object") {
    return value;
  }

  if (typeof value === "string") {
    try {
      const firstParse = JSON.parse(value);

      if (typeof firstParse === "string") {
        return JSON.parse(firstParse);
      }

      return firstParse;
    } catch {
      return null;
    }
  }

  return null;
}

function formatFieldLabel(field) {
  const labels = {
    value: "Value",
    units: "Units",
    reference_range: "Reference Range",
    abnormal_flag: "Abnormal Flag",
    validation_status: "Validation Status",
  };

  return labels[field] || field;
}

function formatAuditValue(value) {
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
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
          fontSize: "1rem",
          fontWeight: "600",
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