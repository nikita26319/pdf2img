import { useState } from 'react'
import toast from 'react-hot-toast'
import { useConvert, STEPS } from '../hooks/useConvert'
import { useJobPolling } from '../hooks/useJobPolling'
import DropZone from '../components/DropZone'
import SettingsPanel from '../components/SettingsPanel'
import ProgressCard from '../components/ProgressCard'
import PagePicker from '../components/PagePicker'

const DEFAULT_SETTINGS = {
  dpi: 300,
  format: 'JPEG',
  quality: 95,
  color_mode: 'RGB',
  filename_prefix: '',
}

export default function Home() {
  const [files, setFiles] = useState([])
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)

  const {
    step, jobId, uploadProgress, completedPages, error,
    upload, onThumbnailsReady, convert, onConversionDone, download, downloadSingle, reset,
  } = useConvert()

  const job = useJobPolling(
    [STEPS.GENERATING, STEPS.CONVERTING].includes(step) ? jobId : null,
    {
      onReady: onThumbnailsReady,
      onDone: (data) => { onConversionDone(data.total); toast.success('Done! Your images are ready.') },
      onError: (msg) => toast.error(msg || 'Something went wrong'),
    },
  )

  const handleUpload = () => {
    if (!files.length) return toast.error('Pick at least one PDF first!')
    upload(files)
  }

  const handleConvert = (selections) => {
    convert(selections, {
      dpi: settings.dpi,
      format: settings.format,
      quality: settings.quality,
      color_mode: settings.color_mode,
      filename_prefix: settings.filename_prefix,
    })
  }

  const handleReset = () => {
    setFiles([])
    setSettings(DEFAULT_SETTINGS)
    reset()
  }

  return (
    <main className="max-w-6xl mx-auto px-4 py-10 space-y-6">

      {/* ── IDLE / UPLOADING ── */}
      {(step === STEPS.IDLE || step === STEPS.UPLOADING) && (
        <>
          {/* Hero */}
          <div className="text-center space-y-3 py-4">
            <h1 className="text-5xl font-black leading-tight text-white">
              Turn PDFs into
              <br />
              <span style={{
                background: 'linear-gradient(135deg, #c084fc, #ec4899, #f97316)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}>
                high‑quality images
              </span>
            </h1>
            <p className="text-gray-500 text-lg max-w-lg mx-auto">
              Upload, pick pages visually, reorder and download in seconds.
            </p>
          </div>

          <DropZone onFiles={setFiles} disabled={step === STEPS.UPLOADING} />

          {/* File list */}
          {files.length > 0 && (
            <div className="card p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
                  style={{ background: 'linear-gradient(135deg, #a855f7, #ec4899)' }}
                >
                  📄
                </div>
                <div>
                  <p className="font-bold text-white">{files.length} PDF{files.length > 1 ? 's' : ''} ready</p>
                  <p className="text-xs text-gray-500 truncate max-w-xs">{files.map(f => f.name).join(', ')}</p>
                </div>
              </div>
              <button
                onClick={() => setFiles([])}
                className="text-xs text-gray-600 hover:text-pink-400 transition-colors"
              >
                ✕ Clear
              </button>
            </div>
          )}

          <SettingsPanel settings={settings} onChange={setSettings} />

          {step === STEPS.UPLOADING ? (
            <ProgressCard status="uploading" progress={uploadProgress} total={100} />
          ) : (
            <button
              onClick={handleUpload}
              disabled={!files.length}
              className="btn-primary w-full py-4 text-base"
            >
              <span>Upload & Preview Pages →</span>
            </button>
          )}

          {error && (
            <div className="rounded-2xl border border-pink-500/20 bg-pink-500/10 p-4">
              <p className="text-pink-400 text-sm font-medium">⚠ {error}</p>
            </div>
          )}
        </>
      )}

      {/* ── GENERATING THUMBNAILS ── */}
      {step === STEPS.GENERATING && (
        <div className="space-y-6">
          <div className="text-center space-y-2 py-4">
            <p className="text-5xl animate-bounce-slow">🔍</p>
            <h2 className="text-2xl font-black text-white">Loading your pages</h2>
            <p className="text-gray-500">Generating previews for all pages...</p>
          </div>
          <ProgressCard
            status="generating_thumbnails"
            progress={job?.progress || 0}
            total={job?.total || files.length}
          />
        </div>
      )}

      {/* ── PAGE PICKER ── */}
      {step === STEPS.PICKING && job?.pdfs && (
        <PagePicker
          pdfs={job.pdfs}
          jobId={jobId}
          onConvert={handleConvert}
          converting={false}
        />
      )}

      {/* ── CONVERTING ── */}
      {step === STEPS.CONVERTING && (
        <div className="space-y-6">
          <div className="text-center space-y-2 py-4">
            <p className="text-5xl animate-spin-slow">⚡</p>
            <h2 className="text-2xl font-black text-white">Converting pages</h2>
            <p className="text-gray-500">
              Rendering at <span className="text-brand-400 font-bold">{settings.dpi} DPI</span> in <span className="text-brand-400 font-bold">{settings.format}</span> format...
            </p>
          </div>
          <ProgressCard
            status="converting"
            progress={['converting', 'done'].includes(job?.status) ? job.progress : 0}
            total={['converting', 'done'].includes(job?.status) ? job.total : 1}
          />
        </div>
      )}

      {/* ── DONE ── */}
      {step === STEPS.DONE && (
        <div className="flex flex-col items-center justify-center py-16 space-y-8 text-center">
          {/* Celebration */}
          <div className="relative">
            <div className="w-28 h-28 rounded-3xl flex items-center justify-center text-5xl animate-bounce-slow"
              style={{ background: 'linear-gradient(135deg, #a855f7, #ec4899)', boxShadow: '0 0 60px rgba(168,85,247,0.4)' }}
            >
              🎉
            </div>
            <span className="absolute -top-2 -right-2 text-2xl animate-float">✨</span>
            <span className="absolute -bottom-2 -left-2 text-xl animate-float" style={{ animationDelay: '1s' }}>⭐</span>
          </div>

          <div className="space-y-2">
            <h2 className="text-4xl font-black gradient-text">All done!</h2>
            <p className="text-gray-400 text-lg">
              {completedPages === 1
                ? 'Your image is ready to download.'
                : `${completedPages} images converted and ready to go.`}
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            {completedPages === 1 && (
              <button onClick={downloadSingle} className="btn-primary px-10 py-3.5 text-base">
                <span>⬇ Download Image</span>
              </button>
            )}
            <button
              onClick={download}
              className={completedPages === 1 ? 'btn-secondary px-10 py-3.5 text-base' : 'btn-primary px-10 py-3.5 text-base'}
            >
              {completedPages === 1 ? '📦 Download as ZIP' : <span>📦 Download ZIP</span>}
            </button>
            <button onClick={handleReset} className="btn-secondary px-10 py-3.5 text-base">
              Convert More →
            </button>
          </div>
        </div>
      )}
    </main>
  )
}
