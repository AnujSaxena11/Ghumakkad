import React, { useState, useEffect } from 'react';
import {
  BookmarkCheck,
  Calendar,
  DollarSign,
  MapPin,
  Trash2,
  FolderOpen,
  Download,
  Printer,
  Sparkles,
  ArrowRight,
  Clock,
  Plus
} from 'lucide-react';
import { api } from '../../services/aiApi';
import { DEFAULT_USD_TO_INR, getInrConversionLabel, isIndianPlace } from '../../utils/currency';

export default function SavedTrips({
  currentTrip,
  currency,
  usdToInr = DEFAULT_USD_TO_INR,
  onLoadTrip,
  onNavigateToScout,
  onNavigateToBuilder
}) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchTrips = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getSavedTrips();
      if (res.data) {
        setTrips(res.data);
      }
    } catch (err) {
      console.error('Failed to load trips:', err);
      setError('Could not load saved trips.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  const handleDelete = async (id, title, e) => {
    e.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;

    try {
      await api.deleteTrip(id);
      setTrips(trips.filter((t) => t.id !== id));
    } catch (err) {
      alert('Failed to delete trip: ' + err.message);
    }
  };

  const handleExportJSON = (trip, e) => {
    e.stopPropagation();
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(trip, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${trip.destination || 'trip'}_itinerary.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Header Banner */}
      <div className="glass-panel p-5 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[#C1121F]/20 bg-gradient-to-br from-[#FFFFFF] via-[#FAF2E3]/90 to-[#FDF0D5]/80 shadow-lg">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C1121F]/10 border border-[#C1121F]/30 text-[#C1121F] text-xs font-bold uppercase tracking-wider mb-2 shadow-xs">
            <BookmarkCheck className="w-3.5 h-3.5 text-[#C1121F]" /> My Travel Vault
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1A1816] tracking-tight">
            Saved Trips & Itineraries
          </h1>
          <p className="text-sm text-[#1A1816]/70 font-medium max-w-xl">
            Access your previously crafted journeys, download data files, export to PDF, or resume trip customizations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <button
            onClick={onNavigateToScout}
            className="btn-primary text-xs py-2.5 px-4 shadow-md flex-1 sm:flex-none cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> Discover New Place
          </button>
          <button
            onClick={onNavigateToBuilder}
            className="btn-secondary text-xs py-2.5 px-4 shadow-xs flex-1 sm:flex-none cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Build Manually
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-800 text-sm shadow-xs font-semibold">
          ⚠️ {error}
        </div>
      )}

      {loading ? (
        <div className="glass-panel p-10 sm:p-12 text-center text-sm text-[#1A1816]/60 font-medium space-y-3 border-[#C1121F]/20 bg-white/80">
          <div className="w-10 h-10 border-2 border-[#C1121F] border-t-transparent rounded-full animate-spin mx-auto" />
          <p>Loading your saved trips...</p>
        </div>
      ) : trips.length === 0 ? (
        <div className="glass-panel p-8 sm:p-12 text-center space-y-4 border-[#C1121F]/20 bg-white/80">
          <div className="w-16 h-16 rounded-2xl bg-[#C1121F]/10 border border-[#C1121F]/30 flex items-center justify-center mx-auto text-[#C1121F] shadow-sm">
            <FolderOpen className="w-8 h-8" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h3 className="text-xl font-bold text-[#1A1816]">No Saved Trips Yet</h3>
            <p className="text-sm text-[#1A1816]/70 font-medium">
              Use AgentScout to discover places or open the Manual Builder to start crafting your dream vacation!
            </p>
          </div>
          <button
            onClick={onNavigateToScout}
            className="btn-primary text-sm py-2.5 px-6 mx-auto shadow-md cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> Scout Your First Destination
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {trips.map((trip) => {
            const isCurrent = currentTrip?.id === trip.id;
            return (
              <div
                key={trip.id}
                onClick={() => onLoadTrip(trip)}
                className={`glass-panel p-5 sm:p-6 cursor-pointer flex flex-col justify-between space-y-4 hover:border-[#C1121F]/50 hover:shadow-xl transition-all duration-300 relative group bg-white/80 ${
                  isCurrent ? 'border-[#C1121F] ring-2 ring-[#C1121F]/25' : 'border-[#C1121F]/20'
                }`}
              >
                {isCurrent && (
                  <span className="absolute top-4 right-4 badge badge-pink text-[9px]">
                    Active in Studio
                  </span>
                )}

                <div>
                  <div className="flex items-center gap-1.5 text-xs text-[#C1121F] font-bold uppercase tracking-wider mb-2">
                    <MapPin className="w-3.5 h-3.5 text-[#C1121F]" />
                    <span>{trip.destination}</span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold text-[#1A1816] mb-2 group-hover:text-[#C1121F] transition-colors">
                    {trip.title || `Trip to ${trip.destination}`}
                  </h3>

                  <div className="grid grid-cols-2 gap-2 p-2.5 rounded-2xl bg-[#FAF2E3]/70 border border-[#C1121F]/15 text-xs mb-3">
                    <div>
                      <span className="text-[10px] text-[#1A1816]/60 uppercase font-bold block">Duration</span>
                      <span className="font-bold text-[#1A1816]">
                        {trip.durationDays} Days
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#1A1816]/60 uppercase font-bold block">Budget</span>
                      <span className="font-extrabold text-emerald-700 block">
                        ~{trip.budget} {trip.destination ? (isIndianPlace(trip.destination) ? 'INR' : 'USD') : (trip.currency || currency)}
                      </span>
                      {getInrConversionLabel(
                        trip.budget,
                        trip.destination ? (isIndianPlace(trip.destination) ? 'INR' : 'USD') : (trip.currency || currency),
                        usdToInr
                      ) && (
                        <span className="text-[10px] font-bold text-[#C1121F] block">
                          {getInrConversionLabel(
                            trip.budget,
                            trip.destination ? (isIndianPlace(trip.destination) ? 'INR' : 'USD') : (trip.currency || currency),
                            usdToInr
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  {trip.notes && (
                    <p className="text-xs text-[#1A1816]/70  italic mb-2 font-medium">
                      "{trip.notes}"
                    </p>
                  )}

                  <div className="text-[11px] text-[#1A1816]/60 font-medium flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#C1121F]" />
                    <span>Created: {new Date(trip.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="pt-3 border-t border-[#1A1816]/10 flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => handleExportJSON(trip, e)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-[#C1121F] hover:bg-[#FAF2E3] transition-colors cursor-pointer"
                      title="Export as JSON file"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onLoadTrip(trip);
                        setTimeout(() => window.print(), 300);
                      }}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-[#C1121F] hover:bg-[#FAF2E3] transition-colors cursor-pointer"
                      title="Print or Save PDF"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(trip.id, trip.title, e)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Delete Trip"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <span className="text-xs font-bold text-[#C1121F] flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    <span>Open Trip</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
