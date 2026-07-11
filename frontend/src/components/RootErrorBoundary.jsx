import React from 'react';

/**
 * Temporary diagnostic + safety net at the very root. If anything in the app
 * throws during render, this shows the actual error ON SCREEN (instead of a
 * blank/black page) so failures are visible without DevTools.
 */
export default class RootErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error('[RootErrorBoundary]', error, info);
  }

  render() {
    if (this.state.error) {
      const { error } = this.state;
      return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100000,
            overflow: 'auto',
            padding: '40px',
            background: '#0b0b10',
            color: '#ff6b6b',
            font: '14px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace',
          }}
        >
          <h1 style={{ color: '#fff', fontSize: 20, marginBottom: 16 }}>
            App crashed — here is the error:
          </h1>
          <pre style={{ whiteSpace: 'pre-wrap', color: '#ff8888' }}>
            {String(error && (error.stack || error.message || error))}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}
