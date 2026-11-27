
import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

export const uploadResume = async (file, token) => {
  const formData = new FormData();
  formData.append("resume", file);

  const response = await API.post("/api/resume/upload", formData, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};
