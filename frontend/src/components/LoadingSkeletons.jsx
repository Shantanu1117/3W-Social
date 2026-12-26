export const PostSkeleton = ({ withMedia = false }) => (
  <article className="card skeleton-card" aria-hidden="true">
    <div className="skeleton-header">
      <div className="skeleton skeleton-avatar" />
      <div className="skeleton-lines">
        <div className="skeleton skeleton-line skeleton-line-short" />
        <div className="skeleton skeleton-line" style={{ width: '22%' }} />
      </div>
    </div>
    <div className="skeleton-lines">
      <div className="skeleton skeleton-line skeleton-line-full" />
      <div className="skeleton skeleton-line skeleton-line-mid" />
    </div>
    {withMedia && <div className="skeleton skeleton-media" />}
  </article>
);

export const FeedSkeleton = () => (
  <>
    <PostSkeleton withMedia />
    <PostSkeleton />
    <PostSkeleton withMedia />
  </>
);
