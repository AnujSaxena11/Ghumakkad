import React, { useEffect, useState } from 'react'
import { Upload, FileText, Download, Trash2, X, Eye, ExternalLink, Lock } from 'lucide-react'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'

function getSafeFileName(doc, blobType = '') {
  const rawName = (doc?.fileName || doc?.title || 'expedition-document').trim()
  const base = rawName.replace(/[^a-zA-Z0-9._-]+/g, '_')

  if (/\.[a-zA-Z0-9]{2,5}$/.test(base)) {
    return base
  }

  if (doc?.fileUrl) {
    const cleanUrl = doc.fileUrl.split('?')[0]
    const extMatch = cleanUrl.match(/\.([a-zA-Z0-9]{2,5})$/)
    if (extMatch) return `${base}.${extMatch[1]}`
  }

  if (blobType === 'application/pdf' || doc?.mimeType === 'application/pdf') {
    return `${base}.pdf`
  }
  if (blobType.startsWith('image/')) {
    const ext = blobType.split('/')[1] || 'png'
    return `${base}.${ext === 'jpeg' ? 'jpg' : ext}`
  }
  return base
}

function isImageDoc(doc, blobType = '') {
  const url = doc?.fileUrl || ''
  const name = doc?.fileName || ''
  return (
    blobType.startsWith('image/') ||
    (doc?.mimeType || '').startsWith('image/') ||
    /\.(png|jpe?g|gif|webp|bmp|svg)(\?|$)/i.test(url) ||
    /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(name) ||
    url.startsWith('data:image/')
  )
}

function isPdfDoc(doc, blobType = '') {
  const url = doc?.fileUrl || ''
  const name = doc?.fileName || ''
  return (
    blobType === 'application/pdf' ||
    doc?.mimeType === 'application/pdf' ||
    /\.pdf(\?|$)/i.test(url) ||
    /\.pdf$/i.test(name) ||
    url.startsWith('data:application/pdf') ||
    /\/raw\/upload\/|\/image\/upload\/.*\.pdf/i.test(url)
  )
}

