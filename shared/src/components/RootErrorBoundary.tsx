import React, { Component, ErrorInfo, ReactNode } from 'react';
import { reportError } from '@shared/utils/monitoring';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

// Last line of defence: if any part of the page crashes, show a friendly screen (customers never see
// stack traces) and report the error to monitoring. Technical details are shown in local development only.
export class RootErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error, errorInfo: null };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application error:', error, errorInfo);
    reportError(error, { componentStack: errorInfo.componentStack || undefined });
    this.setState({ errorInfo });
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    const button: React.CSSProperties = {
      padding: '12px 20px', borderRadius: '12px', fontSize: '14px', fontWeight: 800, cursor: 'pointer', border: 'none'
    };
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F5F5F5', padding: '20px', fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}>
        <div role="alert" style={{ background: '#fff', borderRadius: '24px', padding: '32px', maxWidth: '480px', width: '100%', boxShadow: '0 20px 40px -16px rgba(0,0,0,0.18)', textAlign: 'center' }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: '#F9C935', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontWeight: 900, fontSize: 24 }}>M</div>
          <h1 style={{ fontSize: '22px', fontWeight: 900, color: '#000', margin: '0 0 8px' }}>Something went wrong</h1>
          <p style={{ fontSize: '14px', color: '#635E60', margin: '0 0 24px', lineHeight: 1.6 }}>
            Sorry - this page ran into a problem. Our team has been notified automatically.
            Reloading usually fixes it. Your bookings and account are safe.
          </p>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => window.location.reload()} style={{ ...button, background: '#F9C935', color: '#000' }}>Reload page</button>
            <button onClick={() => { window.location.href = '/'; }} style={{ ...button, background: '#F5F5F5', color: '#000', border: '1px solid #E7E6E6' }}>Go to home page</button>
          </div>
          {import.meta.env.DEV && (
            <details style={{ marginTop: 24, textAlign: 'left' }}>
              <summary style={{ cursor: 'pointer', fontSize: 12, fontWeight: 700, color: '#635E60' }}>Technical details (development only)</summary>
              <pre style={{ fontSize: 11, color: '#475569', whiteSpace: 'pre-wrap', wordBreak: 'break-word', background: '#f8fafc', padding: 12, borderRadius: 12, marginTop: 8 }}>
                {this.state.error?.toString()}
                {'\n'}
                {this.state.errorInfo?.componentStack || this.state.error?.stack}
              </pre>
            </details>
          )}
        </div>
      </div>
    );
  }
}
