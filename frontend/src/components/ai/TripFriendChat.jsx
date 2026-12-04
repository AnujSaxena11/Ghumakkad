import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  X,
  Send,
  Sparkles,
  Loader2,
  Trash2,
  MessageSquare,
  User,
  Lightbulb
} from 'lucide-react';
import { api } from '../../services/aiApi';

export default function TripFriendChat({
  isOpen,
  onClose,
  currentTrip,
  currency
}) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: currentTrip?.destination
        ? `Hey! I'm your TripFriend AI. I see you're planning a trip to **${currentTrip.destination}**! Ask me anything about secret food spots, transit hacks, hidden photo angles, or packing questions.`
        : `Hey! I'm your personal TripFriend AI. How can I help you plan your upcoming adventure today? Ask for destination ideas, transit tips, or packing essentials!`
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const quickPrompts = currentTrip?.destination
    ? [
        `What are 3 secret food spots locals love in ${currentTrip.destination.split(',')[0]}?`,
        `How do I get from the airport to downtown cheaply?`,
        `Any cultural etiquette or tipping rules I should know?`,
        `What is the best scenic spot for sunset photography?`
      ]
    : [
        'Recommend 3 amazing budget destinations for couples in Asia',
        'What should I pack for a rainy mountain trip?',
        'How can I save money on European train travel?',
        'Top solo-travel safety tips for first-timers'
      ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSend = async (textToSend) => {
    const userMsg = textToSend || input;
    if (!userMsg.trim() || loading) return;

    const newMessages = [...messages, { role: 'user', content: userMsg.trim() }];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await api.chatWithAgent(
        newMessages.map((m) => ({ role: m.role, content: m.content })),
        currentTrip
          ? {
              destination: currentTrip.destination,
              origin: currentTrip.origin,
              durationDays: currentTrip.durationDays,
              budget: currentTrip.budget,
              currency: currentTrip.currency || currency,
              travelGroup: currentTrip.travelGroup,
              travelStyle: currentTrip.travelStyle
            }
          : null
      );

      if (res.reply) {
        setMessages([...newMessages, { role: 'assistant', content: res.reply }]);
      }
    } catch (err) {
      console.error('Chat error:', err);
      setMessages([
        ...newMessages,
        {
          role: 'assistant',
          content: 'Sorry, I hit a brief connection bump. Please try asking again!'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([
      {
        role: 'assistant',
        content: "Chat cleared! What's on your travel mind?"
      }
    ]);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[440px] bg-white/95 backdrop-blur-2xl border-l border-[#C1121F]/20 shadow-2xl flex flex-col animate-slideInRight">
      
      {/* Top Bar */}
      <div className="p-3.5 sm:p-4 border-b border-[#C1121F]/20 flex items-center justify-between bg-gradient-to-r from-[#FFFDF8] via-[#FAF2E3] to-[#FDF0D5]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#C1121F] via-[#9E1B32] to-[#780000] flex items-center justify-center text-white shadow-md shadow-[#C1121F]/25">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-brand font-extrabold text-sm text-[#1A1816]">
                TripFriend Co-pilot
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </div>
            <span className="text-[10px] text-[#C1121F] font-semibold">
              Travel AI Assistant
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={handleClear}
            className="p-1.5 text-gray-400 hover:text-[#C1121F] rounded-lg hover:bg-[#FAF2E3] transition-colors cursor-pointer"
            title="Clear Chat"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-[#C1121F] rounded-lg hover:bg-[#FAF2E3] transition-colors cursor-pointer"
            title="Close Drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Context Badge if destination is set */}
      {currentTrip?.destination && (
        <div className="px-4 py-2 bg-[#FAF2E3] border-b border-[#C1121F]/20 text-xs text-[#1A1816] font-medium flex items-center justify-between">
          <span className="break-words">Active Trip: <strong className="font-bold text-[#1A1816]">{currentTrip.destination}</strong></span>
          <span className="text-[10px] bg-white/80 px-1.5 py-0.5 rounded font-bold">{currentTrip.durationDays}d</span>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar bg-[#FAF2E3]/40">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex items-start gap-2.5 ${
              m.role === 'user' ? 'flex-row-reverse' : ''
            }`}
          >
            <div
              className={`w-7 h-7 rounded-xl shrink-0 flex items-center justify-center text-xs shadow-xs ${
                m.role === 'user'
                  ? 'bg-gradient-to-r from-[#C1121F] to-[#9E1B32] text-white'
                  : 'bg-[#C1121F]/10 text-[#C1121F] border border-[#C1121F]/30'
              }`}
            >
              {m.role === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
            </div>

            <div
              className={`p-3.5 rounded-2xl text-xs sm:text-[13px] leading-relaxed max-w-[85%] shadow-xs ${
                m.role === 'user'
                  ? 'bg-gradient-to-r from-[#C1121F] to-[#9E1B32] text-white rounded-tr-none'
                  : 'bg-white border border-[#C1121F]/20 text-[#1A1816] rounded-tl-none font-medium'
              }`}
            >
              <div className="whitespace-pre-wrap">{m.content}</div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-start gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-[#C1121F]/10 text-[#C1121F] flex items-center justify-center shrink-0 border border-[#C1121F]/30">
              <Bot className="w-3.5 h-3.5 animate-pulse" />
            </div>
            <div className="p-3 rounded-2xl bg-white border border-[#C1121F]/20 text-xs text-[#1A1816]/70 flex items-center gap-2 font-medium shadow-2xs">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C1121F]" />
              <span>Thinking of travel tips...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts Carousel */}
      <div className="px-3 sm:px-4 py-2 border-t border-[#C1121F]/15 bg-white/70">
        <div className="text-[10px] text-[#C1121F] font-bold uppercase tracking-wider mb-1 flex items-center gap-1">
          <Lightbulb className="w-3 h-3 text-amber-500" /> Suggestions
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {quickPrompts.map((qp, qIdx) => (
            <button
              key={qIdx}
              onClick={() => handleSend(qp)}
              disabled={loading}
              className="px-2.5 py-1 rounded-full bg-[#FAF2E3] hover:bg-[#C1121F]/10 border border-[#C1121F]/20 text-[11px] text-[#780000] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {qp}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 border-t border-[#C1121F]/20 bg-white"
      >
        <div className="relative flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask your Trip Friend..."
            disabled={loading}
            className="w-full pr-10 text-xs py-2.5 bg-[#FAF2E3]/60 border border-[#C1121F]/20 rounded-xl focus:border-[#C1121F] font-medium"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="absolute right-1.5 p-2 rounded-lg bg-gradient-to-r from-[#C1121F] to-[#9E1B32] hover:from-[#A30F1A] hover:to-[#780000] text-white disabled:opacity-40 transition-colors cursor-pointer shadow-xs"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
}
