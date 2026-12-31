import React from 'react';
import { getInitialLanguage } from '../utils/i18n';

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

  private getFriendlyErrorCopy(): { title: string; detail: string; reload: string } {
    const isVn = typeof window !== 'undefined' && getInitialLanguage() === 'vn';
    const raw = this.state.message;
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed && typeof parsed.error === 'string') {
        const lower = parsed.error.toLowerCase();
        if (lower.includes('permission') || lower.includes('insufficient')) {
          return isVn
            ? {
                title: 'Hạn chế truy cập dữ liệu',
                detail:
                  'Không có quyền truy cập Firestore khi đồng bộ danh bạ. Vui lòng tải lại hoặc đăng nhập bằng tài khoản Google đã xác thực.',
                reload: 'Tải lại cẩm nang'
              }
            : {
                title: 'Database access restricted',
                detail:
                  'Firestore permission was denied while syncing directory data. Please refresh or sign in with a verified Google account.',
                reload: 'Reload food guide'
              };
        }
        return {
          title: isVn ? 'Kết nối bị gián đoạn' : 'Connection interrupted',
          detail: parsed.error,
          reload: isVn ? 'Tải lại cẩm nang' : 'Reload food guide'
        };
      }
    } catch {
      // Non-JSON error message
    }
    return isVn
      ? {
          title: 'Đã xảy ra lỗi',
          detail: 'Vui lòng tải lại trang để khôi phục cẩm nang ẩm thực Hoàn Kiếm.',
          reload: 'Tải lại cẩm nang'
        }
      : {
          title: 'Something went wrong',
          detail: 'Please reload the page to restore the Hoàn Kiếm food guide.',
          reload: 'Reload food guide'
        };
  }

  override render() {
    if (this.state.hasError) {
      const { title, detail, reload } = this.getFriendlyErrorCopy();
      return (
        <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-subtle)] p-6 sm:p-8 shadow-layered-md text-left flex flex-col items-start gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[var(--danger-soft-bg)] border border-[var(--danger-soft-border)] text-[var(--danger-soft-ink)] flex items-center justify-center">
              <span aria-hidden="true" className="material-symbols-outlined text-[22px]">
                error_outline
              </span>
            </div>
            <h1 className="font-bold text-xl text-[var(--ink-primary)] leading-[1.1]">{title}</h1>
            <p className="text-sm font-normal text-[var(--ink-body)] leading-relaxed">{detail}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rl-btn-md mt-1 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-medium cursor-pointer transition-colors shadow-layered-sm"
            >
              {reload}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
