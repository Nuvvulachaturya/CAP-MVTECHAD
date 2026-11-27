import axios from 'axios';

const API_BASE = '/api';

export const getCategories = async () => {
  const resp = await axios.get(`${API_BASE}/categories`);
  return resp.data.categories;
};

export const getSampleImages = async (category) => {
  const resp = await axios.get(`${API_BASE}/sample-images/${category}`);
  return resp.data.samples;
};

export const inspectImage = async ({ category, threshold = 0.5, samplePath = null, file = null }) => {
  const formData = new FormData();
  formData.append('category', category);
  formData.append('threshold', threshold.toString());
  
  if (file) {
    formData.append('file', file);
  } else if (samplePath) {
    formData.append('sample_path', samplePath);
  }
  
  const resp = await axios.post(`${API_BASE}/inspect`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return resp.data;
};

export const exportPdfReport = async (inspectionData, operatorName = 'Inspector #402', notes = '') => {
  const response = await axios.post(`${API_BASE}/export-pdf`, {
    inspection_data: inspectionData,
    operator_name: operatorName,
    notes: notes,
  }, {
    responseType: 'blob',
  });

  const blob = new Blob([response.data], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const category = inspectionData.category || 'inspection';
  link.setAttribute('download', `VisionGuard_Report_${category}_${Date.now()}.pdf`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const getKpiStats = async () => {
  const resp = await axios.get(`${API_BASE}/kpi-stats`);
  return resp.data;
};
