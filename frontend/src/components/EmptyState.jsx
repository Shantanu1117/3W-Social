import { MessageSquarePlus } from 'lucide-react';

export const EmptyState = ({ icon = null, title, description, action = null }) => (
  <div className="card empty-state">
    <span className="empty-state-icon">{icon || <MessageSquarePlus size={26} />}</span>
    <h3 className="empty-state-title">{title}</h3>
    <p className="empty-state-desc">{description}</p>
    {action}
  </div>
);
