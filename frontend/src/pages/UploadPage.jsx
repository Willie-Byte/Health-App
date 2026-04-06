import React, { useState } from "react";
import { uploadFax } from "../api/intakeApi";

export default function UploadPage({ onUploadSuccess }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  const handleUpload = async () => {
    if (!selectedFile) {
      setMessage("Please choose a file first.");
      return;
    }

    try {
      setUploading(true);
      setMessage("");
      const result = await uploadFax(selectedFile);
      setMessage(`Uploaded successfully. Document ID: ${result.id}`);
      setSelectedFile(null);
      if (onUploadSuccess) {
        onUploadSuccess(result);
      }
    } catch (error) {
      console.error("Upload failed:", error);
      setMessage("Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      style={{
        border: "1px solid #ccc",
        borderRadius: "8px",
        padding: "1rem",
        marginBottom: "1.5rem",
        background: "#f9f9f9",
      }}
    >
      <h2>Upload Lab Document</h2>

      <input
        type="file"
        onChange={(e) => setSelectedFile(e.target.files[0] || null)}
      />

      <button
        onClick={handleUpload}
        disabled={uploading}
        style={{ marginLeft: "10px" }}
      >
        {uploading ? "Uploading..." : "Upload"}
      </button>

      {message && <p style={{ marginTop: "0.75rem" }}>{message}</p>}
    </div>
  );
}