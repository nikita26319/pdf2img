const formatInfo = {
  JPEG: 'Smaller files, adjustable quality — great for photos',
  PNG:  'Lossless & transparent — largest files',
  WEBP: 'Modern format — smallest size, great quality',
  TIFF: 'Archival grade — lossless, largest files',
}

const colorModes = [
  { value: 'RGB', label: '🎨 Color' },
  { value: 'L',   label: '🩶 Grayscale' },
  { value: '1',   label: '⬛ B&W' },
]

export default function SettingsPanel({ settings, onChange }) {
  const set = (key, val) => onChange({ ...settings, [key]: val })

  return (
    <div className="card p-6 space-y-6">
      <div className="flex items-center gap-2">
        <span className="text-lg">⚙️</span>
        <h3 className="font-bold text-white">Conversion Settings</h3>
      </div>

      {/* DPI */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-gray-400">Resolution</label>
          <span className="font-black gradient-text text-lg">{settings.dpi} DPI</span>
        </div>
        <input
          type="range" min={72} max={600} step={1}
          value={settings.dpi}
          onChange={e => set('dpi', Number(e.target.value))}
        />
        <div className="flex justify-between text-xs text-gray-600">
          <span>72 · Web</span><span>150 · Standard</span><span>300 · Print</span><span>600 · Ultra HD</span>
        </div>
      </div>

      {/* Format */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-400">Output Format</label>
        <div className="grid grid-cols-4 gap-2">
          {['JPEG', 'PNG', 'WEBP', 'TIFF'].map(fmt => (
            <button
              key={fmt}
              onClick={() => set('format', fmt)}
              className={`py-2.5 rounded-xl text-sm font-bold border transition-all duration-150
                ${settings.format === fmt
                  ? 'text-white border-transparent scale-[1.04]'
                  : 'text-gray-400 border-dark-500 bg-dark-700 hover:border-brand-500/50 hover:text-white'
                }`}
              style={settings.format === fmt
                ? { background: 'linear-gradient(135deg, #a855f7, #ec4899)', boxShadow: '0 0 16px rgba(168,85,247,0.4)' }
                : {}
              }
            >
              {fmt}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-600">{formatInfo[settings.format]}</p>
      </div>

      {/* Quality */}
      {['JPEG', 'WEBP'].includes(settings.format) && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-400">Quality</label>
            <span className="font-black gradient-text text-lg">{settings.quality}%</span>
          </div>
          <input
            type="range" min={50} max={100}
            value={settings.quality}
            onChange={e => set('quality', Number(e.target.value))}
          />
          <div className="flex justify-between text-xs text-gray-600">
            <span>50 · Smaller</span><span>85 · Balanced</span><span>100 · Max</span>
          </div>
        </div>
      )}

      {/* Color mode */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-400">Color Mode</label>
        <div className="grid grid-cols-3 gap-2">
          {colorModes.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => set('color_mode', value)}
              className={`py-2.5 rounded-xl text-sm font-semibold border transition-all duration-150
                ${settings.color_mode === value
                  ? 'text-white border-transparent'
                  : 'text-gray-400 border-dark-500 bg-dark-700 hover:border-brand-500/50 hover:text-white'
                }`}
              style={settings.color_mode === value
                ? { background: 'linear-gradient(135deg, #a855f7, #ec4899)', boxShadow: '0 0 16px rgba(168,85,247,0.4)' }
                : {}
              }
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Filename prefix */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-400">Filename Prefix <span className="text-gray-600">(optional)</span></label>
        <input
          type="text"
          placeholder="e.g. invoice → invoice_0001_p1.jpg"
          value={settings.filename_prefix}
          onChange={e => set('filename_prefix', e.target.value)}
          className="input-field"
        />
      </div>
    </div>
  )
}
