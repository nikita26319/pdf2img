import { useState, useCallback, useEffect } from 'react'
import { describePage, getOllamaStatus, smartSelect } from '../utils/api'

// Set to true to re-enable AI features (requires Ollama running with a vision model)
const AI_ENABLED = false
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragOverlay,
} from '@dnd-kit/core'
import {
  SortableContext, rectSortingStrategy, useSortable, arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

// ---------- Sortable thumbnail ----------
function SortableThumb({ thumb, selected, onClick, description, descLoading }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: thumb.page_number,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  }

  return (
    <div ref={setNodeRef} style={style} className="relative">
      {/* Drag handle — top-left grip icon */}
      <div
        {...attributes}
        {...listeners}
        className="absolute top-1 left-1 z-10 bg-black/40 hover:bg-black/60 rounded p-0.5 cursor-grab active:cursor-grabbing"
        title="Drag to reorder"
        onClick={e => e.stopPropagation()}
      >
        <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
          <path d="M7 2a2 2 0 110 4 2 2 0 010-4zm6 0a2 2 0 110 4 2 2 0 010-4zM7 8a2 2 0 110 4 2 2 0 010-4zm6 0a2 2 0 110 4 2 2 0 010-4zm-6 6a2 2 0 110 4 2 2 0 010-4zm6 0a2 2 0 110 4 2 2 0 010-4z"/>
        </svg>
      </div>

      {/* Clickable thumbnail area */}
      <div
        onClick={onClick}
        className={`page-thumb group ${selected ? 'selected' : 'unselected'}`}
      >
        <img
          src={thumb.url}
          alt={`Page ${thumb.page_number}`}
          className="w-full h-auto block"
          loading="lazy"
          draggable={false}
        />
        {/* Checkmark overlay */}
        <div className={`absolute inset-0 flex items-center justify-center transition-opacity
          ${selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-60'}`}
        >
          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold
            ${selected ? 'bg-brand-500 text-white' : 'bg-white text-gray-600 border-2 border-gray-300'}`}
          >
            {selected ? '✓' : ''}
          </div>
        </div>
        {/* Page number badge */}
        <div className="absolute bottom-1 left-0 right-0 flex justify-center">
          <span className="bg-black/60 text-white text-xs px-2 py-0.5 rounded-full">
            {thumb.page_number}
          </span>
        </div>
      </div>

      {/* AI description below thumbnail */}
      {descLoading && (
        <div className="mt-1 flex items-center gap-1 px-0.5">
          <svg className="animate-spin h-3 w-3 text-brand-500 flex-shrink-0" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
          </svg>
          <span className="text-xs text-gray-400 italic">Analyzing...</span>
        </div>
      )}
      {description && !descLoading && (
        <p className="mt-1 text-xs text-gray-500 leading-snug px-0.5 line-clamp-3" title={description}>
          {description}
        </p>
      )}
    </div>
  )
}

// Plain thumbnail used in DragOverlay (non-interactive ghost while dragging)
function ThumbGhost({ thumb }) {
  return (
    <div className="page-thumb selected shadow-2xl rotate-2 scale-105 opacity-90">
      <img src={thumb.url} alt="" className="w-full h-auto block" draggable={false} />
      <div className="absolute bottom-1 left-0 right-0 flex justify-center">
        <span className="bg-black/60 text-white text-xs px-2 py-0.5 rounded-full">
          {thumb.page_number}
        </span>
      </div>
    </div>
  )
}

// Detect if query is just page numbers (e.g. "2, 4, 5" / "pages 1-5, 9" / "page no 2 4 9")
function isNumberQuery(input) {
  const cleaned = input
    .toLowerCase()
    .replace(/\b(pages?|no\.?|number|and|&)\b/g, ' ')
    .trim()
  return /^[\d,\-\s]+$/.test(cleaned)
}

function parseNumberQuery(input, totalPages) {
  const cleaned = input
    .toLowerCase()
    .replace(/\b(pages?|no\.?|number|and|&)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const pages = new Set()
  const parts = cleaned.split(/[,\s]+/).filter(Boolean)
  for (const part of parts) {
    if (part.includes('-')) {
      const [a, b] = part.split('-').map(Number)
      if (isNaN(a) || isNaN(b) || a < 1 || b > totalPages || a > b) return null
      for (let i = a; i <= b; i++) pages.add(i)
    } else {
      const n = Number(part)
      if (isNaN(n) || n < 1 || n > totalPages) return null
      pages.add(n)
    }
  }
  return pages.size > 0 ? pages : null
}

// ---------- PDF Section ----------
function PDFSection({ pdf, orderedThumbs, selections, onTogglePage, onSelectAll, onSelectNone, onSelectRange, onReorder, descriptions, loadingPages, jobId, aiModel, ollamaAvailable }) {
  const [queryInput, setQueryInput] = useState('')
  const [queryError, setQueryError] = useState('')
  const [queryStatus, setQueryStatus] = useState(null) // { type: 'success'|'error', msg }
  const [aiSelecting, setAiSelecting] = useState(false)
  const [activeThumb, setActiveThumb] = useState(null)
  const selected = selections[pdf.pdf_index] || new Set()

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  )

  const applyQuery = async () => {
    const input = queryInput.trim()
    if (!input) return
    setQueryError('')
    setQueryStatus(null)

    if (isNumberQuery(input)) {
      // Direct number selection — no AI needed
      const pages = parseNumberQuery(input, pdf.total_pages)
      if (!pages) {
        setQueryError(`Invalid pages. Use: "2, 4, 9" or "1-5, 8" (max page: ${pdf.total_pages})`)
        return
      }
      onSelectRange(pdf.pdf_index, pages)
      setQueryStatus({ type: 'success', msg: `Selected ${pages.size} page${pages.size !== 1 ? 's' : ''}` })
      setQueryInput('')
    } else {
      // AI smart select
      if (!ollamaAvailable) {
        setQueryError('Ollama is not running. Start it with: ollama serve')
        return
      }
      setAiSelecting(true)
      try {
        const { data } = await smartSelect(jobId, pdf.pdf_index, input, aiModel)
        if (data.matched_pages.length === 0) {
          setQueryStatus({ type: 'error', msg: `No pages matched "${input}"` })
        } else {
          onSelectRange(pdf.pdf_index, new Set(data.matched_pages))
          setQueryStatus({ type: 'success', msg: `AI selected ${data.matched_pages.length} page${data.matched_pages.length !== 1 ? 's' : ''}: ${data.matched_pages.join(', ')}` })
          setQueryInput('')
        }
      } catch (e) {
        setQueryError(e.response?.data?.detail || 'AI selection failed')
      }
      setAiSelecting(false)
    }
  }

  const handleDragStart = ({ active }) => {
    setActiveThumb(orderedThumbs.find(t => t.page_number === active.id) || null)
  }

  const handleDragEnd = ({ active, over }) => {
    setActiveThumb(null)
    if (!over || active.id === over.id) return
    const oldIdx = orderedThumbs.findIndex(t => t.page_number === active.id)
    const newIdx = orderedThumbs.findIndex(t => t.page_number === over.id)
    onReorder(pdf.pdf_index, arrayMove(orderedThumbs, oldIdx, newIdx))
  }

  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/[0.06] flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-bold text-white truncate">{pdf.filename}</p>
          <p className="text-xs text-gray-500">
            {pdf.total_pages} pages · {selected.size} selected
            <span className="ml-2 text-gray-600">· drag handle to reorder</span>
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button onClick={() => onSelectAll(pdf.pdf_index, pdf.total_pages)} className="text-xs btn-secondary py-1 px-3">All</button>
          <button onClick={() => onSelectNone(pdf.pdf_index)} className="text-xs btn-secondary py-1 px-3">None</button>
          <button
            onClick={() => onSelectRange(pdf.pdf_index, new Set(Array.from({ length: pdf.total_pages }, (_, i) => i + 1).filter(p => p % 2 !== 0)))}
            className="text-xs btn-secondary py-1 px-3"
          >Odd</button>
          <button
            onClick={() => onSelectRange(pdf.pdf_index, new Set(Array.from({ length: pdf.total_pages }, (_, i) => i + 1).filter(p => p % 2 === 0)))}
            className="text-xs btn-secondary py-1 px-3"
          >Even</button>
        </div>
      </div>

      {/* Smart query bar */}
      <div className="px-4 py-3 border-b border-white/[0.06] space-y-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder={ollamaAvailable ? `"2, 4, 9" or "pages with charts" or "1-5, 8"` : `Page numbers: 2, 4, 9  or  1-5, 8`}
              value={queryInput}
              onChange={e => { setQueryInput(e.target.value); setQueryError(''); setQueryStatus(null) }}
              onKeyDown={e => e.key === 'Enter' && applyQuery()}
              disabled={aiSelecting}
              className="input-field pr-16"
            />
            <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold px-1.5 py-0.5 rounded-full
              ${queryInput && !isNumberQuery(queryInput) && ollamaAvailable
                ? 'bg-brand-500/20 text-brand-400'
                : 'bg-dark-600 text-gray-600'}`}
            >
              {queryInput && !isNumberQuery(queryInput) && ollamaAvailable ? '✨ AI' : '#'}
            </span>
          </div>
          <button
            onClick={applyQuery}
            disabled={!queryInput.trim() || aiSelecting}
            className="btn-primary py-2 px-5 text-sm flex-shrink-0"
          >
            {aiSelecting ? (
              <span className="flex items-center gap-1.5">
                <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                <span>Searching...</span>
              </span>
            ) : <span>Select</span>}
          </button>
        </div>
        {queryError && <p className="text-xs text-pink-400">{queryError}</p>}
        {queryStatus && (
          <p className={`text-xs font-semibold ${queryStatus.type === 'success' ? 'text-neon-green' : 'text-neon-orange'}`}>
            {queryStatus.type === 'success' ? '✓' : '○'} {queryStatus.msg}
          </p>
        )}
      </div>

      {/* Sortable thumbnail grid */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={orderedThumbs.map(t => t.page_number)} strategy={rectSortingStrategy}>
          <div className="p-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
            {orderedThumbs.map(thumb => (
              <SortableThumb
                key={thumb.page_number}
                thumb={thumb}
                selected={selected.has(thumb.page_number)}
                onClick={() => onTogglePage(pdf.pdf_index, thumb.page_number)}
                description={descriptions?.[thumb.page_number]}
                descLoading={loadingPages?.has(thumb.page_number)}
              />
            ))}
          </div>
        </SortableContext>

        <DragOverlay>
          {activeThumb ? <ThumbGhost thumb={activeThumb} /> : null}
        </DragOverlay>
      </DndContext>
    </div>
  )
}

