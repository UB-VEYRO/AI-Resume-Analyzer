
import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// ==========================================
// 1. UPLOAD RESUME
// ==========================================
export const uploadResume = async (file, token) => {
  const formData = new FormData();
  formData.append("resume", file);

  const response = await API.post(
    "/api/resume/upload",
    formData,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};

// ==========================================
// 2. GET RESUME HISTORY
// ==========================================
export const getResumeHistory = async (token) => {
  const response = await API.get(
    "/api/resume/history",
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};

// ==========================================
// 3. DOWNLOAD RESUME
// ==========================================
export const downloadResume = async (resumeId, token) => {
  if (!resumeId || !token) {
    throw new Error("Resume ID and authentication token are required.");
  }

  // Request a temporary secure download URL
  const response = await API.get(
    `/api/resume/${encodeURIComponent(resumeId)}/download`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const { download_url, file_name } = response.data;

  if (!download_url) {
    throw new Error("Download URL was not generated.");
  }

  // Fetch the PDF using the signed URL
  const fileResponse = await fetch(download_url);

  if (!fileResponse.ok) {
    throw new Error("Unable to download resume file.");
  }

  const blob = await fileResponse.blob();
  const objectUrl = window.URL.createObjectURL(blob);

  // Download with original filename
  const link = document.createElement("a");

  link.href = objectUrl;
  link.download = file_name || "resume.pdf";

  document.body.appendChild(link);
  link.click();
  link.remove();

  // Release temporary URL
  window.setTimeout(() => {
    window.URL.revokeObjectURL(objectUrl);
  }, 1000);

  return response.data;
};

// ==========================================
// 4. DELETE RESUME
// ==========================================
export const deleteResume = async (resumeId, token) => {
  if (!resumeId || !token) {
    throw new Error("Resume ID and authentication token are required.");
  }

  const response = await API.delete(
    `/api/resume/${encodeURIComponent(resumeId)}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};
