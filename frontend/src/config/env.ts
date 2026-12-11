const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5118';

export const API_ORIGIN = rawApiUrl.replace(/\/+$/, '');
export const API_BASE_URL = `${API_ORIGIN}/api`;
export const HUB_URL = `${API_ORIGIN}/hubs/websocket`;
