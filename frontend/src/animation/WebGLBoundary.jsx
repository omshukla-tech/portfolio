import React from 'react';

/**
 * Isolates the WebGL layer. If three.js fails to load, or a shader / WebGL
 * context errors on any device, this catches it and renders nothing — the page
 * keeps working on the CSS atmosphere base instead of going blank. A WebGL
 * problem must never take down the experience.
 */
export default class WebGLBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    // eslint-disable-next-line no-console
    console.warn('[AtmosphereLayer] WebGL disabled after error:', error);
  }

  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}
