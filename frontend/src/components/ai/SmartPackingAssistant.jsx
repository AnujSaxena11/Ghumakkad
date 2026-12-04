import React, { useState, useEffect } from 'react';
import {
  Luggage,
  CloudSun,
  Shirt,
  Zap,
  Glasses,
  Sparkles,
  CreditCard,
  Plus,
  CheckCircle,
  AlertTriangle,
  RotateCcw,
  CheckSquare,
  Square,
  Loader2,
  Thermometer,
  CloudRain,
  ShieldAlert,
  Trash2
} from 'lucide-react';
import { api } from '../../services/aiApi';

export default function SmartPackingAssistant({
  currentTrip,
  onTripUpdated,
  isHost = false
}) {
  const packingData = currentTrip?.packingList;
  const climate = packingData?.climateReport;
  const initialCategories = packingData?.categories || [];

  const [categories, setCategories] = useState(initialCategories);
  const [packedItems, setPackedItems] = useState({});
  const [filterMode, setFilterMode] = useState('all'); // 'all', 'essentials', 'unpacked'
  const [newItemName, setNewItemName] = useState('');
  const [selectedCatIndex, setSelectedCatIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Sync state if currentTrip changes
  useEffect(() => {
    if (packingData?.categories) {
      setCategories(packingData.categories);
    }
  }, [packingData]);

  // Load packed item state from localStorage if available
  useEffect(() => {
    const saved = localStorage.getItem(`packed_${currentTrip?.id}`);
    if (saved) {
      try {
        setPackedItems(JSON.parse(saved));
      } catch (e) {}
    }
  }, [currentTrip?.id]);

  const togglePacked = (id) => {
    if (!isHost) return;
    const updated = { ...packedItems, [id]: !packedItems[id] };
    setPackedItems(updated);
    if (currentTrip?.id) {
      localStorage.setItem(`packed_${currentTrip.id}`, JSON.stringify(updated));
    }
  };

  const handleResetChecklist = () => {
    if (!isHost) return;
    setPackedItems({});
    if (currentTrip?.id) {
      localStorage.removeItem(`packed_${currentTrip.id}`);
    }
  };

  // Calculate pack progress
  const allItems = categories.flatMap((c) => c.items || []);
  const totalCount = allItems.length;
  const packedCount = allItems.filter((i) => packedItems[i.id]).length;
  const progressPercent = totalCount > 0 ? Math.round((packedCount / totalCount) * 100) : 0;

  // Add custom item to a category
  const handleAddCustomItem = (e) => {
    e.preventDefault();
    if (!isHost) return;
    if (!newItemName.trim() || categories.length === 0) return;

    const updated = [...categories];
    const targetCat = updated[selectedCatIndex];
    const newItem = {
      id: `custom_${Date.now()}`,
      name: newItemName.trim(),
      qty: 1,
      essential: false,
      note: 'Custom added item'
    };

    targetCat.items.push(newItem);
    setCategories(updated);
    setNewItemName('');

    if (currentTrip && onTripUpdated) {
      onTripUpdated({
        ...currentTrip,
        packingList: {
          ...packingData,
          categories: updated
        }
      });
    }
  };

  // Re-generate packing list using AgentPacker
  const handleRegenerateList = async () => {
    if (!isHost) return;
    if (!currentTrip?.destination) {
      alert('Please select or specify a trip destination first!');
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await api.getSmartPackingList({
        destination: currentTrip.destination,
        monthOrDates: currentTrip.monthOrDates || 'Upcoming Month',
        durationDays: currentTrip.durationDays || 4,
        activities: currentTrip.interests || ['Sightseeing', 'Dining'],
        travelerType: currentTrip.travelGroup || 'Adult Explorer'
      });

      if (res.data) {
        setCategories(res.data.categories || []);
        if (onTripUpdated) {
          onTripUpdated({
            ...currentTrip,
            packingList: res.data
          });
        }
      }
    } catch (err) {
      console.error('Packer error:', err);
      setError(err.message || 'Failed to generate smart packing list.');
    } finally {
      setLoading(false);
    }
  };

  const getCategoryIcon = (iconName) => {
    const n = (iconName || '').toLowerCase();
    if (n.includes('shirt') || n.includes('cloth')) return <Shirt className="w-4 h-4 text-[#C1121F]" />;
    if (n.includes('zap') || n.includes('elect')) return <Zap className="w-4 h-4 text-amber-500" />;
    if (n.includes('glasses') || n.includes('gear')) return <Glasses className="w-4 h-4 text-rose-500" />;
    if (n.includes('credit') || n.includes('doc')) return <CreditCard className="w-4 h-4 text-emerald-600" />;
    return <Sparkles className="w-4 h-4 text-purple-600" />;
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Header Banner */}
      <div className="glass-panel p-5 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[#C1121F]/20 bg-gradient-to-br from-[#FFFFFF] via-[#FAF2E3]/90 to-[#FDF0D5]/80 shadow-lg">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C1121F]/10 border border-[#C1121F]/30 text-[#C1121F] text-xs font-bold uppercase tracking-wider mb-2 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-[#C1121F]" />
            AgentPacker • Climate & Packing Intelligence
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1A1816] tracking-tight">
            Smart Packing Assistant
          </h1>
          <p className="text-sm text-[#1A1816]/70 font-medium max-w-xl">
            Optimized for {currentTrip?.destination || 'your destination'} based on forecasted weather, altitude, activities, and gear requirements.
          </p>
        </div>

        {isHost && <button
          onClick={handleRegenerateList}
          disabled={loading || !currentTrip?.destination}
          className="btn-primary text-xs py-2.5 px-4 shadow-md self-start sm:self-auto cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Analyzing Climate & Gear...</span>
            </>
          ) : (
            <>
              <RotateCcw className="w-4 h-4" />
              <span>Re-calculate Packing List</span>
            </>
          )}
        </button>}
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-800 text-sm shadow-xs font-semibold">
          ⚠️ {error}
        </div>
      )}

      {/* CLIMATE & WEATHER INTELLIGENCE CARD */}
      {climate && (
        <div className="glass-panel p-5 sm:p-7 border-[#C1121F]/20 bg-gradient-to-br from-[#FFFFFF] via-[#FAF2E3]/90 to-[#FDF0D5]/80 space-y-4 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1A1816]/10 pb-4">
            <div>
              <div className="text-xs font-bold text-[#C1121F] uppercase tracking-wider flex items-center gap-1.5 mb-1">
                <CloudSun className="w-4 h-4" /> Weather & Geographical Forecast
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#1A1816]">
                {currentTrip?.destination} • {climate.season || 'Seasonal Climate'}
              </h2>
            </div>

            {/* Luggage Recommendation Pill */}
            {packingData?.luggageSummary && (
              <div className="p-2.5 rounded-xl bg-[#F5E5C9] border border-[#C1121F]/30 text-xs self-start sm:self-auto">
                <span className="text-[#1A1816]/60 uppercase block text-[10px] font-bold">Recommended Bag</span>
                <span className="font-extrabold text-[#C1121F]">
                  {packingData.luggageSummary.recommendedBag}
                </span>
              </div>
            )}
          </div>

          {/* Climate Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-white/80 border border-[#C1121F]/15 shadow-2xs">
              <span className="text-[#1A1816]/60 text-[10px] uppercase font-bold block">Day High Temp</span>
              <span className="font-extrabold text-amber-700 text-base flex items-center gap-1 mt-0.5">
                <Thermometer className="w-4 h-4 text-amber-500" /> {climate.avgDayTemp || '22°C'}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-white/80 border border-[#C1121F]/15 shadow-2xs">
              <span className="text-[#1A1816]/60 text-[10px] uppercase font-bold block">Night Low Temp</span>
              <span className="font-extrabold text-[#C1121F] text-base flex items-center gap-1 mt-0.5">
                <Thermometer className="w-4 h-4 text-[#C1121F]" /> {climate.avgNightTemp || '14°C'}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-white/80 border border-[#C1121F]/15 shadow-2xs">
              <span className="text-[#1A1816]/60 text-[10px] uppercase font-bold block">Precipitation</span>
              <span className="font-extrabold text-rose-700 text-base flex items-center gap-1 mt-0.5">
                <CloudRain className="w-4 h-4 text-rose-500" /> {climate.rainfallRisk || 'Low'}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-white/80 border border-[#C1121F]/15 shadow-2xs">
              <span className="text-[#1A1816]/60 text-[10px] uppercase font-bold block">UV Index / Sun</span>
              <span className="font-extrabold text-orange-700 text-base mt-0.5 block">
                {climate.uvIndex || 'Moderate'}
              </span>
            </div>
          </div>

          {/* Weather Alert / Critical Layering Note */}
          {climate.weatherAlertNote && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong className="text-amber-950 font-bold">Traveler Climate Alert: </strong>
                {climate.weatherAlertNote}
              </div>
            </div>
          )}
        </div>
      )}

      {/* PACKING PROGRESS BAR */}
      <div className="glass-panel p-5 sm:p-6 space-y-3.5 border-[#C1121F]/20 bg-white/85 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Luggage className="w-5 h-5 text-[#C1121F]" />
            <span className="text-sm font-bold text-[#1A1816]">Packing Progress</span>
            <span className="text-xs text-[#1A1816]/60 font-medium hidden sm:inline">
              ({packedCount} of {totalCount} items packed)
            </span>
          </div>
          <span className="text-base font-extrabold text-emerald-700 font-brand">
            {progressPercent}%
          </span>
        </div>

        {/* Bar */}
        <div className="w-full h-3 rounded-full bg-[#F5E5C9] overflow-hidden p-0.5 border border-[#C1121F]/20">
          <div
            className="h-full rounded-full bg-gradient-to-r from-pink-500 via-rose-400 to-emerald-500 transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Filter and Reset Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[#1A1816]/60 font-medium mr-1">Filter:</span>
            <button
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-gradient-to-r from-[#C1121F] to-[#9E1B32] text-white shadow-xs'
                  : 'bg-[#FAF2E3] text-[#1A1816]/85 hover:bg-[#C1121F]/10'
              }`}
            >
              All Items ({totalCount})
            </button>
            <button
              onClick={() => setFilterMode('essentials')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterMode === 'essentials'
                  ? 'bg-gradient-to-r from-[#C1121F] to-[#9E1B32] text-white shadow-xs'
                  : 'bg-[#FAF2E3] text-[#1A1816]/85 hover:bg-[#C1121F]/10'
              }`}
            >
              ⭐ Essentials Only
            </button>
            <button
              onClick={() => setFilterMode('unpacked')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterMode === 'unpacked'
                  ? 'bg-gradient-to-r from-[#C1121F] to-[#9E1B32] text-white shadow-xs'
                  : 'bg-[#FAF2E3] text-[#1A1816]/85 hover:bg-[#C1121F]/10'
              }`}
            >
              Remaining ({totalCount - packedCount})
            </button>
          </div>

          {isHost && <button
            onClick={handleResetChecklist}
            className="text-xs text-[#1A1816]/60 hover:text-rose-600 transition-colors flex items-center gap-1 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Reset Checkboxes
          </button>}
        </div>
      </div>

      {/* CATEGORIES CHECKLIST ACCORDION / CARDS */}
      {categories.length === 0 && !loading ? (
        <div className="glass-panel p-8 sm:p-10 text-center space-y-4 border-[#C1121F]/20 bg-white/80">
          <h3 className="text-lg font-bold text-[#1A1816]">No Packing Items Generated Yet</h3>
          <p className="text-sm text-[#1A1816]/70 font-medium">
            Click "Re-calculate Packing List" above to receive tailored clothes, accessories, and electronics.
          </p>
        </div>
      ) : (
        <div className="space-y-4 sm:space-y-5">
          {categories.map((cat, cIdx) => {
            const items = (cat.items || []).filter((item) => {
              if (filterMode === 'essentials') return item.essential;
              if (filterMode === 'unpacked') return !packedItems[item.id];
              return true;
            });

            if (items.length === 0 && filterMode !== 'all') return null;

            const catPacked = (cat.items || []).filter((i) => packedItems[i.id]).length;

            return (
              <div key={cIdx} className="glass-panel p-5 sm:p-6 space-y-4 border-[#C1121F]/20 bg-white/80 shadow-xs">
                <div className="flex items-center justify-between border-b border-[#1A1816]/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#C1121F]/10 border border-[#C1121F]/30 flex items-center justify-center">
                      {getCategoryIcon(cat.icon)}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#1A1816]">
                        {cat.categoryName}
                      </h3>
                      {cat.advice && (
                        <p className="text-xs text-[#1A1816]/70 font-medium">
                          {cat.advice}
                        </p>
                      )}
                    </div>
                  </div>

                  <span className="text-xs text-[#C1121F] font-bold">
                    {catPacked} / {(cat.items || []).length} packed
                  </span>
                </div>

                {/* Items Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {items.map((item) => {
                    const isPacked = !!packedItems[item.id];
                    return (
                      <div
                        key={item.id}
                        onClick={() => isHost && togglePacked(item.id)}
                        className={`p-3 rounded-2xl border flex items-start gap-3 ${isHost ? 'cursor-pointer' : 'cursor-default'} transition-all ${
                          isPacked
                            ? 'bg-emerald-50/80 border-emerald-200 text-[#1A1816]/60'
                            : 'bg-white border-[#C1121F]/15 hover:border-[#C1121F]/30 shadow-2xs'
                        }`}
                      >
                        <button
                          type="button"
                          className="mt-0.5 shrink-0 focus:outline-none"
                        >
                          {isPacked ? (
                            <CheckSquare className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Square className="w-4 h-4 text-[#C1121F]/70" />
                          )}
                        </button>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-xs font-bold break-words ${
                                isPacked ? 'line-through text-gray-400' : 'text-[#1A1816]'
                              }`}
                            >
                              {item.name}
                            </span>
                            {item.qty && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-[#FAF2E3] border border-[#C1121F]/20 text-[#C1121F] font-bold">
                                ×{item.qty}
                              </span>
                            )}
                            {item.essential && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded-md bg-rose-100 text-rose-700 font-bold uppercase">
                                Essential
                              </span>
                            )}
                          </div>

                          {item.note && (
                            <p className="text-[11px] text-[#1A1816]/60 mt-0.5 break-words font-medium">
                              {item.note}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* QUICK ADD CUSTOM ITEM FORM */}
      {isHost && categories.length > 0 && (
        <div className="glass-panel p-5 sm:p-6 border-[#C1121F]/20 bg-white/80 shadow-xs">
          <h3 className="text-sm font-bold text-[#1A1816] mb-3 flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#C1121F]" /> Add Custom Packing Item
          </h3>
          <form onSubmit={handleAddCustomItem} className="flex flex-col sm:flex-row gap-3">
            <select
              value={selectedCatIndex}
              onChange={(e) => setSelectedCatIndex(Number(e.target.value))}
              className="sm:w-56 cursor-pointer"
            >
              {categories.map((c, i) => (
                <option key={i} value={i}>
                  {c.categoryName}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder="e.g., Drone battery, Extra thermal socks, Kindle..."
              className="flex-1"
            />

            <button type="submit" className="btn-primary text-xs py-2 px-4 shrink-0 shadow-sm">
              <Plus className="w-3.5 h-3.5" /> Add to List
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
