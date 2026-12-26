import { api } from './api';

export const signupRequest = async (payload) => {
  const { data } = await api.post('/auth/signup', payload);
  return data;
};

export const loginRequest = async (payload) => {
  const { data } = await api.post('/auth/login', payload);
  return data;
};

export const fetchMeRequest = async () => {
  const { data } = await api.get('/auth/me');
  return data;
};

export const fetchHealthRequest = async () => {
  const { data } = await api.get('/health');
  return data;
};
