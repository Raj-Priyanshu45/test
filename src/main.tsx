import { Component, type ReactNode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import App from './App';
import './style.css';
// Keep the server-rendered edition available if an interactive component fails.
const container = document.getElementById('root')!;
const staticEdition = container.innerHTML;
class EditionBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    document.documentElement.classList.remove(
      'edition-ready',
      'motion-active',
      'chapters-enhanced',
      'motion-pin',
      'native-chapters',
    );
    document.documentElement.classList.add('static-edition');
    delete document.documentElement.dataset.scene;
  }
  render() {
    return this.state.failed ? (
      <>
        <p className="noscript" role="status">
          Interactive controls are unavailable. The edition and technical dossier are available
          below.
        </p>
        <div dangerouslySetInnerHTML={{ __html: staticEdition }} />
      </>
    ) : (
      this.props.children
    );
  }
}
hydrateRoot(
  container,
  <EditionBoundary>
    <App />
  </EditionBoundary>,
);
