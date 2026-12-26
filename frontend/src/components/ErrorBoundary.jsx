import { Component } from 'react';
import { AlertTriangle } from 'lucide-react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    return undefined;
  }

  handleReload = () => {
    this.setState({ hasError: false });
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="main-container">
          <section className="not-found-card">
            <span className="empty-state-icon">
              <AlertTriangle size={26} />
            </span>
            <h2>Something went wrong</h2>
            <p className="empty-state-desc">
              An unexpected display error occurred. Reload to return to the feed.
            </p>
            <button type="button" className="btn btn-primary" onClick={this.handleReload}>
              Return to Feed
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
