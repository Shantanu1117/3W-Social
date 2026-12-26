import { useEffect, useRef, useState } from 'react';
import { ImageOff, X } from 'lucide-react';

export const PostImage = ({ src, alt }) => {
  const imgRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setLightboxOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  if (!src) return null;

  if (failed) {
    return (
      <div className="post-media">
        <div className="post-media-fallback">
          <ImageOff size={24} />
          <span>Image could not be loaded</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={`post-media ${loaded ? '' : 'skeleton'}`}>
        <button
          type="button"
          className="post-media-btn"
          onClick={() => setLightboxOpen(true)}
          aria-label="Open full-size image"
        >
          <img
            ref={imgRef}
            src={src}
            alt={alt}
            decoding="async"
            className="post-media-img"
            style={{
              opacity: loaded ? 1 : 0,
              minHeight: loaded ? undefined : '220px'
            }}
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
          />
        </button>
      </div>

      {lightboxOpen && (
        <div
          className="lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close image preview"
          >
            <X size={20} />
          </button>
          <img
            src={src}
            alt={alt}
            className="lightbox-image"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </>
  );
};
