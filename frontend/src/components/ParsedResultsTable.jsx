import React, { useEffect, useState } from "react";
import StatusBadge from "./StatusBadge";

export default function ParsedResultsTable({ results = [], onEdit }) {
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    const nextDrafts = {};
    results.forEach((result) => {
      nextDrafts[result.id] = {
        value: result.value ?? "",
        units: result.units ?? "",
        reference_range: result.reference_range ?? "",
        abnormal_flag: result.abnormal_flag ?? "",
      };
    });
    setDrafts(nextDrafts);
  }, [results]);

  const handleDraftChange = (resultId, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [resultId]: {
        ...prev[resultId],
        [field]: value,
      },
    }));
  };

  const handleSave = async (resultId) => {
    if (!onEdit || !drafts[resultId]) return;

    try {
      setSavingId(resultId);
      await onEdit(resultId, drafts[resultId]);
    } catch (error) {
      console.error("Failed to save row:", error);
    } finally {
      setSavingId(null);
    }
  };

  if (!results.length) {
    return <p>No parsed lab results found.</p>;
  }

  return (
    <div
      style={{
        border: "1px solid #d1d5db",
        borderRadius: "12px",
        background: "#ffffff",
        boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        overflowX: "auto",
        marginTop: "1rem",
      }}
    >
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          minWidth: "1050px",
        }}
      >
        <thead>
          <tr style={{ background: "#f3f4f6" }}>
            <th style={thStyle}>Raw Test</th>
            <th style={thStyle}>Canonical Name</th>
            <th style={thStyle}>LOINC</th>
            <th style={thStyle}>Value</th>
            <th style={thStyle}>Units</th>
            <th style={thStyle}>Reference Range</th>
            <th style={thStyle}>Flag</th>
            <th style={thStyle}>Validation</th>
            <th style={thStyle}>Actions</th>
          </tr>
        </thead>

        <tbody>
          {results.map((result, index) => {
            const isInvalid = result.validation_status !== "valid";
            const draft = drafts[result.id] || {
              value: "",
              units: "",
              reference_range: "",
              abnormal_flag: "",
            };

            return (
              <tr
                key={result.id}
                style={{
                  background: isInvalid
                    ? "#fef2f2"
                    : index % 2 === 0
                    ? "#ffffff"
                    : "#f9fafb",
                  borderBottom: "1px solid #e5e7eb",
                }}
              >
                <td style={tdStyle}>{result.raw_test_name}</td>
                <td style={tdStyle}>{result.canonical_test_name}</td>
                <td style={tdStyle}>{result.loinc_code}</td>

                <td style={tdStyle}>
                  <input
                    style={inputStyle}
                    value={draft.value}
                    onChange={(e) =>
                      handleDraftChange(result.id, "value", e.target.value)
                    }
                  />
                </td>

                <td style={tdStyle}>
                  <input
                    style={inputStyle}
                    value={draft.units}
                    onChange={(e) =>
                      handleDraftChange(result.id, "units", e.target.value)
                    }
                  />
                </td>

                <td style={tdStyle}>
                  <input
                    style={inputStyle}
                    value={draft.reference_range}
                    onChange={(e) =>
                      handleDraftChange(
                        result.id,
                        "reference_range",
                        e.target.value
                      )
                    }
                  />
                </td>

                <td style={tdStyle}>
                  <input
                    style={inputStyle}
                    value={draft.abnormal_flag}
                    placeholder="-"
                    onChange={(e) =>
                      handleDraftChange(
                        result.id,
                        "abnormal_flag",
                        e.target.value
                      )
                    }
                  />
                </td>

                <td style={tdStyle}>
                  <StatusBadge status={result.validation_status} />
                </td>

                <td style={tdStyle}>
                  <button
                    onClick={() => handleSave(result.id)}
                    disabled={savingId === result.id}
                    style={{
                      padding: "0.45rem 0.85rem",
                      borderRadius: "8px",
                      border: "none",
                      background: savingId === result.id ? "#9ca3af" : "#2563eb",
                      color: "#ffffff",
                      fontWeight: "700",
                      cursor: savingId === result.id ? "not-allowed" : "pointer",
                    }}
                  >
                    {savingId === result.id ? "Saving..." : "Save"}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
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

const inputStyle = {
  width: "100%",
  padding: "0.4rem 0.5rem",
  borderRadius: "6px",
  border: "1px solid #d1d5db",
  fontSize: "0.9rem",
  background: "#ffffff",
};