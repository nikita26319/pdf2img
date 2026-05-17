import { useState } from 'react'
import { uploadPDFs, startConversion, getDownloadUrl, getSingleDownloadUrl } from '../utils/api'
import toast from 'react-hot-toast'

export const STEPS = {
  IDLE: 'idle',
  UPLOADING: 'uploading',
  GENERATING: 'generating_thumbnails',
  PICKING: 'picking',
  CONVERTING: 'converting',
  DONE: 'done',
}

export function useConvert() {
  const [step, setStep] = useState(STEPS.IDLE)
  const [jobId, setJobId] = useState(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [completedPages, setCompletedPages] = useState(0)
  const [error, setError] = useState(null)

  const reset = () => {
    setStep(STEPS.IDLE)
    setJobId(null)
    setUploadProgress(0)
    setCompletedPages(0)
    setError(null)
  }

  const upload = async (files) => {
    setError(null)
    setStep(STEPS.UPLOADING)
    try {
      const { data } = await uploadPDFs(files, setUploadProgress)
      setJobId(data.job_id)
      setStep(STEPS.GENERATING)
    } catch (err) {
      const msg = err.response?.data?.detail || err.message
      setError(msg)
      toast.error(msg)
      setStep(STEPS.IDLE)
    }
  }

  const onThumbnailsReady = () => setStep(STEPS.PICKING)

  const convert = async (selections, settings) => {
    setError(null)
    setStep(STEPS.CONVERTING)
    try {
      await startConversion(jobId, { selections, ...settings })
    } catch (err) {
      const msg = err.response?.data?.detail || err.message
      setError(msg)
      toast.error(msg)
      setStep(STEPS.PICKING)
    }
  }

  const onConversionDone = (totalPages) => {
    setCompletedPages(totalPages)
    setStep(STEPS.DONE)
  }

  const download = () => { window.location.href = getDownloadUrl(jobId) }
  const downloadSingle = () => { window.location.href = getSingleDownloadUrl(jobId) }

  return {
    step, jobId, uploadProgress, completedPages, error,
    upload, onThumbnailsReady, convert, onConversionDone, download, downloadSingle, reset,
  }
}
