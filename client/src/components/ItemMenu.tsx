import React, { useState, useRef, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import './ItemMenu.css';
import { FiMoreVertical } from 'react-icons/fi';

export const ItemMenu = ({ isOpen, onToggle, children, className = '', style = {} }: any) => {
    const [menuStyle, setMenuStyle] = useState<Record<string, any>>({});
    const [positionClass, setPositionClass] = useState('bottom');
    const menuRef = useRef<any>(null);
    const btnRef = useRef<any>(null);

    useLayoutEffect(() => {
        if (isOpen && btnRef.current) {
            const updatePosition = () => {
                const btnRect = btnRef.current.getBoundingClientRect();
                const spaceBelow = window.innerHeight - btnRect.bottom;

                // Heuristic: Default to bottom. Only flip to top if space below is insufficient AND space above is sufficient.
                // We attempt to use the actual measured height of the menuRef if available.
                // If not available (rare in useLayoutEffect), fallback to a reasonable estimate (e.g., 200px).
                const menuHeight = menuRef.current ? menuRef.current.offsetHeight : 200;

                // Buffer of 10px
                let newPosClass = 'bottom';
                if (spaceBelow < (menuHeight + 10) && btnRect.top > (menuHeight + 10)) {
                    newPosClass = 'top';
                }

                const styles = {
                    position: 'fixed',
                    left: `${btnRect.left + (btnRect.width / 2)}px`,
                    transform: 'translateX(-50%)',
                    zIndex: 9999,
                    minWidth: '160px'
                } as React.CSSProperties;

                if (newPosClass === 'top') {
                    // Anchor to bottom of window minus space above button
                    // effectively: bottom = windowHeight - btnTop + small gap
                    (styles as any).bottom = `${window.innerHeight - btnRect.top + 4}px`;
                    (styles as any).top = 'auto';
                } else {
                    // Anchor to top = btnBottom + small gap
                    (styles as any).top = `${btnRect.bottom + 4}px`;
                    (styles as any).bottom = 'auto';
                }

                setMenuStyle(styles);
                setPositionClass(newPosClass);
            };

            updatePosition();
            window.addEventListener('scroll', updatePosition, true);
            window.addEventListener('resize', updatePosition);
            return () => {
                window.removeEventListener('scroll', updatePosition, true);
                window.removeEventListener('resize', updatePosition);
            };
        }
    }, [isOpen]);

    return (
        <div className={`item-menu-container ${className}`} style={style} onClick={(e) => e.stopPropagation()}>
            <button
                ref={btnRef}
                className={`item-menu-btn ${isOpen ? 'active' : ''}`}
                onClick={(e) => {
                    e.stopPropagation();
                    onToggle();
                }}
            >
                <FiMoreVertical size={16} />
            </button>
            {isOpen && createPortal(
                <div
                    ref={menuRef}
                    className={`item-menu-dropdown ${positionClass}`}
                    style={menuStyle}
                    onClick={(e) => e.stopPropagation()}
                >
                    {children}
                </div>,
                document.body
            )}
        </div>
    );
};

export const MenuItem = ({ icon, label, onClick, isDelete = false, rightIcon, submenu, style = {} }: any) => {
    const Component = submenu ? 'div' : 'button';
    return (
        <Component
            className={`menu-item ${isDelete ? 'delete' : ''}`}
            style={style}
            onClick={(e) => {
                // If submenu exists, click might not be primary action, or it handles toggle.
                // Usually hover handles it, but click can trigger onClick if provided.
                e.stopPropagation();
                if (onClick) onClick(e);
            }}
        >
            {icon && React.cloneElement(icon, { size: 14 })}
            <span style={{ flex: 1 }}>{label}</span>
            {rightIcon && React.cloneElement(rightIcon, { size: 14, style: { opacity: 0.5 } })}

            {submenu && (
                <div className="submenu-container">
                    <div className="submenu-content">
                        {submenu}
                    </div>
                </div>
            )}
        </Component>
    );
};
