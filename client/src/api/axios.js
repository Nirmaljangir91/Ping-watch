import axios from 'axios';

const clientBaseUrl = process.env.VITE_API_URL || 'http://localhost:5000';

const normalizeBaseUrl = clientBaseUrl.endsWith('/') ? `${clientBaseUrl}api` : `${clientBaseUrl}/api`;

const api = axios.create({
     baseURL: normalizeBaseUrl,
     withCredentials: true,
     headers: {
        'Content-Type': 'application/json'
     }
});

let isRefreshing = false;
let refreshPromise = null;

export default api;