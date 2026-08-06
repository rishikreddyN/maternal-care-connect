import api from './api';

export const customerSignup = async (data) => {
  const response = await api.post('/customer/signup', data);
  return response.data;
};

export const customerLogin = async (data) => {
  const response = await api.post('/customer/login', data);
  return response.data;
};

export const getCustomerProfile = async () => {
  const response = await api.get('/customer/me');
  return response.data;
};

export const hospitalSignup = async (data) => {
  const response = await api.post('/hospital/signup', data);
  return response.data;
};

export const hospitalLogin = async (data) => {
  const response = await api.post('/hospital/login', data);
  return response.data;
};

export const getHospitalProfile = async () => {
  const response = await api.get('/hospital/me');
  return response.data;
};
