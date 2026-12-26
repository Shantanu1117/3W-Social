import { useState } from 'react';
import { EditProfileModal } from '../components/EditProfileModal';
import { LeftSidebar } from '../components/LeftSidebar';
import { MobileNav } from '../components/MobileNav';
import { Navbar } from '../components/Navbar';
import { RightSidebar } from '../components/RightSidebar';

export const MainLayout = ({
  children,
  onComposeClick = null,
  showRightSidebar = true,
  hideProfileCard = false,
  refreshSidebarTrigger = 0
}) => {
  const [editProfileOpen, setEditProfileOpen] = useState(false);

  return (
    <div className="app-shell">
      <Navbar onComposeClick={onComposeClick} />
      <main className="main-container">
        <div
          className="three-col-grid"
          style={showRightSidebar ? undefined : { gridTemplateColumns: '248px minmax(0, 1fr)' }}
        >
          <LeftSidebar onComposeClick={onComposeClick} />
          <div className="center-column">{children}</div>
          {showRightSidebar && (
            <RightSidebar
              onEditProfile={() => setEditProfileOpen(true)}
              refreshTrigger={refreshSidebarTrigger}
              hideProfileCard={hideProfileCard}
            />
          )}
        </div>
      </main>
      <MobileNav onComposeClick={onComposeClick} />
      {editProfileOpen && (
        <EditProfileModal onClose={() => setEditProfileOpen(false)} />
      )}
    </div>
  );
};
