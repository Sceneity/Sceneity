/**
 * Universal Modal Component - Consolidated from all modal implementations
 * Supports multiple sizes, animations, portal rendering, and configurations
 */

import React, { useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { FiX } from 'react-icons/fi';
import './Modal.css';

/**
 * Modal Props:
 * - isOpen: boolean - Controls visibility
 * - onClose: function - Called when modal should close
 * - title: string - Modal header title
 * - size: 'sm' | 'md' | 'lg' | 'xl' | 'full' - Modal size
 * - showCloseButton: boolean - Show close button (default: true)
 * - closeOnOverlayClick: boolean - Close when clicking overlay (default: true)
 * - closeOnEsc: boolean - Close on Escape key (default: true)
 * - className: string - Additional classes
 * - headerActions: React nodes - Additional header actions
 * - footer: React nodes - Footer content
 * - children: React nodes - Modal content
 */
const Modal = ({
    isOpen,
    onClose,
    title,
    size = 'md',
    showCloseButton = true,
    closeOnOverlayClick = true,
    closeOnEsc = true,
    className = '',
    headerActions,
    footer,
    children
}: any) => {
    // Handle escape key
    const handleEscape = useCallback((e: any) => {
        if (e.key === 'Escape' && closeOnEsc) {
            onClose?.();
        }
    }, [closeOnEsc, onClose]);

    // Handle overlay click
    const handleOverlayClick = (e: any) => {
        if (e.target === e.currentTarget && closeOnOverlayClick) {
            onClose?.();
        }
    };

    // Add/remove event listeners
    useEffect(() => {
        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
            document.body.style.overflow = 'hidden';
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = '';
        };
    }, [isOpen, handleEscape]);

    if (!isOpen) return null;

    const modalContent = (
        <div className="modal-overlay" onClick={handleOverlayClick}>
            <div
                className={`modal-container modal-${size} ${className}`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                {(title || showCloseButton || headerActions) && (
                    <div className="modal-header">
                        {title && <h2 className="modal-title">{title}</h2>}
                        <div className="modal-header-actions">
                            {headerActions}
                            {showCloseButton && (
                                <button
                                    className="modal-close-btn"
                                    onClick={onClose}
                                    aria-label="Close modal"
                                >
                                    <FiX size={20} />
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* Body */}
                <div className="modal-body">
                    {children}
                </div>

                {/* Footer */}
                {footer && (
                    <div className="modal-footer">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );

    // Render in portal for proper stacking
    return createPortal(modalContent, document.body);
};

/**
 * Modal Header - for custom headers when not using title prop
 */
export const ModalHeader = ({ children, className = '' }: any) => {
    return (
        <div className={`modal-custom-header ${className}`}>
            {children}
        </div>
    );
};

/**
 * Modal Body - for structured content
 */
export const ModalBody = ({ children, className = '' }: any) => {
    return (
        <div className={`modal-content ${className}`}>
            {children}
        </div>
    );
};

/**
 * Modal Footer - for action buttons
 */
export const ModalFooter = ({ children, className = '' }: any) => {
    return (
        <div className={`modal-footer ${className}`}>
            {children}
        </div>
    );
};

/**
 * Confirm Modal - Pre-built confirmation dialog
 */
export const ConfirmModal = ({
    isOpen,
    onClose,
    onConfirm,
    title = 'Confirm Action',
    message,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    variant = 'default', // 'default' | 'danger' | 'warning'
    isLoading = false
}: any) => {
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            size="sm"
            footer={
                <div className="confirm-modal-actions">
                    <button
                        className="modal-btn modal-btn-secondary"
                        onClick={onClose}
                        disabled={isLoading}
                    >
                        {cancelText}
                    </button>
                    <button
                        className={`modal-btn modal-btn-${variant}`}
                        onClick={onConfirm}
                        disabled={isLoading}
                    >
                        {isLoading ? 'Loading...' : confirmText}
                    </button>
                </div>
            }
        >
            <p className="confirm-modal-message">{message}</p>
        </Modal>
    );
};

/**
 * Alert Modal - Pre-built alert dialog
 */
export const AlertModal = ({
    isOpen,
    onClose,
    title = 'Alert',
    message,
    buttonText = 'OK',
    variant = 'default'
}: any) => {
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            size="sm"
            footer={
                <button
                    className={`modal-btn modal-btn-${variant}`}
                    onClick={onClose}
                >
                    {buttonText}
                </button>
            }
        >
            <p className="alert-modal-message">{message}</p>
        </Modal>
    );
};

export default Modal;
