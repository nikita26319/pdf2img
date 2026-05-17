import { useDropzone } from 'react-dropzone'

export default function DropZone({ onFiles, disabled }) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'application/pdf': ['.pdf'] },
    disabled,
    onDrop: (files) => files.length && onFiles(files),
    maxFiles: 20,
  })

  return (
    <div
      {...getRootProps()}
      className={`relative rounded-3xl p-14 text-center cursor-pointer transition-all duration-300 overflow-hidden
        ${disabled ? 'opacity-40 cursor-not-allowed' : 'hover:scale-[1.01]'}
      `}
      style={{
        border: `2px dashed ${isDragActive ? '#a855f7' : 'rgba(255,255,255,0.1)'}`,
        background: isDragActive
          ? 'rgba(168,85,247,0.08)'
          : 'rgba(26,24,37,0.6)',
      }}
    >
      <input {...getInputProps()} />

      {/* Background glow on drag */}
      {isDragActive && (
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse at center, rgba(168,85,247,0.15), transparent 70%)' }}
        />
      )}

      {/* Decorative blobs */}
      <div className="absolute top-4 right-8 text-3xl opacity-20 animate-float select-none">✦</div>
      <div className="absolute bottom-4 left-8 text-2xl opacity-20 animate-float select-none" style={{ animationDelay: '2s' }}>✦</div>

      <div className="relative flex flex-col items-center gap-4">
        <div className={`text-6xl transition-transform duration-300 ${isDragActive ? 'scale-125' : 'hover:scale-110'} animate-float`}>
          {isDragActive ? '🎯' : '📂'}
        </div>
        <div>
          <p className="text-xl font-bold text-white mb-1">
            {isDragActive ? "Yeah, drop it! 🔥" : 'Drop your PDFs here'}
          </p>
          <p className="text-sm text-gray-500">
            or <span className="text-brand-400 underline underline-offset-2 cursor-pointer">click to browse</span>
          </p>
        </div>
        <div className="flex items-center gap-3 mt-1">
          <span className="tag">📄 PDF only</span>
          <span className="tag">📦 Up to 20 files</span>
          <span className="tag">💾 Max 100MB each</span>
        </div>
      </div>
    </div>
  )
}
