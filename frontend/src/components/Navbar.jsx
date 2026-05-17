function Logo() {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="lg1" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a855f7"/>
          <stop offset="100%" stopColor="#ec4899"/>
        </linearGradient>
      </defs>
      {/* Rounded background */}
      <rect width="36" height="36" rx="10" fill="url(#lg1)"/>
      {/* PDF page shape */}
      <rect x="7" y="6" width="13" height="17" rx="2" fill="white" fillOpacity="0.95"/>
      <path d="M16 6l4 4h-4V6z" fill="white" fillOpacity="0.6"/>
      {/* Lines on page */}
      <rect x="9" y="12" width="7" height="1.5" rx="0.75" fill="#a855f7" fillOpacity="0.7"/>
      <rect x="9" y="15" width="9" height="1.5" rx="0.75" fill="#a855f7" fillOpacity="0.5"/>
      <rect x="9" y="18" width="6" height="1.5" rx="0.75" fill="#a855f7" fillOpacity="0.4"/>
      {/* Image/photo icon — bottom right */}
      <rect x="17" y="19" width="12" height="11" rx="2.5" fill="white" fillOpacity="0.95"/>
      <circle cx="21" cy="23" r="1.5" fill="#f97316" fillOpacity="0.9"/>
      <path d="M17.5 28.5l3.5-3.5 2.5 2.5 1.5-1.5 3.5 3.5H17.5z" fill="#a855f7" fillOpacity="0.7"/>
      {/* Arrow between them */}
      <circle cx="17.5" cy="17.5" r="4" fill="#0f0e17"/>
      <path d="M15.5 17.5h4M17.5 15.5l2 2-2 2" stroke="url(#lg1)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

export default function Navbar() {
  return (
    <header
      className="sticky top-0 z-50 border-b border-white/[0.06]"
      style={{ background: 'rgba(15,14,23,0.9)', backdropFilter: 'blur(20px)' }}
    >
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <Logo />
          <span className="font-black text-xl tracking-tight">
            <span style={{
              background: 'linear-gradient(135deg, #c084fc, #ec4899)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}>PDF</span>
            <span className="text-white">2IMG</span>
          </span>
        </div>

        {/* Right */}
        <div className="flex items-center gap-2 text-xs" style={{ color: '#6b7280' }}>
          <span className="w-2 h-2 rounded-full inline-block" style={{ background: '#10b981' }} />
          Running locally
        </div>
      </div>
    </header>
  )
}
