import { Link } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';

export const NotFoundPage = () => (
  <MainLayout>
    <section className="not-found-card">
      <div className="not-found-code">404</div>
      <h2>Page not found</h2>
      <p className="empty-state-desc">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link to="/" className="btn btn-primary btn-sm">
        Back to feed
      </Link>
    </section>
  </MainLayout>
);