// ---------- PagePicker (root) ----------
export default function PagePicker({ pdfs, jobId, onConvert, converting }) {
  const [selections, setSelections] = useState(() => {
    const init = {}
    pdfs.forEach(pdf => {
      init[pdf.pdf_index] = new Set(Array.from({ length: pdf.total_pages }, (_, i) => i + 1))
    })
    return init
  })

  // pageOrder tracks thumbnail display order (user can drag to change)
  const [pageOrder, setPageOrder] = useState(() => {
    const init = {}
    pdfs.forEach(pdf => { init[pdf.pdf_index] = [...pdf.thumbnails] })
    return init
  })

  // AI descriptions: { [pdf_index]: { [page_number]: string } }
  const [descriptions, setDescriptions] = useState({})
  // Set of "pdf_index:page_number" strings currently being described
  const [loadingSet, setLoadingSet] = useState(new Set())
  const [ollamaAvailable, setOllamaAvailable] = useState(null) // null=unknown, true/false
  const [aiModel, setAiModel] = useState('llama3.2-vision')
  const [aiRunning, setAiRunning] = useState(false)

  // Check Ollama on mount (only when AI_ENABLED)
  useEffect(() => {
    if (!AI_ENABLED) return
    getOllamaStatus()
      .then(({ data }) => {
        setOllamaAvailable(data.available)
        const visionModels = (data.models || []).filter(m =>
          ['vision', 'llava', 'moondream', 'bakllava'].some(v => m.includes(v))
        )
        if (visionModels.length > 0) setAiModel(visionModels[0])
      })
      .catch(() => setOllamaAvailable(false))
  }, [])

  const runAIDescriptions = async () => {
    if (!jobId || aiRunning) return
    setAiRunning(true)

    // Describe all pages across all PDFs sequentially to not overwhelm Ollama
    for (const pdf of pdfs) {
      for (const thumb of pdf.thumbnails) {
        const key = `${pdf.pdf_index}:${thumb.page_number}`

        // Skip already described pages
        if (descriptions[pdf.pdf_index]?.[thumb.page_number]) continue

        setLoadingSet(prev => new Set(prev).add(key))
        try {
          const { data } = await describePage(jobId, pdf.pdf_index, thumb.page_number, aiModel)
          setDescriptions(prev => ({
            ...prev,
            [pdf.pdf_index]: { ...(prev[pdf.pdf_index] || {}), [thumb.page_number]: data.description },
          }))
        } catch (e) {
          setDescriptions(prev => ({
            ...prev,
            [pdf.pdf_index]: { ...(prev[pdf.pdf_index] || {}), [thumb.page_number]: '—' },
          }))
        }
        setLoadingSet(prev => { const s = new Set(prev); s.delete(key); return s })
      }
    }
    setAiRunning(false)
  }

  const togglePage = useCallback((pdfIndex, pageNum) => {
    setSelections(prev => {
      const s = new Set(prev[pdfIndex])
      s.has(pageNum) ? s.delete(pageNum) : s.add(pageNum)
      return { ...prev, [pdfIndex]: s }
    })
  }, [])

  const selectAll = useCallback((pdfIndex, total) => {
    setSelections(prev => ({
      ...prev,
      [pdfIndex]: new Set(Array.from({ length: total }, (_, i) => i + 1)),
    }))
  }, [])

  const selectNone = useCallback((pdfIndex) => {
    setSelections(prev => ({ ...prev, [pdfIndex]: new Set() }))
  }, [])

  const selectRange = useCallback((pdfIndex, pages) => {
    setSelections(prev => ({ ...prev, [pdfIndex]: pages }))
  }, [])

  const reorder = useCallback((pdfIndex, newThumbs) => {
    setPageOrder(prev => ({ ...prev, [pdfIndex]: newThumbs }))
  }, [])

  const totalSelected = Object.values(selections).reduce((sum, s) => sum + s.size, 0)

  const handleConvert = () => {
    const sel = pdfs
      .map(pdf => {
        const selected = selections[pdf.pdf_index] || new Set()
        // Respect drag order: filter orderedThumbs to only selected pages
        const orderedSelected = (pageOrder[pdf.pdf_index] || pdf.thumbnails)
          .map(t => t.page_number)
          .filter(n => selected.has(n))
        return { pdf_index: pdf.pdf_index, page_numbers: orderedSelected }
      })
      .filter(s => s.page_numbers.length > 0)
    onConvert(sel)
  }

  return (
    <div className="space-y-4">
      {/* Header bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-0">
          <h2 className="font-black text-xl gradient-text">Select & Arrange Pages</h2>
          <p className="text-sm text-gray-500">
            {totalSelected} page{totalSelected !== 1 ? 's' : ''} selected · drag the grip icon to reorder
          </p>
        </div>

        {/* AI Describe button — re-enable by setting AI_ENABLED = true */}
        {AI_ENABLED && ollamaAvailable === false && (
          <span className="text-xs text-neon-orange bg-neon-orange/10 border border-neon-orange/20 px-3 py-1.5 rounded-full">
            Ollama not running — <code className="font-mono">ollama serve</code>
          </span>
        )}
        {AI_ENABLED && ollamaAvailable === true && (
          <button
            onClick={runAIDescriptions}
            disabled={aiRunning}
            className="btn-secondary flex items-center gap-2 text-sm"
            title={`Using model: ${aiModel}`}
          >
            {aiRunning ? (
              <>
                <svg className="animate-spin h-4 w-4 text-brand-500" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                AI Describing...
              </>
            ) : (
              <>✨ AI Describe Pages</>
            )}
          </button>
        )}

        <button
          onClick={handleConvert}
          disabled={totalSelected === 0 || converting}
          className="btn-primary flex items-center gap-2"
        >
          {converting ? (
            <>
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
              </svg>
              Converting...
            </>
          ) : (
            <>Convert {totalSelected} Page{totalSelected !== 1 ? 's' : ''}</>
          )}
        </button>
      </div>

      {pdfs.map(pdf => (
        <PDFSection
          key={pdf.pdf_index}
          pdf={pdf}
          orderedThumbs={pageOrder[pdf.pdf_index] || pdf.thumbnails}
          selections={selections}
          onTogglePage={togglePage}
          onSelectAll={selectAll}
          onSelectNone={selectNone}
          onSelectRange={selectRange}
          onReorder={reorder}
          descriptions={descriptions[pdf.pdf_index] || {}}
          loadingPages={new Set([...loadingSet].filter(k => k.startsWith(`${pdf.pdf_index}:`)).map(k => Number(k.split(':')[1])))}
          jobId={jobId}
          aiModel={aiModel}
          ollamaAvailable={AI_ENABLED ? ollamaAvailable : false}
        />
      ))}
    </div>
  )
}