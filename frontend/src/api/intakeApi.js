import axios from "axios";

const api = axios.create({
  baseURL: "http://127.0.0.1:8000",
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

/* ----------------------------- DOCUMENT FLOW ----------------------------- */

export const uploadFax = async (file) => {
  const formData = new FormData();
  formData.append("file", file);

  const res = await api.post("/intake/fax", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return res.data;
};

export const getDocuments = async () => {
  const res = await api.get("/intake/documents");
  return res.data;
};

export const getDocumentById = async (documentId) => {
  const res = await api.get(`/intake/documents/${documentId}`);
  return res.data;
};

export const runOcrForDocument = async (documentId) => {
  const res = await api.post(`/intake/documents/${documentId}/ocr`);
  return res.data;
};

export const extractDocumentData = async (documentId) => {
  const res = await api.post(`/intake/documents/${documentId}/extract`);
  return res.data;
};

// alias (same endpoint)
export const getExtractionPreview = async (documentId) => {
  return extractDocumentData(documentId);
};

export const parseAndSaveDocument = async (
  documentId,
  extractedPayload = null
) => {
  const res = await api.post(
    `/intake/documents/${documentId}/parse-and-save`,
    extractedPayload
  );
  return res.data;
};

/* ----------------------------- PANEL FLOW ----------------------------- */

export const getParsedPanels = async () => {
  const res = await api.get("/intake/parsed-panels");
  return res.data;
};

export const getParsedPanelById = async (panelId) => {
  const res = await api.get(`/intake/parsed-panels/${panelId}`);
  return res.data;
};

export const getWritebackEvents = async (panelId) => {
  const res = await api.get(
    `/intake/parsed-panels/${panelId}/writeback-events`
  );
  return res.data;
};

/* ----------------------------- AUDIT LOGS ----------------------------- */

export const getPanelAudit = async (panelId) => {
  const res = await api.get(`/intake/parsed-panels/${panelId}/audit`);
  return res.data;
};

/* ----------------------------- ACTIONS ----------------------------- */

export const updateReviewStatus = async (
  panelId,
  reviewStatus,
  reviewerName = "Wilson"
) => {
  const res = await api.patch(
    `/intake/parsed-panels/${panelId}/review-status`,
    {
      review_status: reviewStatus,
      reviewer_name: reviewerName,
    }
  );
  return res.data;
};

export const resetReviewStatus = async (panelId) => {
  const res = await api.patch(
    `/intake/parsed-panels/${panelId}/reset-review`
  );
  return res.data;
};

export const matchPatientForPanel = async (panelId) => {
  const res = await api.post(
    `/intake/parsed-panels/${panelId}/match-patient`
  );
  return res.data;
};

export const triggerWriteback = async (panelId) => {
  const res = await api.post(
    `/intake/parsed-panels/${panelId}/writeback`
  );
  return res.data;
};

/* ----------------------------- RESULTS EDIT ----------------------------- */

export const updateParsedResult = async (panelId, resultId, updates) => {
  const res = await api.patch(
    `/intake/parsed-panels/${panelId}/results/${resultId}`,
    updates
  );
  return res.data;
};

export default api;