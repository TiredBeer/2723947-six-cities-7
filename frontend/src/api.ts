import axios, { AxiosInstance, AxiosError } from 'axios';
import { toast } from 'react-toastify';

import { Token } from './utils';

const BACKEND_URL = import.meta.env.VITE_API_URL;
const REQUEST_TIMEOUT = 5000;

export const createAPI = (): AxiosInstance => {
  if (!BACKEND_URL) {
    throw new Error('Set VITE_API_URL in the frontend .env file');
  }
  const api = axios.create({
    baseURL: BACKEND_URL,
    timeout: REQUEST_TIMEOUT,
  });

  api.interceptors.request.use(
    (config) => {
      const token = Token.get();

      if (token) {
        config.headers.set('Authorization', `Bearer ${token}`);
      }

      return config;
    }
  );

  api.interceptors.response.use(
    (response) => response,
    (error: AxiosError<{ message?: string }>) => {
      toast.dismiss();
      toast.warn(error.response?.data?.message ?? error.message);

      return Promise.reject(error);
    }
  );

  return api;
};
