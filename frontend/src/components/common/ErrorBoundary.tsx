import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('UI ErrorBoundary caught an error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 max-w-xl mx-auto my-12 rp-surface-elevated space-y-4">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C63636]/10 text-[#C63636] font-mono text-[10px] font-semibold uppercase tracking-wider">
            System Render Exception
          </span>
          <h2 className="text-2xl font-display font-semibold text-[#16181D]">
            Console View Encountered an Unexpected Error
          </h2>
          <p className="text-sm text-[#5A5E67] leading-relaxed">
            {this.state.message}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/dashboard';
              }}
              className="rp-pill-primary px-5 py-2.5 text-xs font-semibold cursor-pointer"
            >
              Return to Console
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rp-pill-secondary px-5 py-2.5 text-xs font-semibold cursor-pointer"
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
