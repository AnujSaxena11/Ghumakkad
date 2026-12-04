import React from 'react'
import { AlertTriangle, RefreshCcw } from 'lucide-react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo)
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
    if (this.props.onReset) {
      this.props.onReset()
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 my-6 max-w-lg mx-auto bg-white/90 backdrop-blur-md rounded-3xl border border-[#C1121F]/25 shadow-xl text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#C1121F]/10 text-[#C1121F] flex items-center justify-center mx-auto text-2xl">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h3 className="font-brand font-black text-xl text-[#1A1816]">
            {this.props.title || 'Something went wrong rendering this component'}
          </h3>
          <p className="text-xs text-[#1A1816]/70 leading-relaxed">
            {this.state.error?.message || 'An unexpected rendering error occurred. Please try reloading.'}
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={this.handleReset}
              className="px-5 py-2.5 rounded-full bg-[#C1121F] hover:bg-[#9E1B32] text-[#FDF0D5] font-bold text-xs uppercase tracking-wider shadow-sm transition-all hover:scale-105 active:scale-95 cursor-pointer flex items-center gap-2"
            >
              <RefreshCcw className="w-3.5 h-3.5" />
              <span>Retry Component</span>
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
