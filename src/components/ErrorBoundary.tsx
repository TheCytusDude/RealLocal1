import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected application error.'
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  private getFriendlyErrorCopy(): { title: string; detail: string } {
    const raw = this.state.message;
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed && typeof parsed.error === 'string') {
        const lower = parsed.error.toLowerCase();
        if (lower.includes('permission') || lower.includes('insufficient')) {
          return {
            title: 'Database Access Restricted',
            detail:
              'Firestore permission was denied while syncing directory data. Please refresh or sign in with a verified Google account.'
          };
        }
        return {
          title: 'Connection Interrupted',
          detail: parsed.error
        };
      }
    } catch {
      // Non-JSON error message
    }
    return {
      title: 'Something went wrong',
      detail: 'Please reload the page to restore the Hoàn Kiếm directory.'
    };
  }

  override render() {
    if (this.state.hasError) {
      const { title, detail } = this.getFriendlyErrorCopy();
      return (
        <div className="min-h-dvh bg-[#f8faf9] text-[#141a17] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-[#dde5e0] p-6 sm:p-8 shadow-md text-center flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-[#ffdad6] text-[#ba1a1a] flex items-center justify-center">
              <span aria-hidden="true" className="material-symbols-outlined text-[24px]">
                error_outline
              </span>
            </div>
            <h1 className="font-extrabold text-xl text-[#141a17]">{title}</h1>
            <p className="text-sm text-[#3d4a41] leading-relaxed">{detail}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#007a4b] hover:bg-[#006d43] text-white font-bold text-sm cursor-pointer transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
