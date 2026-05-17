import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

export const uploadPDFs = (files, onProgress) => {
  const form = new FormData()
  files.forEach(f => form.append('files', f))
  return api.post('/upload', form, {
    onUploadProgress: e => onProgress && onProgress(Math.round((e.loaded / e.total) * 100)),
  })
}

export const getJobStatus = (jobId) => api.get(`/job/${jobId}`)

export const startConversion = (jobId, payload) => api.post(`/convert/${jobId}`, payload)

export const getDownloadUrl = (jobId) => `/api/download/${jobId}`

export const getSingleDownloadUrl = (jobId) => `/api/download/${jobId}/single`

export const getOllamaStatus = () => api.get('/ai/status')

export const describePage = (jobId, pdfIndex, pageNumber, model) =>
  api.get(`/ai/describe/${jobId}/${pdfIndex}/${pageNumber}`, { params: model ? { model } : {} })

export const smartSelect = (jobId, pdfIndex, query, model) =>
  api.post(`/ai/smart-select/${jobId}/${pdfIndex}`, { query, model })