export default function TripDocumentsTab({
  documents = [],
  isAcceptedMember = true,
  setShowUploadDocModal,
  showUploadDocModal,
  handleUploadDocSubmit,
  handleDeleteDoc,
  newDoc,
  setNewDoc,
  docFile,
  setDocFile,
  isUploadingDoc,
  docUploadError,
  setDocUploadError,
}) {
  const [viewingDoc, setViewingDoc] = useState(null)
  const [viewerBlobUrl, setViewerBlobUrl] = useState('')
  const [viewerMime, setViewerMime] = useState('')
  const [viewerError, setViewerError] = useState('')
  const [loadingViewDoc, setLoadingViewDoc] = useState(false)
  const [downloadingId, setDownloadingId] = useState(null)

  const checkPdfBlobMagic = async (blob) => {
    try {
      const header = await blob.slice(0, 5).text()
      return header === '%PDF-'
    } catch {
      return false
    }
  }

  useEffect(() => {
    return () => {
      if (viewerBlobUrl) {
        URL.revokeObjectURL(viewerBlobUrl)
      }
    }
  }, [viewerBlobUrl])

  const closeViewer = () => {
    if (viewerBlobUrl) {
      URL.revokeObjectURL(viewerBlobUrl)
    }
    setViewerBlobUrl('')
    setViewerMime('')
    setViewingDoc(null)
    setLoadingViewDoc(false)
  }

  const resolveBackendDoc = async (doc) => {
    if (!doc) return doc
    if (Number.isInteger(Number(doc.id))) {
      try {
        const token = localStorage.getItem('ghummakad_token')
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        const res = await fetch(`${BACKEND_URL}/api/document/docs/${encodeURIComponent(doc.id)}`, {
          headers,
          credentials: 'include',
        })
        if (res.ok) {
          const fresh = await res.json()
          return {
            ...doc,
            id: fresh.id ?? doc.id,
            title: fresh.title || doc.title,
            category: fresh.description || doc.category,
            fileUrl: fresh.fileUrl || doc.fileUrl,
            date: fresh.createdAt ? new Date(fresh.createdAt).toLocaleDateString() : doc.date,
          }
        }
      } catch {}
    }
    return doc
  }

  const fetchCloudBlob = async (doc, asDownload = false) => {
    const token = localStorage.getItem('ghummakad_token')
    const headers = token ? { Authorization: `Bearer ${token}` } : {}
    const dlParam = asDownload ? '1' : '0'

    // 1. Prefer backend stream endpoint when doc has a numeric DB id
    if (Number.isInteger(Number(doc?.id))) {
      try {
        const res = await fetch(
          `${BACKEND_URL}/api/document/docs/${encodeURIComponent(doc.id)}/file?download=${dlParam}`,
          { headers, credentials: 'include' }
        )
        if (res.ok) return await res.blob()
      } catch {}
    }

    // 2. Use backend Cloudinary proxy when doc has a Cloudinary URL (avoids CORS / attachment headers)
    if (doc?.fileUrl && /^https?:\/\/res\.cloudinary\.com\//i.test(doc.fileUrl)) {
      try {
        const res = await fetch(
          `${BACKEND_URL}/api/document/proxy?url=${encodeURIComponent(doc.fileUrl)}&title=${encodeURIComponent(doc.title || 'document')}&download=${dlParam}`,
          { headers, credentials: 'include' }
        )
        if (res.ok) return await res.blob()
      } catch {}
    }

    // 3. Direct fetch fallback
    if (doc?.fileUrl) {
      const res = await fetch(doc.fileUrl)
      if (res.ok) return await res.blob()
    }
    return null
  }

  const handleOpenViewer = async (rawDoc) => {
    if (!rawDoc) return
    if (viewerBlobUrl) URL.revokeObjectURL(viewerBlobUrl)
    setViewerBlobUrl('')
    setViewerMime('')
    setViewerError('')
    setViewingDoc(rawDoc)
    setLoadingViewDoc(true)

    try {
      const doc = await resolveBackendDoc(rawDoc)
      setViewingDoc(doc)

      const rawBlob = await fetchCloudBlob(doc, false)
      if (rawBlob) {
        const hasPdfMagic = await checkPdfBlobMagic(rawBlob)
        const looksPdf = hasPdfMagic || isPdfDoc(doc, rawBlob.type)
        const effectiveType = looksPdf ? 'application/pdf' : rawBlob.type || doc.mimeType || ''
        const typedBlob = looksPdf ? new Blob([rawBlob], { type: 'application/pdf' }) : rawBlob
        const objUrl = URL.createObjectURL(typedBlob)
        setViewerBlobUrl(objUrl)
        setViewerMime(effectiveType)
      } else if (!doc?.fileUrl) {
        setViewerError('No cloud file URL is attached to this document yet. Please re-upload the PDF.')
      }
    } catch (err) {
      setViewerError(err?.message || 'Unable to load document preview from cloud storage.')
    } finally {
      setLoadingViewDoc(false)
    }
  }

  const handleDirectDownload = async (rawDoc) => {
    if (!rawDoc) return
    setDownloadingId(rawDoc.id)

    try {
      const doc = await resolveBackendDoc(rawDoc)
      const rawBlob = await fetchCloudBlob(doc, true)
      if (rawBlob) {
        const hasPdfMagic = await checkPdfBlobMagic(rawBlob)
        const looksPdf = hasPdfMagic || isPdfDoc(doc, rawBlob.type)
        const typedBlob = looksPdf ? new Blob([rawBlob], { type: 'application/pdf' }) : rawBlob
        const fileName = getSafeFileName(doc, typedBlob.type)
        const blobUrl = URL.createObjectURL(typedBlob)
        const link = document.createElement('a')
        link.href = blobUrl
        link.download = fileName
        document.body.appendChild(link)
        link.click()
        link.remove()
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1500)
        return
      }

      if (doc?.fileUrl) {
        const link = document.createElement('a')
        link.href = doc.fileUrl
        link.download = getSafeFileName(doc)
        link.target = '_blank'
        link.rel = 'noopener noreferrer'
        document.body.appendChild(link)
        link.click()
        link.remove()
      }
    } finally {
      setDownloadingId(null)
    }
  }

  const activePreviewUrl = viewerBlobUrl || viewingDoc?.fileUrl || ''
  const activeIsImage = viewingDoc ? isImageDoc(viewingDoc, viewerMime) : false
  const activeIsPdf = viewingDoc ? isPdfDoc(viewingDoc, viewerMime) : false

  return (
    <>
      <div className="space-y-4 animate-in fade-in duration-300">
        <div
          className="rounded-3xl p-5 sm:p-6 border shadow-sm space-y-4"
          style={{
            background: 'linear-gradient(155deg, rgba(255, 255, 255, 0.98) 0%, rgba(253, 240, 213, 0.92) 55%, rgba(245, 229, 201, 0.85) 100%)',
            borderColor: 'rgba(193, 18, 31, 0.20)',
          }}
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#1A1816]/10">
            <div>
              <h2 className="font-brand font-black text-lg text-[#1A1816]">
                Expedition Document Vault & Permits
              </h2>
              <p className="text-xs text-[#1A1816]/65 mt-0.5">
                Shared crew vault for government permits, transit tickets, and expedition files.
              </p>
            </div>
            {isAcceptedMember && (
              <button
                type="button"
                onClick={() => setShowUploadDocModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] text-[#FDF0D5] font-bold text-xs uppercase tracking-wider shadow-sm cursor-pointer hover:scale-105 active:scale-95 transition-all"
              >
                <Upload className="w-3.5 h-3.5 stroke-[3]" />
                <span>Upload Doc</span>
              </button>
            )}
          </div>

          {!isAcceptedMember ? (
            <div className="p-6 rounded-2xl bg-white/90 border border-[#C1121F]/20 text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-[#FAF0DC] text-[#C1121F] flex items-center justify-center mx-auto">
                <Lock className="w-5 h-5" />
              </div>
              <p className="font-brand font-bold text-sm text-[#1A1816]">Confirmed Crew Access Only</p>
              <p className="text-xs text-[#1A1816]/65 max-w-md mx-auto">
                Join this expedition to view, upload, and download shared crew permits and travel documents.
              </p>
            </div>
          ) : documents.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white/80 border border-[#C1121F]/15 text-center text-xs text-[#1A1816]/60">
              No documents uploaded yet. Upload a PDF or image to share it with all confirmed crew members.
            </div>
          ) : (
            <div className="space-y-2.5">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="p-3.5 rounded-2xl bg-white/95 border border-[#C1121F]/15 flex items-center justify-between gap-3 shadow-2xs hover:border-[#C1121F]/35 transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#FAF0DC] text-[#C1121F] flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-[#1A1816] truncate">{doc.title}</p>
                      <p className="text-[10px] text-[#1A1816]/60 mt-0.5 truncate">
                        {doc.category} • {doc.size} • Uploaded by {doc.uploadedBy} on {doc.date}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleOpenViewer(doc)}
                      className="px-3 py-1.5 rounded-full bg-[#FAF0DC] hover:bg-[#F5E7CE] border border-[#C1121F]/20 text-[#1A1816] font-bold text-[11px] inline-flex items-center gap-1.5 transition-all cursor-pointer"
                      title="View document"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#C1121F]" />
                      <span>View</span>
                    </button>

                    <button
                      type="button"
                      disabled={downloadingId === doc.id}
                      onClick={() => handleDirectDownload(doc)}
                      className="px-3 py-1.5 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] disabled:opacity-60 text-[#FDF0D5] font-bold text-[11px] inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                      title={doc.size ? `Download (${doc.size})` : 'Download document'}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{downloadingId === doc.id ? 'Saving...' : 'Download'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteDoc(doc)}
                      className="p-1.5 rounded-lg text-[#1A1816]/40 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Delete document"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* MODAL: UPLOAD DOCUMENT */}
      {showUploadDocModal && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center pt-24 pb-6 px-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setShowUploadDocModal(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl p-5 border shadow-2xl relative"
            style={{
              background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF2E3 100%)',
              borderColor: 'rgba(193, 18, 31, 0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#1A1816]/10 mb-3">
              <h3 className="font-brand font-black text-sm text-[#1A1816]">Upload Expedition Document</h3>
              <button
                type="button"
                onClick={() => setShowUploadDocModal(false)}
                className="w-7 h-7 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center cursor-pointer text-[#1A1816]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadDocSubmit} className="space-y-3 text-xs">
              {docUploadError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold">
                  {docUploadError}
                </div>
              )}

              <div>
                <label className="block font-bold text-[#1A1816] mb-1">Document Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Wildlife Dept Inner Line Permit"
                  value={newDoc.title}
                  onChange={(e) => setNewDoc({ ...newDoc, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#1A1816] mb-1">Category</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Government Permit, Ticket, ID, Insurance..."
                  value={newDoc.category}
                  onChange={(e) => setNewDoc({ ...newDoc, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#C1121F]/20 text-[#1A1816] focus:outline-none focus:border-[#C1121F]"
                />
              </div>

              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  const dropped = e.dataTransfer.files?.[0]
                  if (dropped) {
                    setDocFile(dropped)
                    setDocUploadError('')
                  }
                }}
                className="block p-4 rounded-xl border-2 border-dashed border-[#C1121F]/30 hover:border-[#C1121F] bg-white/70 text-center space-y-1 cursor-pointer transition-colors"
              >
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  className="hidden"
                  onChange={(e) => {
                    const picked = e.target.files?.[0] || null
                    setDocFile(picked)
                    setDocUploadError('')
                  }}
                />
                <Upload className="w-5 h-5 text-[#C1121F] mx-auto" />
                {docFile ? (
                  <>
                    <p className="font-bold text-emerald-700 truncate px-2">{docFile.name}</p>
                    <p className="text-[10px] text-[#1A1816]/60 font-mono">
                      {(docFile.size / (1024 * 1024)).toFixed(2)} MB • Ready for cloud upload
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-bold text-[#1A1816]">Click to browse or drop file here</p>
                    <p className="text-[10px] text-[#1A1816]/60">Supports PDF, JPG, PNG, DOC, DOCX up to 20MB</p>
                  </>
                )}
              </label>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isUploadingDoc}
                  onClick={() => {
                    setShowUploadDocModal(false)
                    setDocUploadError('')
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-black/5 hover:bg-black/10 text-[#1A1816] font-bold cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploadingDoc}
                  className="px-4 py-1.5 rounded-lg bg-[#C1121F] hover:bg-[#9E1B32] text-[#FDF0D5] font-bold cursor-pointer disabled:opacity-50"
                >
                  {isUploadingDoc ? 'Uploading to Cloud...' : 'Upload Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SCROLLABLE DOCUMENT VIEWER */}
      {viewingDoc && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center pt-24 pb-6 px-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={closeViewer}
        >
          <div
            className="w-full max-w-4xl h-[80vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden"
            style={{
              background: 'linear-gradient(155deg, #FFFFFF 0%, #FAF2E3 55%, #F5E5C9 100%)',
              borderColor: 'rgba(193, 18, 31, 0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Viewer Header */}
            <div className="px-5 py-4 border-b border-[#1A1816]/10 bg-white/85 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FAF0DC] text-[#C1121F] flex items-center justify-center shrink-0 border border-[#C1121F]/15">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-brand font-black text-sm sm:text-base text-[#1A1816] truncate">
                    {viewingDoc.title}
                  </h3>
                  <p className="text-[11px] text-[#1A1816]/65 truncate">
                    {viewingDoc.category} • {viewingDoc.size || 'Document'} • Uploaded by {viewingDoc.uploadedBy} on {viewingDoc.date}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={downloadingId === viewingDoc.id}
                  onClick={() => handleDirectDownload(viewingDoc)}
                  className="px-3 py-1.5 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] disabled:opacity-60 text-[#FDF0D5] font-bold text-[11px] inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{downloadingId === viewingDoc.id ? 'Saving...' : 'Download'}</span>
                </button>
                {viewingDoc.fileUrl && (
                  <a
                    href={viewingDoc.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-full bg-[#FAF0DC] hover:bg-[#F5E7CE] border border-[#C1121F]/20 text-[#1A1816] transition-colors"
                    title="Open in new tab"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={closeViewer}
                  className="w-8 h-8 rounded-full bg-[#C1121F]/10 hover:bg-[#C1121F]/20 text-[#C1121F] flex items-center justify-center cursor-pointer transition-colors"
                  title="Close viewer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Document Viewport */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#FDF0D5]/35">
              {loadingViewDoc ? (
                <div className="h-full flex flex-col items-center justify-center text-xs font-bold text-[#1A1816]/60">
                  Loading document preview...
                </div>
              ) : viewerError ? (
                <div className="max-w-lg mx-auto my-8 p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold text-center">
                  {viewerError}
                </div>
              ) : activePreviewUrl && activeIsImage ? (
                <div className="flex flex-col items-center justify-start min-h-full">
                  <img
                    src={activePreviewUrl}
                    alt={viewingDoc.title}
                    className="max-w-full h-auto rounded-2xl border border-[#C1121F]/20 shadow-lg bg-white"
                  />
                </div>
              ) : activePreviewUrl && activeIsPdf ? (
                <div className="w-full h-full min-h-[70vh] rounded-2xl overflow-hidden border border-[#C1121F]/20 shadow-md bg-white">
                  <iframe
                    src={activePreviewUrl}
                    title={viewingDoc.title}
                    className="w-full h-full min-h-[70vh] border-0"
                  />
                </div>
              ) : activePreviewUrl ? (
                <div className="w-full h-full min-h-[70vh] rounded-2xl overflow-hidden border border-[#C1121F]/20 shadow-md bg-white">
                  <iframe
                    src={activePreviewUrl}
                    title={viewingDoc.title}
                    className="w-full h-full min-h-[70vh] border-0"
                  />
                </div>
              ) : (
                <div className="max-w-xl mx-auto my-8 p-6 rounded-2xl bg-white border border-[#C1121F]/20 shadow-sm space-y-4 text-xs text-[#1A1816]">
                  <div className="flex items-center gap-2 text-[#C1121F] font-bold uppercase tracking-wider text-[10px]">
                    <FileText className="w-4 h-4" />
                    <span>Document Record Preview</span>
                  </div>
                  <h4 className="font-brand font-black text-lg">{viewingDoc.title}</h4>
                  <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#FAF3E5] border border-[#C1121F]/10">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#1A1816]/50 block">Category</span>
                      <span className="font-semibold">{viewingDoc.category}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#1A1816]/50 block">File Size</span>
                      <span className="font-semibold">{viewingDoc.size || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#1A1816]/50 block">Uploaded By</span>
                      <span className="font-semibold">{viewingDoc.uploadedBy}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#1A1816]/50 block">Date</span>
                      <span className="font-semibold">{viewingDoc.date}</span>
                    </div>
                  </div>
                  <p className="text-[#1A1816]/65 leading-relaxed">
                    No cloud file URL is attached to this older record yet. Upload a new PDF or image to view and download the full file.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
