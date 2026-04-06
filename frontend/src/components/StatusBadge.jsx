import React from "react";

const statusColors = {
  uploaded: {
    background: "#e0f2fe",
    color: "#075985",
  },
  ocr_complete: {
    background: "#ede9fe",
    color: "#5b21b6",
  },
  pending_review: {
    background: "#fef3c7",
    color: "#92400e",
  },
  approved: {
    background: "#dcfce7",
    color: "#166534",
  },
  rejected: {
    background: "#fee2e2",
    color: "#991b1b",
  },
  failed: {
    background: "#fecaca",
    color: "#7f1d1d",
  },
  success: {
    background: "#dcfce7",
    color: "#166534",
  },
  valid: {
    background: "#dcfce7",
    color: "#166534",
  },
};

export default function StatusBadge({ status }) {
  const normalizedStatus = status || "unknown";

  const style = statusColors[normalizedStatus] || {
    background: "#e5e7eb",
    color: "#374151",
  };

  return (
    <span
      style={{
        display: "inline-block",
        padding: "0.25rem 0.65rem",
        borderRadius: "999px",
        fontSize: "0.85rem",
        fontWeight: "600",
        background: style.background,
        color: style.color,
        textTransform: "capitalize",
      }}
    >
      {normalizedStatus.replaceAll("_", " ")}
    </span>
  );
}