import api from "./axios";

export async function fetchMonitors(params = {}) {
  const response = await api.get("/monitors", { params });
  return response.data?.data || { monitors: [], summary: {} };
}

export async function fetchMonitorById(id) {
  const response = await api.get(`/monitors/${id}`);
  return response.data?.data;
}

export async function createMonitor(payload) {
  const response = await api.post("/monitors", payload);
  return response.data?.data;
}

export async function updateMonitor(id, payload) {
  const response = await api.put(`/monitors/${id}`, payload);
  return response.data?.data;
}

export async function testMonitorEndpoint(payload) {
  const response = await api.post("/monitors/test", payload);
  return response.data?.data;
}

export async function pauseMonitor(id) {
  const response = await api.patch(`/monitors/${id}/pause`);
  return response.data?.data;
}

export async function resumeMonitor(id) {
  const response = await api.patch(`/monitors/${id}/resume`);
  return response.data?.data;
}

export async function triggerMonitorCheck(id) {
  const response = await api.post(`/monitors/${id}/check`);
  return response.data?.data;
}

export async function deleteMonitor(id) {
  const response = await api.delete(`/monitors/${id}`);
  return response.data?.data;
}

export async function fetchMonitorChecks(id, params = {}) {
  const response = await api.get(`/monitors/${id}/checks`, { params });
  return response.data?.data || [];
}
