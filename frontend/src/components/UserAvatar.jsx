import { useState } from 'react';
import { getAvatarColor, getInitials } from '../utils/formatters';

export const UserAvatar = ({ username, src = '', size = 'md' }) => {
  const [imageError, setImageError] = useState(false);
  const showImage = Boolean(src && !imageError);

  return (
    <span
      className={`avatar avatar-${size}`}
      style={showImage ? undefined : { backgroundColor: getAvatarColor(username) }}
      aria-label={username || 'User avatar'}
    >
      {showImage ? (
        <img
          src={src}
          alt={username}
          loading="lazy"
          onError={() => setImageError(true)}
        />
      ) : (
        getInitials(username)
      )}
    </span>
  );
};
