import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface GenerateRequest {
  model: string;
  content: Array<{ 
    type: string; 
    text?: string; 
    image_url?: { url: string } 
  }>;
}

export interface GenerateResponse {
  result: string;
}

export const generate = async (request: GenerateRequest): Promise<GenerateResponse> => {
  const response = await api.post<GenerateResponse>('/generate', request);
  return response.data;
};

export default api;
