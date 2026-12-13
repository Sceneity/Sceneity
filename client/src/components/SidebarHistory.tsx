import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { ListTodo, MessageSquare } from 'lucide-react';
import { FiEdit2, FiTrash2, FiAlertTriangle } from 'react-icons/fi';
import Modal from './common/Modal/Modal';
import { ItemMenu, MenuItem } from './ItemMenu';
import './SidebarHistory.css';

export default function SidebarHistory({
  history = [],
  currentSessionId,
  onLoadSession,
  onProfileClick,
  onDeleteChat,
  onRenameChat,
  onClose,
  isCollapsed = false,
}: any) {
  const navigate = useNavigate();

  // Popover state & pin state
  const [showPopover, setShowPopover] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const triggerRef = useRef<any>(null);
  const popoverTimeoutRef = useRef<any>(null);

  // Active dropdown action menu
  const [activeMenuId, setActiveMenuId] = useState<any>(null);

  // Rename modal states
  const [isRenameModalOpen, setIsRenameModalOpen] = useState(false);
  const [targetChat, setTargetChat] = useState<any>(null);
  const [renameValue, setRenameValue] = useState('');

  // Delete modal states
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [chatToDelete, setChatToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Filter & sort history securely
  const filteredHistory = useMemo(() => {
    return [...(history || [])]
      .filter(s => s && s.id && !s.projectId && !s.project_id && (s.messages ? s.messages.length > 0 : true))
      .sort((a, b) => {
        const timeB = new Date(b.updatedAt || b.updated_at || b.createdAt || b.created_at || 0).getTime();
        const timeA = new Date(a.updatedAt || a.updated_at || a.createdAt || a.created_at || 0).getTime();
        return timeB - timeA;
      });
  }, [history]);

  // Hover handlers with smooth bridge timing
  const handleMouseEnter = () => {
    if (popoverTimeoutRef.current) {
      clearTimeout(popoverTimeoutRef.current);
      popoverTimeoutRef.current = null;
    }
    setShowPopover(true);
  };

  const handleMouseLeave = () => {
    if (isPinned) return; // Keep open if pinned by user click
    if (popoverTimeoutRef.current) clearTimeout(popoverTimeoutRef.current);
    popoverTimeoutRef.current = setTimeout(() => {
      // Don't auto-close popover while modal or dropdown menu is open
      if (!isPinned && !activeMenuId && !isRenameModalOpen && !isDeleteModalOpen) {
        setShowPopover(false);
      }
    }, 280);
  };

  // Close popover when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e: any) => {
      if (
        (showPopover || isPinned) &&
        !triggerRef.current?.contains(e.target) &&
        !e.target.closest('.sidebar-history-popover') &&
        !e.target.closest('.item-menu-portal') &&
        !e.target.closest('.modal-overlay') &&
        !e.target.closest('.delete-dialog-overlay')
      ) {
        setShowPopover(false);
        setIsPinned(false);
        setActiveMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showPopover, isPinned]);

  // Close menus when clicking anywhere outside of an action menu
  useEffect(() => {
    const handleMenuOutside = (e: any) => {
      if (!e.target.closest('.popover-chat-actions') && !e.target.closest('.item-menu-portal')) {
        setActiveMenuId(null);
      }
    };
    document.addEventListener('click', handleMenuOutside);
    return () => document.removeEventListener('click', handleMenuOutside);
  }, []);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (popoverTimeoutRef.current) {
        clearTimeout(popoverTimeoutRef.current);
      }
    };
  }, []);

  // Simple, robust popover positioning directly aligned to trigger button
  const getPopoverStyle = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;

    if (!rect) {
      return {
        left: 230,
        top: 60,
        maxHeight: '480px',
      };
    }

    // Horizontal: directly next to sidebar button
    let left = rect.right + 8;
    if (left + 300 > vw - 12) {
      left = Math.max(12, vw - 312);
    }

    // Vertical: simple alignment with button top
    const spaceBelow = vh - rect.top - 16;
    const popoverMaxHeight = Math.min(500, Math.max(260, spaceBelow));

    const top = rect.top;
    let bottom: number | 'auto' = 'auto';
    let topNum: number | 'auto' = top;

    // If button is near bottom of viewport, anchor bottom to button bottom
    if (spaceBelow < 200 && rect.bottom > 250) {
      topNum = 'auto';
      bottom = Math.max(16, vh - rect.bottom);
    } else if (top + popoverMaxHeight > vh - 16) {
      topNum = Math.max(16, vh - popoverMaxHeight - 16);
    }

    const style: React.CSSProperties = {
      left: Math.round(left),
      maxHeight: `${popoverMaxHeight}px`,
    };

    if (topNum !== 'auto') {
      style.top = Math.round(topNum);
    }
    if (bottom !== 'auto') {
      style.bottom = Math.round(bottom);
    }

    return style;
  };

  // Action handlers
  const openRenameModal = (chat: any) => {
    setTargetChat(chat);
    setRenameValue(chat.title || 'Chat');
    setIsRenameModalOpen(true);
    setActiveMenuId(null);
  };

  const handleRenameSubmit = () => {
    if (targetChat && renameValue.trim()) {
      onRenameChat?.(targetChat.id, renameValue.trim());
      setIsRenameModalOpen(false);
      setTargetChat(null);
    }
  };

  const openDeleteModal = (chat: any) => {
    setChatToDelete(chat);
    setIsDeleteModalOpen(true);
    setActiveMenuId(null);
  };

  const handleDeleteConfirm = async () => {
    if (!chatToDelete) return;
    setIsDeleting(true);
    try {
      await onDeleteChat?.(chatToDelete.id);
      setIsDeleteModalOpen(false);
      setChatToDelete(null);
    } catch (err) {
      console.error('Delete chat error:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteCancel = () => {
    setIsDeleteModalOpen(false);
    setChatToDelete(null);
  };

  return (
    <div
      className="sidebar-history-container"
      ref={triggerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        className={`history-trigger-btn ${showPopover || isPinned ? 'popover-open' : ''} ${filteredHistory.some(s => s.id === currentSessionId) ? 'active' : ''}`}
        onClick={() => {
          setIsPinned(prev => !prev);
          setShowPopover(prev => !prev);
        }}
        aria-label="History"
        title={isCollapsed ? 'History' : undefined}
      >
        <ListTodo size={18} />
        <span className="history-label">History</span>
      </button>

      {/* Flyout Popover rendered into document.body to prevent parent clipping */}
      {showPopover && typeof document !== 'undefined' && document.body && createPortal(
        <div
          className="sidebar-history-popover"
          style={getPopoverStyle()}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          {/* Header */}
          <div className="popover-header">
            <div className="popover-title-row">
              <ListTodo size={15} className="popover-title-icon" />
              <span>History</span>
              {filteredHistory.length > 0 && (
                <span className="popover-count-pill">{filteredHistory.length}</span>
              )}
            </div>
            {filteredHistory.length > 0 && (
              <div className="popover-header-actions">
                <button
                  type="button"
                  className="popover-action-btn"
                  title="Manage history"
                  onClick={() => {
                    onProfileClick?.();
                    setShowPopover(false);
                  }}
                >
                  <FiTrash2 size={13} />
                </button>
              </div>
            )}
          </div>

          {/* Scrollable chat list */}
          <div className="popover-history-list">
            {filteredHistory.length === 0 ? (
              <div className="popover-empty">
                <MessageSquare size={24} className="popover-empty-icon" />
                <span>No conversation history yet</span>
              </div>
            ) : (
              filteredHistory.map((s, idx) => (
                <div
                  key={s.id || `chat-${idx}`}
                  className={`popover-chat-item ${currentSessionId === s.id ? 'active' : ''} ${activeMenuId === s.id ? 'menu-active' : ''}`}
                >
                  <button
                    type="button"
                    className="popover-chat-btn"
                    title={s.title || 'Chat'}
                    onClick={() => {
                      if (s?.id) {
                        onLoadSession?.(s.id);
                        navigate(`/${s.id}`);
                        onClose?.();
                        setShowPopover(false);
                        setIsPinned(false);
                      }
                    }}
                  >
                    <MessageSquare size={14} className="popover-chat-icon" />
                    <span className="popover-chat-title">{s.title || 'Chat'}</span>
                  </button>

                  <div className="popover-chat-actions">
                    <ItemMenu
                      isOpen={activeMenuId === s.id}
                      onToggle={() => {
                        setActiveMenuId(activeMenuId === s.id ? null : s.id);
                      }}
                    >
                      <MenuItem
                        icon={<FiEdit2 />}
                        label="Rename"
                        onClick={() => openRenameModal(s)}
                      />
                      <MenuItem
                        icon={<FiTrash2 />}
                        label="Delete"
                        isDelete
                        onClick={() => openDeleteModal(s)}
                      />
                    </ItemMenu>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>,
        document.body
      )}

      {/* Rename Chat Modal */}
      <Modal
        isOpen={isRenameModalOpen}
        onClose={() => {
          setIsRenameModalOpen(false);
          setTargetChat(null);
        }}
        title="Rename Chat"
        size="sm"
        footer={(
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', width: '100%' }}>
            <button
              type="button"
              className="modal-btn cancel"
              onClick={() => setIsRenameModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="modal-btn confirm"
              onClick={handleRenameSubmit}
              disabled={!renameValue.trim()}
            >
              Rename
            </button>
          </div>
        )}
      >
        <div className="modal-field">
          <label>New Title</label>
          <input
            type="text"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            autoFocus
            onKeyDown={(e) => e.key === 'Enter' && handleRenameSubmit()}
          />
        </div>
      </Modal>

      {/* Delete Confirmation Dialog */}
      {isDeleteModalOpen && (
        <div className="delete-dialog-overlay" onClick={handleDeleteCancel}>
          <div className="delete-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="delete-dialog-icon">
              <FiAlertTriangle size={24} />
            </div>
            <h3 className="delete-dialog-title">Delete Chat?</h3>
            <p className="delete-dialog-message">
              Are you sure you want to delete this conversation? This action cannot be undone.
            </p>
            <div className="delete-dialog-actions">
              <button
                type="button"
                className="delete-dialog-btn cancel"
                onClick={handleDeleteCancel}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="delete-dialog-btn confirm"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
