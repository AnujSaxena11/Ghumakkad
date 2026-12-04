import React, { useState } from 'react'
import { Camera, Download, Lock, Trash2, Upload, X } from 'lucide-react'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'

export default function TripPhotosTab({
  photos,
  isAcceptedMember = true,
  currentUser = null,
  setShowAddPhotoModal,
  setActiveLightboxPhoto,
  handleDeletePhoto,
  showAddPhotoModal,
  isPhotoUploading,
  setSelectedPhotoFile,
  setPhotoPreviewUrl,
  handleUploadPhotoToCloudinary,
  photoPreviewUrl,
  selectedPhotoFile,
  handlePhotoSelect,
  photoCaptionInput,
  setPhotoCaptionInput,
  activeLightboxPhoto,
}) {
  const [downloadingPhotoId, setDownloadingPhotoId] = useState(null)

  const handleDownloadPhoto = async (photo) => {
    if (!photo?.url || !isAcceptedMember) return
    setDownloadingPhotoId(photo.id || photo.url)
    const safeBase = (photo.caption || 'expedition-photo').trim().replace(/[^a-zA-Z0-9._-]+/g, '_')
    const extMatch = photo.url.split('?')[0].match(/\.([a-zA-Z0-9]{2,5})$/)
    const fileName = extMatch ? `${safeBase}.${extMatch[1]}` : `${safeBase}.jpg`

    try {
      let blob = null
      if (/^https?:\/\/res\.cloudinary\.com\//i.test(photo.url)) {
        const token = localStorage.getItem('ghummakad_token')
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        const proxyRes = await fetch(
          `${BACKEND_URL}/api/document/proxy?url=${encodeURIComponent(photo.url)}&title=${encodeURIComponent(safeBase)}&download=1`,
          { headers, credentials: 'include' }
        )
        if (proxyRes.ok) blob = await proxyRes.blob()
      }
      if (!blob) {
        const res = await fetch(photo.url)
        if (res.ok) blob = await res.blob()
      }
      if (blob) {
        const blobUrl = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = blobUrl
        link.download = fileName
        document.body.appendChild(link)
        link.click()
        link.remove()
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1500)
        return
      }
    } catch {} finally {
      setDownloadingPhotoId(null)
    }

    const link = document.createElement('a')
    link.href = photo.url
    link.download = fileName
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1A1816]/10">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-brand font-black text-xl text-[#1A1816]">
                  Expedition Photo Gallery
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-300">
                  ✓ Crew Gallery
                </span>
              </div>
              <p className="text-xs text-[#1A1816]/65 mt-0.5">
                High-resolution crew photographs, drone aerials, and trailhead captures shared with your crew.
              </p>
            </div>
            {isAcceptedMember && (
              <button
                type="button"
                onClick={() => setShowAddPhotoModal(true)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#C1121F] to-[#9E1B32] hover:from-[#A00F1A] hover:to-[#780000] text-[#FDF0D5] font-black text-xs uppercase tracking-wider shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer self-start sm:self-auto shrink-0"
              >
                <Camera className="w-4 h-4" />
                <span>Add Photos</span>
              </button>
            )}
          </div>

          {!isAcceptedMember ? (
            <div className="p-10 text-center rounded-2xl border border-[#C1121F]/20 bg-white/85 space-y-2">
              <div className="w-11 h-11 rounded-full bg-[#FAF0DC] text-[#C1121F] flex items-center justify-center mx-auto">
                <Lock className="w-5 h-5" />
              </div>
              <h4 className="font-brand font-bold text-sm text-[#1A1816]">Confirmed Crew Access Only</h4>
              <p className="text-xs text-[#1A1816]/65 max-w-md mx-auto">
                Join this expedition to view, upload, and download shared crew photographs.
              </p>
            </div>
          ) : photos.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border-2 border-dashed border-[#C1121F]/20 bg-white/50 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#C1121F]/10 text-[#C1121F] flex items-center justify-center mx-auto">
                <Camera className="w-6 h-6" />
              </div>
              <h4 className="font-brand font-bold text-base text-[#1A1816]">No photographs uploaded yet</h4>
              <p className="text-xs text-[#1A1816]/60 max-w-sm mx-auto">
                Upload expedition moments directly from your device to share with your crew.
              </p>
              <button
                type="button"
                onClick={() => setShowAddPhotoModal(true)}
                className="px-4 py-2 rounded-full bg-[#C1121F] text-[#FDF0D5] text-xs font-bold uppercase tracking-wider shadow-sm hover:scale-105 active:scale-95 transition-all cursor-pointer"
              >
                Upload First Photo
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  onClick={() => setActiveLightboxPhoto(photo)}
                  className="rounded-2xl overflow-hidden relative border border-[#C1121F]/15 shadow-2xs h-60 group cursor-pointer bg-black/5"
                >
                  <img
                    src={photo.url}
                    alt={photo.caption}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent opacity-80 group-hover:opacity-90 transition-opacity pointer-events-none" />

                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between z-10">
                    <span className="px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-[9.5px] font-bold text-white/90 shadow-xs">
                      Crew Photo
                    </span>

                    {(photo.canDelete !== undefined
                      ? photo.canDelete
                      : (currentUser?.id && photo.userId && Number(photo.userId) === Number(currentUser.id)) ||
                        photo.author === 'You' ||
                        (currentUser?.name && photo.author === currentUser.name)) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeletePhoto(photo.id)
                        }}
                        className="w-7 h-7 rounded-full bg-black/70 hover:bg-[#C1121F] text-white flex items-center justify-center transition-all shadow-md opacity-0 group-hover:opacity-100 cursor-pointer"
                        title="Delete photograph"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="absolute bottom-2.5 left-3 right-3 text-white pointer-events-none z-10">
                    <p className="font-bold text-xs leading-snug line-clamp-2 drop-shadow-md">
                      {photo.caption}
                    </p>
                    <div className="flex items-center justify-between mt-1 text-[10.5px] text-white/80">
                      <span>By {photo.author || 'Crew'}</span>
                      <span className="text-[9px] font-mono text-white/60">Tap to enlarge</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* MODAL: CLOUDINARY PHOTO UPLOADER */}
      {showAddPhotoModal && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center pt-24 pb-6 px-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => {
            if (!isPhotoUploading) {
              setShowAddPhotoModal(false)
              setSelectedPhotoFile(null)
              setPhotoPreviewUrl('')
            }
          }}
        >
          <div
            className="bg-[#FFFDF8] rounded-3xl max-w-lg w-full p-6 sm:p-7 border border-[#C1121F]/20 shadow-2xl relative space-y-5 animate-in zoom-in-95 duration-200"
            style={{
              boxShadow: '0 25px 60px -15px rgba(26, 24, 22, 0.4), 0 0 0 1px rgba(193, 18, 31, 0.1)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-3.5 border-b border-[#1A1816]/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#C1121F]/10 border border-[#C1121F]/20 text-[#C1121F] flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-brand font-black text-lg text-[#1A1816] tracking-tight">
                    Upload Expedition Photo
                  </h3>
                  <p className="text-[11px] text-[#1A1816]/65 flex items-center gap-1.5 mt-0.5">
                    <span>Shared Crew Gallery</span>
                    <span>•</span>
                    <span className="text-emerald-700 font-semibold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Active & Ready
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isPhotoUploading}
                onClick={() => {
                  setShowAddPhotoModal(false)
                  setSelectedPhotoFile(null)
                  setPhotoPreviewUrl('')
                }}
                className="w-8 h-8 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center text-[#1A1816]/70 hover:text-[#1A1816] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadPhotoToCloudinary} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#1A1816] uppercase tracking-wider mb-1.5 font-mono">
                  Select Photo from Device
                </label>
                {photoPreviewUrl ? (
                  <div className="relative rounded-2xl overflow-hidden border-2 border-[#C1121F]/30 bg-black/5 group">
                    <img
                      src={photoPreviewUrl}
                      alt="Device preview"
                      className="w-full h-56 object-cover"
                    />
                    <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <label
                        htmlFor="photo-device-input"
                        className="px-3.5 py-1.5 rounded-full bg-white text-[#1A1816] text-xs font-bold shadow-md cursor-pointer hover:scale-105 active:scale-95 transition-all"
                      >
                        Change Photo
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPhotoFile(null)
                          setPhotoPreviewUrl('')
                        }}
                        className="px-3.5 py-1.5 rounded-full bg-[#C1121F] text-[#FDF0D5] text-xs font-bold shadow-md cursor-pointer hover:scale-105 active:scale-95 transition-all"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="absolute bottom-2 left-2 right-2 px-3 py-1.5 rounded-xl bg-black/80 backdrop-blur-md text-white flex items-center justify-between text-xs">
                      <span className="truncate max-w-[200px] font-medium">{selectedPhotoFile?.name}</span>
                      <span className="font-mono text-[10.5px] text-emerald-400">
                        {selectedPhotoFile ? (selectedPhotoFile.size / (1024 * 1024)).toFixed(2) + ' MB' : ''}
                      </span>
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor="photo-device-input"
                    className="flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed border-[#C1121F]/30 hover:border-[#C1121F] bg-[#FAF3E5]/60 hover:bg-[#FAF3E5] cursor-pointer transition-all group"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-[#C1121F]/10 border border-[#C1121F]/20 text-[#C1121F] flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                      <Upload className="w-6 h-6" />
                    </div>
                    <p className="font-brand font-bold text-sm text-[#1A1816] text-center">
                      Click to choose photo from device or drag & drop here
                    </p>
                    <p className="text-[11px] text-[#1A1816]/60 mt-1 text-center">
                      JPG, PNG, WEBP, or GIF • Up to 15MB
                    </p>
                  </label>
                )}
                <input
                  id="photo-device-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1A1816] uppercase tracking-wider mb-1.5 font-mono">
                  Photo Caption / Location
                </label>
                <input
                  type="text"
                  value={photoCaptionInput}
                  onChange={(e) => setPhotoCaptionInput(e.target.value)}
                  placeholder="e.g. Sunrise above the clouds at Key Monastery"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#1A1816]/20 focus:border-[#C1121F] focus:ring-1 focus:ring-[#C1121F] bg-white text-xs font-medium text-[#1A1816] transition-all outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={isPhotoUploading}
                  onClick={() => {
                    setShowAddPhotoModal(false)
                    setSelectedPhotoFile(null)
                    setPhotoPreviewUrl('')
                  }}
                  className="px-4 py-2 rounded-full border border-[#1A1816]/20 hover:bg-[#1A1816]/5 text-xs font-bold text-[#1A1816] transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedPhotoFile || isPhotoUploading}
                  className={`px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider shadow-md transition-all flex items-center gap-2 cursor-pointer ${
                    !selectedPhotoFile || isPhotoUploading
                      ? 'bg-stone-300 text-stone-500 cursor-not-allowed shadow-none'
                      : 'bg-gradient-to-r from-[#C1121F] to-[#9E1B32] hover:from-[#A00F1A] hover:to-[#780000] text-[#FDF0D5] hover:scale-105 active:scale-95'
                  }`}
                >
                  {isPhotoUploading ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Uploading Photo...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Photo</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: FULLSCREEN LIGHTBOX PHOTO VIEWER */}
      {activeLightboxPhoto && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center pt-24 pb-6 px-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setActiveLightboxPhoto(null)}
        >
          <div
            className="relative max-w-4xl w-full max-h-[82vh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex justify-end items-center gap-2 mb-3">
              <button
                type="button"
                disabled={downloadingPhotoId === (activeLightboxPhoto.id || activeLightboxPhoto.url)}
                onClick={() => handleDownloadPhoto(activeLightboxPhoto)}
                className="px-3.5 py-1.5 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] disabled:opacity-60 text-[#FDF0D5] font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{downloadingPhotoId === (activeLightboxPhoto.id || activeLightboxPhoto.url) ? 'Saving...' : 'Download'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveLightboxPhoto(null)}
                className="px-3.5 py-1.5 rounded-full bg-white/20 hover:bg-white text-white hover:text-black font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Close</span>
              </button>
            </div>
            <div className="rounded-2xl overflow-hidden border border-white/20 shadow-2xl bg-black max-h-[66vh]">
              <img
                src={activeLightboxPhoto.url}
                alt={activeLightboxPhoto.caption}
                className="max-h-[66vh] w-auto max-w-full object-contain mx-auto"
              />
            </div>
            <div className="mt-3 text-center text-white">
              <h4 className="font-brand font-bold text-base">{activeLightboxPhoto.caption}</h4>
              <p className="text-xs text-white/70 font-mono mt-0.5">
                Uploaded by {activeLightboxPhoto.author || 'Crew'} • Expedition Crew Photo
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
