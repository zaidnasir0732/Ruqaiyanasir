import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-dark-surface text-dark-on-surface flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-lg bg-dark-surface-container border border-dark-outline-variant p-8 flex flex-col gap-4">
            <h1 className="font-headline text-headline-md text-dark-primary">
              Something went wrong
            </h1>
            <p className="text-body-md text-dark-on-surface-variant">
              We encountered an error while communicating with Ruqaiya Kitchen services. Please reload to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="self-start px-5 py-2.5 rounded-md bg-dark-primary text-dark-on-primary text-label-lg hover:opacity-90 transition"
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
