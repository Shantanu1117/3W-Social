import { Heart, Image, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

export const AuthBrandPanel = () => (
  <aside className="auth-brand-panel">
    <Link to="/" className="auth-brand-logo">
      <BrandLogo size={36} />
      <span className="auth-brand-logo-text">3W Social</span>
    </Link>

    <div className="auth-brand-content">
      <h1 className="auth-hero-title">Share what matters, connect without the noise.</h1>
      <p className="auth-hero-subtitle">
        A calm, modern community feed built for real conversations, thoughtful updates, and visual storytelling.
      </p>

      <div className="auth-highlights">
        <div className="auth-highlight">
          <span className="auth-highlight-icon">
            <Image size={17} />
          </span>
          <span>Publish text notes, crisp photos, or both together.</span>
        </div>
        <div className="auth-highlight">
          <span className="auth-highlight-icon">
            <Heart size={17} />
          </span>
          <span>React in real time with instant, reliable feedback.</span>
        </div>
        <div className="auth-highlight">
          <span className="auth-highlight-icon">
            <MessageCircle size={17} />
          </span>
          <span>Keep discussions clear and organized right under every post.</span>
        </div>
      </div>
    </div>

    <p className="auth-brand-footer">3W Social — Community Platform</p>
  </aside>
);
