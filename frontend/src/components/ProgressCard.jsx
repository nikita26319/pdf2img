const statusMeta = {
  uploading:             { label: 'Uploading your PDFs...', emoji: '📤' },
  generating_thumbnails: { label: 'Loading page previews...', emoji: '🔍' },
  converting:            { label: 'Converting to images...', emoji: '⚡' },
  done:                  { label: 'Done!', emoji: '🎉' },
  error:                 { label: 'Something went wrong', emoji: '💥' },
}

export default function ProgressCard({ status, progress, total, label }) {
  const pct = total > 0 ? Math.round((progress / total) * 100) : 0
  const meta = statusMeta[status] || { label: status, emoji: '⚙️' }

  return (
    <div className="card p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl animate-bounce-slow">{meta.emoji}</span>
          <div>
            <p className="font-semibold text-white">{label || meta.label}</p>
            {total > 0 && (
              <p className="text-xs text-gray-500 mt-0.5">
                {progress} of {total} {status === 'generating_thumbnails' ? 'files' : 'pages'}
              </p>
            )}
          </div>
        </div>
        <span className="text-2xl font-black gradient-text">{pct}%</span>
      </div>

      {/* Progress bar */}
      <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <div
          className="h-full rounded-full shimmer-bar transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
