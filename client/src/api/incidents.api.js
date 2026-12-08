import api from "./axios";

export async function fetchIncidents(params = {}) {
  const response = await api.get("/incidents", { params });
  return response.data?.data || { incidents: [], summary: {} };
}

export async function acknowledgeIncident(id) {
  const response = await api.patch(`/incidents/${id}/acknowledge`);
  return response.data?.data;
}

export async function resolveIncident(id) {
  const response = await api.patch(`/incidents/${id}/resolve`);
  return response.data?.data;
}
