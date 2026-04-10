const BASE = '/api';

async function request(url, options = {}) {
  const res = await fetch(BASE + url, options);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed: ${res.status}`);
  }
  return res.json();
}

export function createElection(configPath, candidatePath, ballotPath) {
  return request('/election', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      config_path: configPath,
      candidate_path: candidatePath,
      ballot_path: ballotPath,
    }),
  });
}

export function createElectionUpload(zipFile) {
  const form = new FormData();
  form.append('file', zipFile);
  return request('/election/upload', { method: 'POST', body: form });
}

export function getRaces(sessionId) {
  return request(`/election/${sessionId}/races`);
}

export function getRoundData(sessionId, raceId, roundNum) {
  return request(`/election/${sessionId}/race/${raceId}/round/${roundNum}`);
}

export function getLatestRound(sessionId, raceId) {
  return getRoundData(sessionId, raceId, 'latest');
}

export function completeRound(sessionId, raceId) {
  return request(`/election/${sessionId}/race/${raceId}/complete-round`, { method: 'POST' });
}

export function completeRace(sessionId, raceId) {
  return request(`/election/${sessionId}/race/${raceId}/complete-race`, { method: 'POST' });
}

export function deleteElection(sessionId) {
  return request(`/election/${sessionId}`, { method: 'DELETE' });
}
