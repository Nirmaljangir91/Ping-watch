import api from "./axios";

export async function fetchStatusPages() {
  const response = await api.get("/status-pages");
  return response.data?.data || [];
}

export async function fetchStatusPageById(id) {
  const response = await api.get(`/status-pages/${id}`);
  return response.data?.data;
}

export async function createStatusPage(payload) {
  const response = await api.post("/status-pages", payload);
  return response.data?.data;
}

export async function updateStatusPage(id, payload) {
  const response = await api.put(`/status-pages/${id}`, payload);
  return response.data?.data;
}

export async function deleteStatusPage(id) {
  const response = await api.delete(`/status-pages/${id}`);
  return response.data?.data;
}

export async function fetchPublicStatusPage(slug) {
  const response = await api.get(`/public/status/${encodeURIComponent(slug)}`);
  return response.data?.data;
}
