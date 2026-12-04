import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Save,
  MapPin,
  Clock,
  DollarSign,
  Calendar,
  Sparkles,
  ChevronDown,
  ChevronUp,
  FileText,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

export default function ManualTripBuilder({
  currentTrip,
  currency,
  onSaveTrip,
  onTripUpdated
}) {
  // State for trip parameters
  const [destination, setDestination] = useState(currentTrip?.destination || '');
  const [origin, setOrigin] = useState(currentTrip?.origin || 'My City');
  const [title, setTitle] = useState(
    currentTrip?.title || (currentTrip?.destination ? `Trip to ${currentTrip.destination}` : 'My Custom Journey')
  );
  const [budget, setBudget] = useState(currentTrip?.budget || 1200);
  const [durationDays, setDurationDays] = useState(currentTrip?.durationDays || 3);
  const [travelStyle, setTravelStyle] = useState(currentTrip?.travelStyle || 'Custom Explorer');
  const [notes, setNotes] = useState(currentTrip?.notes || '');

  // Extract days from existing itinerary or initialize default days
  const existingDays =
    currentTrip?.itinerary?.options?.[0]?.days ||
    currentTrip?.itinerary?.days ||
    [];

  const [days, setDays] = useState(
    existingDays.length > 0
      ? JSON.parse(JSON.stringify(existingDays))
      : [
          {
            dayNumber: 1,
            title: 'Arrival & Neighborhood Discovery',
            theme: 'Exploring central sights',
            estimatedDailyCost: 80,
            slots: [
              {
                period: 'Morning',
                timeRange: '09:00 AM - 12:00 PM',
                activity: 'Arrival & Cafe Breakfast',
                location: 'Downtown Center',
                duration: '3 hrs',
                estimatedCost: 20,
                description: 'Check into hotel and grab coffee at a scenic square.',
                insiderTip: 'Pick up transit cards at the station.',
                diningSuggestion: 'Local bakery'
              }
            ]
          }
        ]
  );

  const [activeDayIdx, setActiveDayIdx] = useState(0);
  const [statusMsg, setStatusMsg] = useState(null);

  // Add new day
  const handleAddDay = () => {
    const newDayNumber = days.length + 1;
    const newDay = {
      dayNumber: newDayNumber,
      title: `Day ${newDayNumber} Adventure`,
      theme: 'Exploration and leisure',
      estimatedDailyCost: 100,
      slots: [
        {
          period: 'Morning',
          timeRange: '09:30 AM - 12:30 PM',
          activity: 'Morning Sightseeing',
          location: destination || 'City Center',
          duration: '3 hrs',
          estimatedCost: 15,
          description: 'Explore monuments, parks, or iconic vistas.',
          insiderTip: 'Arrive early to beat any queues.',
          diningSuggestion: 'Local bistro'
        }
      ]
    };
    setDays([...days, newDay]);
    setDurationDays(days.length + 1);
    setActiveDayIdx(days.length);
  };

  // Remove a day
  const handleRemoveDay = (index) => {
    if (days.length <= 1) {
      alert('A trip must have at least 1 day.');
      return;
    }
    const updated = days
      .filter((_, idx) => idx !== index)
      .map((d, idx) => ({ ...d, dayNumber: idx + 1 }));
    setDays(updated);
    setDurationDays(updated.length);
    setActiveDayIdx(Math.max(0, index - 1));
  };

  // Add a slot to active day
  const handleAddSlot = (dayIndex) => {
    const updatedDays = [...days];
    const currentSlots = updatedDays[dayIndex].slots || [];
    const periods = ['Morning', 'Afternoon', 'Evening', 'Night'];
    const nextPeriod = periods[currentSlots.length % periods.length];

    currentSlots.push({
      period: nextPeriod,
      timeRange: '02:00 PM - 05:00 PM',
      activity: 'New Activity',
      location: destination || 'City Center',
      duration: '2 hrs',
      estimatedCost: 25,
      description: 'Describe what you plan to do here...',
      insiderTip: 'Local recommendation',
      diningSuggestion: 'Recommended cafe or eatery'
    });

    updatedDays[dayIndex].slots = currentSlots;
    setDays(updatedDays);
  };

  // Remove a slot
  const handleRemoveSlot = (dayIndex, slotIndex) => {
    const updatedDays = [...days];
    updatedDays[dayIndex].slots = updatedDays[dayIndex].slots.filter(
      (_, sIdx) => sIdx !== slotIndex
    );
    setDays(updatedDays);
  };

  // Update a slot field
  const handleUpdateSlot = (dayIndex, slotIndex, field, value) => {
    const updatedDays = [...days];
    updatedDays[dayIndex].slots[slotIndex][field] = value;
    setDays(updatedDays);
  };

  // Save the custom trip
  const handleSave = () => {
    if (!destination.trim()) {
      setStatusMsg({ type: 'error', text: 'Please specify a Destination.' });
      return;
    }

    const compiledTrip = {
      id: currentTrip?.id || `trip_${Date.now()}`,
      title: title || `Trip to ${destination}`,
      destination: destination.trim(),
      origin: origin.trim(),
      budget: Number(budget) || 1000,
      currency: currency || 'USD',
      durationDays: days.length,
      travelStyle,
      notes,
      updatedAt: new Date().toISOString(),
      itinerary: {
        destination,
        overview: `Custom-tailored ${days.length}-day trip to ${destination}.`,
        options: [
          {
            id: 'option-custom',
            title: title || 'Custom Master Plan',
            theme: 'Handcrafted itinerary',
            pace: 'Custom',
            days
          }
        ]
      }
    };

    if (onTripUpdated) onTripUpdated(compiledTrip);
    if (onSaveTrip) onSaveTrip(compiledTrip);

    setStatusMsg({
      type: 'success',
      text: 'Custom trip plan successfully updated and saved!'
    });
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const activeDay = days[activeDayIdx] || days[0];

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Header Banner */}
      <div className="glass-panel p-5 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[#C1121F]/20 bg-gradient-to-br from-[#FFFFFF] via-[#FAF2E3]/90 to-[#FDF0D5]/80 shadow-lg">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C1121F]/10 border border-[#C1121F]/30 text-[#C1121F] text-xs font-bold uppercase tracking-wider mb-2 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-[#C1121F]" /> Manual Trip Builder
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1A1816] tracking-tight">
            Design Your Trip Manually
          </h1>
          <p className="text-sm text-[#1A1816]/70 font-medium max-w-xl">
            Add days, write custom activities, allocate budgets, and structure time slots exactly the way you love to travel.
          </p>
        </div>

        <button
          onClick={handleSave}
          className="btn-primary text-sm py-2.5 sm:py-3 px-5 sm:px-6 shadow-lg self-start sm:self-auto cursor-pointer"
        >
          <Save className="w-4 h-4" /> Save Custom Trip
        </button>
      </div>

      {statusMsg && (
        <div
          className={`p-4 rounded-2xl border flex items-center gap-3 text-sm shadow-xs ${
            statusMsg.type === 'error'
              ? 'bg-rose-50 border-rose-300 text-rose-800'
              : 'bg-emerald-50 border-emerald-300 text-emerald-800'
          }`}
        >
          {statusMsg.type === 'error' ? (
            <AlertCircle className="w-5 h-5 shrink-0" />
          ) : (
            <CheckCircle className="w-5 h-5 shrink-0" />
          )}
          <span className="font-semibold">{statusMsg.text}</span>
        </div>
      )}

      {/* Trip Meta Configuration Grid */}
      <div className="glass-panel p-5 sm:p-7 space-y-4 border-[#C1121F]/20 bg-white/80">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#C1121F]">
          Trip Core Information
        </h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-bold text-[#1A1816]/85 block mb-1.5">
              Trip Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Summer in Barcelona"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#1A1816]/85 block mb-1.5">
              Destination City / Region *
            </label>
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="e.g., Kyoto, Japan"
              required
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#1A1816]/85 block mb-1.5">
              Starting From (Origin)
            </label>
            <input
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="e.g., Tokyo, Japan"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div>
            <label className="text-xs font-bold text-[#1A1816]/85 block mb-1.5">
              Target Budget ({currency})
            </label>
            <input
              type="number"
              min="50"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#1A1816]/85 block mb-1.5">
              Travel Style
            </label>
            <select
              value={travelStyle}
              onChange={(e) => setTravelStyle(e.target.value)}
              className="cursor-pointer"
            >
              <option value="Balanced Explorer">Balanced Explorer</option>
              <option value="Thrill & Outdoor Adventure">Thrill & Outdoor Adventure</option>
              <option value="Budget Backpacker">Budget Backpacker</option>
              <option value="Luxury & Relax">Luxury & Relax</option>
              <option value="Foodie & Cultural">Foodie & Cultural</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-[#1A1816]/85 block mb-1.5">
              Total Days Count
            </label>
            <div className="h-[46px] px-4 rounded-xl bg-[#FAF2E3]/70 border border-[#C1121F]/20 flex items-center justify-between text-sm font-bold text-[#1A1816]">
              <span>{days.length} Days</span>
              <button
                type="button"
                onClick={handleAddDay}
                className="text-xs text-[#C1121F] hover:text-[#C1121F] font-extrabold cursor-pointer"
              >
                + Add Day
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Days Tabs Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[#C1121F]/20/50 no-scrollbar">
        {days.map((day, idx) => (
          <div key={idx} className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setActiveDayIdx(idx)}
              className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeDayIdx === idx
                  ? 'bg-gradient-to-r from-[#C1121F] to-[#9E1B32] text-white shadow-md shadow-pink-500/25'
                  : 'bg-white/80 border border-[#C1121F]/15 text-[#1A1816]/85 hover:bg-[#FAF2E3] hover:text-[#C1121F]'
              }`}
            >
              Day {day.dayNumber || idx + 1}
            </button>
            {days.length > 1 && (
              <button
                type="button"
                onClick={() => handleRemoveDay(idx)}
                className="ml-1 text-gray-400 hover:text-rose-600 p-1 rounded-md cursor-pointer font-bold"
                title="Remove this day"
              >
                ×
              </button>
            )}
          </div>
        ))}

        <button
          type="button"
          onClick={handleAddDay}
          className="px-3.5 py-2 rounded-xl text-xs font-bold border border-dashed border-[#C1121F]/50 text-[#C1121F] hover:bg-[#FAF2E3] transition-all flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Day
        </button>
      </div>

      {/* Active Day Activity Slots Editor */}
      {activeDay && (
        <div className="glass-panel p-5 sm:p-7 space-y-6 border-[#C1121F]/20 bg-white/85">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1A1816]/10 pb-4">
            <div className="space-y-1 flex-1">
              <input
                type="text"
                value={activeDay.title || ''}
                onChange={(e) => {
                  const updated = [...days];
                  updated[activeDayIdx].title = e.target.value;
                  setDays(updated);
                }}
                placeholder="Day Theme / Title (e.g., Old Town & Waterfront)"
                className="text-lg sm:text-xl font-bold bg-transparent border-none p-0 focus:ring-0 text-[#1A1816] placeholder-gray-400 shadow-none"
              />
              <input
                type="text"
                value={activeDay.theme || ''}
                onChange={(e) => {
                  const updated = [...days];
                  updated[activeDayIdx].theme = e.target.value;
                  setDays(updated);
                }}
                placeholder="Short focus summary..."
                className="text-xs text-[#1A1816]/60 bg-transparent border-none p-0 focus:ring-0 placeholder-gray-400 shadow-none font-medium"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleAddSlot(activeDayIdx)}
                className="btn-primary text-xs py-2 px-3.5 shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" /> Add Activity Slot
              </button>
            </div>
          </div>

          {/* Slots List */}
          <div className="space-y-4">
            {(activeDay.slots || []).length === 0 ? (
              <div className="p-8 text-center text-sm text-[#1A1816]/60 font-medium border border-dashed border-[#C1121F]/20 rounded-2xl bg-[#FAF2E3]/30">
                No activities yet for this day. Click "+ Add Activity Slot" above!
              </div>
            ) : (
              (activeDay.slots || []).map((slot, sIdx) => (
                <div
                  key={sIdx}
                  className="p-4 sm:p-5 rounded-2xl bg-[#FAF2E3]/40 border border-[#C1121F]/20 space-y-4 hover:border-[#C1121F]/30 transition-all shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={slot.period || 'Morning'}
                        onChange={(e) =>
                          handleUpdateSlot(activeDayIdx, sIdx, 'period', e.target.value)
                        }
                        className="w-auto py-1 px-2.5 text-xs font-bold text-[#C1121F] bg-[#C1121F]/10 border border-[#C1121F]/30 rounded-lg cursor-pointer"
                      >
                        <option value="Morning">Morning</option>
                        <option value="Afternoon">Afternoon</option>
                        <option value="Evening">Evening</option>
                        <option value="Night">Night</option>
                      </select>

                      <input
                        type="text"
                        value={slot.timeRange || ''}
                        onChange={(e) =>
                          handleUpdateSlot(activeDayIdx, sIdx, 'timeRange', e.target.value)
                        }
                        placeholder="09:00 AM - 12:00 PM"
                        className="w-36 sm:w-44 py-1 px-2 text-xs font-semibold"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(activeDayIdx, sIdx)}
                      className="text-gray-400 hover:text-rose-600 p-1.5 transition-colors cursor-pointer"
                      title="Delete activity"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="text-[10px] font-bold text-[#1A1816]/60 uppercase block mb-1">
                        Activity Name
                      </label>
                      <input
                        type="text"
                        value={slot.activity || ''}
                        onChange={(e) =>
                          handleUpdateSlot(activeDayIdx, sIdx, 'activity', e.target.value)
                        }
                        placeholder="e.g., Visit Historic Cathedral & Viewpoint"
                        className="font-medium"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-[#1A1816]/60 uppercase block mb-1">
                        Location / Neighborhood
                      </label>
                      <input
                        type="text"
                        value={slot.location || ''}
                        onChange={(e) =>
                          handleUpdateSlot(activeDayIdx, sIdx, 'location', e.target.value)
                        }
                        placeholder="e.g., Old Quarter"
                        className="font-medium"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-[#1A1816]/60 uppercase block mb-1">
                        Duration (e.g. 2.5 hrs)
                      </label>
                      <input
                        type="text"
                        value={slot.duration || ''}
                        onChange={(e) =>
                          handleUpdateSlot(activeDayIdx, sIdx, 'duration', e.target.value)
                        }
                        placeholder="2 hrs"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-[#1A1816]/60 uppercase block mb-1">
                        Estimated Cost ({currency})
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={slot.estimatedCost || 0}
                        onChange={(e) =>
                          handleUpdateSlot(activeDayIdx, sIdx, 'estimatedCost', Number(e.target.value))
                        }
                        className="font-bold text-emerald-700"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-[#1A1816]/60 uppercase block mb-1">
                      Activity Description & Notes
                    </label>
                    <textarea
                      rows={2}
                      value={slot.description || ''}
                      onChange={(e) =>
                        handleUpdateSlot(activeDayIdx, sIdx, 'description', e.target.value)
                      }
                      placeholder="What are the details, ticket links, or walking directions?"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-amber-700 uppercase block mb-1">
                        💡 Insider Secret Tip
                      </label>
                      <input
                        type="text"
                        value={slot.insiderTip || ''}
                        onChange={(e) =>
                          handleUpdateSlot(activeDayIdx, sIdx, 'insiderTip', e.target.value)
                        }
                        placeholder="e.g., Free entrance after 4 PM"
                        className="text-amber-900 bg-amber-50/50 border-amber-200"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-rose-700 uppercase block mb-1">
                        🍽️ Food & Dining Nearby
                      </label>
                      <input
                        type="text"
                        value={slot.diningSuggestion || ''}
                        onChange={(e) =>
                          handleUpdateSlot(activeDayIdx, sIdx, 'diningSuggestion', e.target.value)
                        }
                        placeholder="e.g., Authentic noodle bar around the corner"
                        className="text-rose-900 bg-rose-50/50 border-rose-200"
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Travel Journal / Notes */}
      <div className="glass-panel p-5 sm:p-7 space-y-3 border-[#C1121F]/20 bg-white/80">
        <div className="flex items-center gap-2 text-[#1A1816] font-bold text-base">
          <FileText className="w-4 h-4 text-[#C1121F]" />
          <span>Trip Notes, Booking References & Reminders</span>
        </div>
        <textarea
          rows={4}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Jot down hotel confirmation numbers, flight codes, packing reminders, or local phrases to learn..."
          className="w-full"
        />
        <div className="flex justify-end pt-2">
          <button onClick={handleSave} className="btn-primary text-xs py-2.5 px-5 shadow-md">
            <Save className="w-3.5 h-3.5" /> Save All Trip Changes
          </button>
        </div>
      </div>
    </div>
  );
}
