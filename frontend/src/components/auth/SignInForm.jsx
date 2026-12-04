import React from 'react'
import SocialLogin from './SocialLogin'

export default function SignInForm({
  formData,
  handleChange,
  handleSubmit,
  loading,
  error,
  successMsg,
  showPassword,
  setShowPassword,
  rememberMe,
  setRememberMe,
  isForgotMode,
  setIsForgotMode,
  forgotStep,
  setForgotStep,
  onFlipToSignUp,
  onGoogleLogin,
}) {
  return (
    <div className="w-full h-full flex flex-col justify-between py-1 sm:py-2">
      <div>
        {/* Top Minimal Brand Mark */}
        <div className="flex items-center gap-2 mb-4">
          <img src="/logo.png" alt="Ghumakkad" className="w-6 h-6 object-contain" />
          <span className="font-sans-premium font-bold text-xs tracking-[0.2em] text-[#29201E] uppercase">
            Ghumakkad
          </span>
        </div>

        {/* Heading & Subheading */}
        <div className="mb-5">
          <h1 className="text-3xl sm:text-[2.25rem] font-editorial font-bold text-[#29201E] tracking-tight leading-tight">
            {isForgotMode
              ? forgotStep === 1
                ? 'Reset Access'
                : 'Enter Security OTP'
              : 'Welcome Back'}
          </h1>
          <p className="text-xs sm:text-sm text-[#29201E]/65 mt-1 font-sans-premium">
            {isForgotMode
              ? 'Receive a secure verification code to reset your pass.'
              : 'Your next adventure is just a step away.'}
          </p>
        </div>

        {/* Feedback Alerts */}
        {error && (
          <div className="mb-3.5 p-2.5 rounded-xl bg-[#8F1830]/10 border border-[#8F1830]/25 text-[#8F1830] text-xs font-medium flex items-center gap-2 font-sans-premium">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="mb-3.5 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2 font-sans-premium">
            <span>✓</span>
            <span>{successMsg}</span>
          </div>
        )}

        {/* Form Fields */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {(!isForgotMode || forgotStep === 1) && (
            <div>
              <label className="block text-xs font-semibold text-[#29201E]/85 mb-1.5 font-sans-premium">
                Email Address
              </label>
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="wanderer@ghumakkad.com"
                className="w-full px-4 py-2.5 sm:py-3 rounded-xl bg-white/70 hover:bg-white focus:bg-white border border-[#EADBC8] focus:border-[#8F1830] focus:ring-2 focus:ring-[#8F1830]/15 text-[#29201E] placeholder:text-[#29201E]/35 text-xs sm:text-sm outline-none transition-all duration-200 font-sans-premium"
              />
            </div>
          )}

          {!isForgotMode && (
            <div>
              <div className="flex items-center justify-between mb-1.5 font-sans-premium">
                <label className="text-xs font-semibold text-[#29201E]/85">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setIsForgotMode(true)
                    setForgotStep(1)
                  }}
                  className="text-xs font-medium text-[#8F1830] hover:text-[#641225] hover:underline cursor-pointer transition-colors"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••••••"
                  className="w-full px-4 pr-11 py-2.5 sm:py-3 rounded-xl bg-white/70 hover:bg-white focus:bg-white border border-[#EADBC8] focus:border-[#8F1830] focus:ring-2 focus:ring-[#8F1830]/15 text-[#29201E] placeholder:text-[#29201E]/35 text-xs sm:text-sm outline-none transition-all duration-200 font-sans-premium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#29201E]/40 hover:text-[#29201E] cursor-pointer text-sm transition-colors"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
            </div>
          )}

          {/* Forgot Password Step 2: OTP & New Passwords */}
          {isForgotMode && forgotStep === 2 && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#29201E]/85 mb-1.5 font-sans-premium">
                  6-Digit Verification Code
                </label>
                <input
                  type="text"
                  name="otp"
                  maxLength={6}
                  required
                  value={formData.otp}
                  onChange={handleChange}
                  placeholder="123456"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/80 focus:bg-white border border-[#EADBC8] focus:border-[#8F1830] text-[#29201E] placeholder:text-[#29201E]/35 text-sm tracking-widest text-center font-mono font-bold outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#29201E]/85 mb-1.5 font-sans-premium">
                  New Password (Min 12 chars)
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="newPassword"
                  required
                  value={formData.newPassword}
                  onChange={handleChange}
                  placeholder="Enter strong password"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/80 focus:bg-white border border-[#EADBC8] focus:border-[#8F1830] text-[#29201E] text-xs sm:text-sm outline-none transition-all font-sans-premium"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#29201E]/85 mb-1.5 font-sans-premium">
                  Confirm New Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="cnewPassword"
                  required
                  value={formData.cnewPassword}
                  onChange={handleChange}
                  placeholder="Repeat new password"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/80 focus:bg-white border border-[#EADBC8] focus:border-[#8F1830] text-[#29201E] text-xs sm:text-sm outline-none transition-all font-sans-premium"
                />
              </div>
            </>
          )}

          {/* Remember Me Checkbox */}
          {!isForgotMode && (
            <div className="flex items-center justify-between text-xs font-sans-premium pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer select-none text-[#29201E]/75 hover:text-[#29201E]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-[#EADBC8] accent-[#8F1830] cursor-pointer"
                />
                <span>Remember this device</span>
              </label>
            </div>
          )}

          {/* Deep Crimson Sign In CTA Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3.5 px-6 rounded-full font-bold text-xs uppercase tracking-wider text-[#F7F0E6] shadow-[0_8px_20px_rgba(143,24,48,0.3)] hover:shadow-[0_12px_28px_rgba(143,24,48,0.45)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 font-sans-premium"
            style={{
              background: 'linear-gradient(135deg, #8F1830 0%, #641225 100%)',
            }}
          >
            <span>
              {loading
                ? 'Authenticating...'
                : isForgotMode
                ? forgotStep === 1
                  ? 'Send Security Code'
                  : 'Update Password & Enter'
                : 'Sign In to Ghumakkad'}
            </span>
            <span className="text-sm">→</span>
          </button>

          {isForgotMode && (
            <div className="text-center pt-1 font-sans-premium">
              <button
                type="button"
                onClick={() => {
                  setIsForgotMode(false)
                  setForgotStep(1)
                }}
                className="text-xs font-semibold text-[#8F1830] hover:underline cursor-pointer"
              >
                ← Back to Regular Sign In
              </button>
            </div>
          )}
        </form>

        {/* Social Login */}
        {!isForgotMode && (
          <SocialLogin onGoogleLogin={onGoogleLogin} loading={loading} mode="signin" />
        )}
      </div>

      {/* Bottom Switcher: Triggers 3D Flip */}
      {!isForgotMode && (
        <div className="pt-3 text-center text-xs text-[#29201E]/70 font-sans-premium">
          Don't have an account?{' '}
          <button
            type="button"
            onClick={onFlipToSignUp}
            className="font-bold text-[#8F1830] hover:text-[#641225] hover:underline cursor-pointer transition-colors"
          >
            Sign Up
          </button>
        </div>
      )}
    </div>
  )
}
