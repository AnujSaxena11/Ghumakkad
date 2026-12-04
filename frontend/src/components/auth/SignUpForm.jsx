import React, { useState } from 'react'
import SocialLogin from './SocialLogin'

export default function SignUpForm({
  formData,
  handleChange,
  handleSubmit,
  loading,
  error,
  successMsg,
  showPassword,
  setShowPassword,
  onFlipToSignIn,
  onGoogleLogin,
}) {
  const [agreedTerms, setAgreedTerms] = useState(true)

  const isPasswordLongEnough = formData.password && formData.password.length >= 12

  return (
    <div className="w-full h-full flex flex-col justify-between py-1 sm:py-2">
      <div>
        {/* Top Minimal Brand Mark */}
        <div className="flex items-center gap-2 mb-3">
          <img src="/logo.png" alt="Ghumakkad" className="w-6 h-6 object-contain" />
          <span className="font-sans-premium font-bold text-xs tracking-[0.2em] text-[#29201E] uppercase">
            Ghumakkad
          </span>
        </div>

        {/* Heading & Subheading */}
        <div className="mb-4">
          <h1 className="text-3xl sm:text-[2.25rem] font-editorial font-bold text-[#29201E] tracking-tight leading-tight">
            Begin Your Journey
          </h1>
          <p className="text-xs sm:text-sm text-[#29201E]/65 mt-1 font-sans-premium">
            Create your account and explore the world.
          </p>
        </div>

        {/* Feedback Alerts */}
        {error && (
          <div className="mb-2.5 p-2 rounded-xl bg-[#8F1830]/10 border border-[#8F1830]/25 text-[#8F1830] text-xs font-medium flex items-center gap-2 font-sans-premium">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="mb-2.5 p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2 font-sans-premium">
            <span>✓</span>
            <span>{successMsg}</span>
          </div>
        )}

        {/* Form Fields */}
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <div>
            <label className="block text-xs font-semibold text-[#29201E]/85 mb-1 font-sans-premium">
              Full Name
            </label>
            <input
              type="text"
              name="name"
              required
              value={formData.name}
              onChange={handleChange}
              placeholder="Aarav Sharma"
              className="w-full px-4 py-2 rounded-xl bg-white/70 hover:bg-white focus:bg-white border border-[#EADBC8] focus:border-[#8F1830] focus:ring-2 focus:ring-[#8F1830]/15 text-[#29201E] placeholder:text-[#29201E]/35 text-xs sm:text-sm outline-none transition-all duration-200 font-sans-premium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#29201E]/85 mb-1 font-sans-premium">
              Email Address
            </label>
            <input
              type="email"
              name="email"
              required
              value={formData.email}
              onChange={handleChange}
              placeholder="wanderer@ghumakkad.com"
              className="w-full px-4 py-2 rounded-xl bg-white/70 hover:bg-white focus:bg-white border border-[#EADBC8] focus:border-[#8F1830] focus:ring-2 focus:ring-[#8F1830]/15 text-[#29201E] placeholder:text-[#29201E]/35 text-xs sm:text-sm outline-none transition-all duration-200 font-sans-premium"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-[#29201E]/85 mb-1 font-sans-premium">
                Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                required
                value={formData.password}
                onChange={handleChange}
                placeholder="Min 12 chars"
                className="w-full px-3.5 py-2 rounded-xl bg-white/70 hover:bg-white focus:bg-white border border-[#EADBC8] focus:border-[#8F1830] focus:ring-2 focus:ring-[#8F1830]/15 text-[#29201E] placeholder:text-[#29201E]/35 text-xs sm:text-sm outline-none transition-all duration-200 font-sans-premium"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#29201E]/85 mb-1 font-sans-premium">
                Confirm Password
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                name="cpassword"
                required
                value={formData.cpassword}
                onChange={handleChange}
                placeholder="Repeat password"
                className="w-full px-3.5 py-2 rounded-xl bg-white/70 hover:bg-white focus:bg-white border border-[#EADBC8] focus:border-[#8F1830] focus:ring-2 focus:ring-[#8F1830]/15 text-[#29201E] placeholder:text-[#29201E]/35 text-xs sm:text-sm outline-none transition-all duration-200 font-sans-premium"
              />
            </div>
          </div>

          {/* Password Meta: Toggle & Length Indicator */}
          <div className="flex items-center justify-between text-xs font-sans-premium pt-0.5">
            <button
              type="button"
              onClick={() => setShowPassword((p) => !p)}
              className="text-xs text-[#29201E]/60 hover:text-[#29201E] cursor-pointer"
            >
              {showPassword ? '🔒 Hide password' : '👁️ Show password'}
            </button>
            {formData.password && (
              <span
                className={`text-[11px] font-semibold ${
                  isPasswordLongEnough ? 'text-emerald-700' : 'text-[#8F1830]'
                }`}
              >
                {formData.password.length}/12 chars
              </span>
            )}
          </div>

          {/* Terms & Conditions Checkbox */}
          <div className="pt-0.5">
            <label className="flex items-start gap-2 cursor-pointer select-none text-[11px] font-sans-premium text-[#29201E]/70 leading-relaxed">
              <input
                type="checkbox"
                required
                checked={agreedTerms}
                onChange={(e) => setAgreedTerms(e.target.checked)}
                className="w-3.5 h-3.5 mt-0.5 rounded border-[#EADBC8] accent-[#8F1830] cursor-pointer shrink-0"
              />
              <span>
                I agree to the <span className="underline hover:text-[#8F1830]">Terms of Exploration</span> & <span className="underline hover:text-[#8F1830]">Privacy Policy</span>.
              </span>
            </label>
          </div>

          {/* Deep Crimson Create Account CTA Button */}
          <button
            type="submit"
            disabled={loading || !agreedTerms}
            className="w-full mt-1 py-3 px-6 rounded-full font-bold text-xs uppercase tracking-wider text-[#F7F0E6] shadow-[0_8px_20px_rgba(143,24,48,0.3)] hover:shadow-[0_12px_28px_rgba(143,24,48,0.45)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 font-sans-premium"
            style={{
              background: 'linear-gradient(135deg, #8F1830 0%, #641225 100%)',
            }}
          >
            <span>{loading ? 'Creating Explorer Pass...' : 'Create Account'}</span>
            <span className="text-sm">→</span>
          </button>
        </form>

        {/* Social Sign Up */}
        <SocialLogin onGoogleLogin={onGoogleLogin} loading={loading} mode="signup" />
      </div>

      {/* Bottom Switcher: Triggers Reverse 3D Flip */}
      <div className="pt-2 text-center text-xs text-[#29201E]/70 font-sans-premium">
        Already have an account?{' '}
        <button
          type="button"
          onClick={onFlipToSignIn}
          className="font-bold text-[#8F1830] hover:text-[#641225] hover:underline cursor-pointer transition-colors"
        >
          Sign In
        </button>
      </div>
    </div>
  )
}
