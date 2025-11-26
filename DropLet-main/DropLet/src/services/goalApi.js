import { Platform } from 'react-native';

const DEFAULT_ANDROID_BASE = 'http://10.0.2.2:4000';
const DEFAULT_IOS_BASE = 'http://localhost:4000';

function normaliseBaseUrl(url) {
  if (!url) {
    return undefined;
  }

  const trimmed = url.trim().replace(/\/$/, '');
  if (!trimmed) {
    return undefined;
  }

  return trimmed;
}

const API_BASE = (() => {
  const fromEnv = normaliseBaseUrl(process.env.EXPO_PUBLIC_API_URL);
  if (fromEnv) {
    return fromEnv;
  }

  if (Platform.OS === 'android') {
    return DEFAULT_ANDROID_BASE;
  }

  return DEFAULT_IOS_BASE;
})();

const API_ROOT = `${API_BASE.replace(/\/$/, '')}/api`;
const GOALS_ENDPOINT = `${API_ROOT}/goals`;
const READINGS_ENDPOINT = `${API_ROOT}/readings`;

async function handleResponse(response) {
  const text = await response.text();
  let payload = null;

  if (text) {
    try {
      payload = JSON.parse(text);
    } catch (error) {
      payload = text;
    }
  }

  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'message' in payload
        ? payload.message
        : typeof payload === 'string'
          ? payload
          : `Request failed (${response.status})`;
    throw new Error(message);
  }

  if (!payload) {
    return null;
  }

  if (typeof payload === 'object' && payload !== null && 'data' in payload) {
    return payload.data;
  }

  return payload;
}

export async function fetchGoals() {
  const response = await fetch(GOALS_ENDPOINT);
  return handleResponse(response);
}

export async function fetchGoalById(id) {
  const response = await fetch(`${GOALS_ENDPOINT}/${id}`);
  return handleResponse(response);
}

// Helpers to reuse the same base across the app
export function getApiBase() {
  return API_BASE;
}

export function getApiRoot() {
  return API_ROOT;
}

export async function createGoal(payload) {
  const response = await fetch(GOALS_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(response);
}

export async function replaceGoal(id, payload) {
  const response = await fetch(`${GOALS_ENDPOINT}/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(response);
}

export async function updateGoal(id, payload) {
  const response = await fetch(`${GOALS_ENDPOINT}/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(response);
}

export async function deleteGoal(id) {
  const response = await fetch(`${GOALS_ENDPOINT}/${id}`, {
    method: 'DELETE',
  });
  return handleResponse(response);
}

export async function fetchLatestReading() {
  const response = await fetch(`${READINGS_ENDPOINT}/latest`);
  return handleResponse(response);
}

export async function fetchReadings() {
  const response = await fetch(READINGS_ENDPOINT);
  return handleResponse(response);
}

export async function fetchReadingById(id) {
  const response = await fetch(`${READINGS_ENDPOINT}/${id}`);
  return handleResponse(response);
}

export async function createReading(payload) {
  const response = await fetch(READINGS_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(response);
}

export async function updateReading(id, payload) {
  const response = await fetch(`${READINGS_ENDPOINT}/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  return handleResponse(response);
}

export async function deleteReading(id) {
  const response = await fetch(`${READINGS_ENDPOINT}/${id}`, {
    method: 'DELETE',
  });
  return handleResponse(response);
}
