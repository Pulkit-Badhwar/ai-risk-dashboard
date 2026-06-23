import { Incident, IncidentListItem, IncidentStats, IncidentStatus, ChatMessage } from '../types';

const API_BASE = '/api/incidents';

export async function fetchIncidents(): Promise<IncidentListItem[]> {
  const response = await fetch(API_BASE);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || 'Failed to fetch incidents');
  }
  return response.json();
}

export async function fetchIncidentById(id: string): Promise<Incident> {
  const response = await fetch(`${API_BASE}/${id}`);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || 'Failed to fetch incident');
  }
  return response.json();
}

export async function fetchStats(): Promise<IncidentStats> {
  const response = await fetch(`${API_BASE}/stats`);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || 'Failed to fetch stats');
  }
  return response.json();
}

export async function updateIncidentStatus(id: string, status: IncidentStatus): Promise<{ id: string; status: IncidentStatus }> {
  const response = await fetch(`${API_BASE}/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || 'Failed to update status');
  }
  return response.json();
}

export async function fetchChatMessages(incidentId: string): Promise<ChatMessage[]> {
  const response = await fetch(`${API_BASE}/${incidentId}/chat`);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || 'Failed to fetch chat messages');
  }
  return response.json();
}

export async function sendChatMessage(incidentId: string, message: string): Promise<{ userMessage: ChatMessage; assistantMessage: ChatMessage }> {
  const response = await fetch(`${API_BASE}/${incidentId}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || 'Failed to send message');
  }
  return response.json();
}

export async function deleteIncident(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });
  if (!response.ok && response.status !== 204) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || 'Failed to delete incident');
  }
}

export async function uploadIncidentFile(file: File): Promise<Incident> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || 'Failed to upload file');
  }
  return response.json();
}
