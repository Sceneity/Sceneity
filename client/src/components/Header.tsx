import React from 'react';
import { useNavigate } from 'react-router-dom';
import './Header.css';

const Header = ({
    title,
    logoTo,
    onLogoClick,
    onMenuClick,
    showMenu = true,
    menuIconSize = 18,
    left,
    center,
    right,
    className = '',
    sticky = false,
}: any) => {
    const navigate = useNavigate();

    const handleLogoClick = () => {
        if (onLogoClick) onLogoClick();
        else if (logoTo) navigate(logoTo);
    };

    const handleLogoKeyDown = (event: any) => {
        if (onLogoClick || logoTo) {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                if (onLogoClick) onLogoClick();
                else navigate(logoTo);
            }
        }
    };

    return (
        <header className={`app-header ${sticky ? 'app-header--sticky' : ''} ${className}`.trim()}>
            {left ?? (
                <div className="app-header-left">
                    {showMenu && onMenuClick && (
                        <button
                            type="button"
                            className="app-header-menu-btn"
                            onClick={onMenuClick}
                            aria-label="Open menu"
                        >
                            <svg 
                                width={menuIconSize} 
                                height={menuIconSize} 
                                viewBox="0 0 24 24" 
                                fill="none" 
                                stroke="#000000" 
                                strokeWidth="2.5" 
                                strokeLinecap="round" 
                                strokeLinejoin="round"
                            >
                                <line x1="4" y1="9" x2="20" y2="9" />
                                <line x1="4" y1="15" x2="20" y2="15" />
                            </svg>
                        </button>
                    )}
                    {title && (
                        <div
                            className={`app-header-logo ${(logoTo || onLogoClick) ? 'app-header-logo--clickable' : ''}`}
                            onClick={(logoTo || onLogoClick) ? handleLogoClick : undefined}
                            onKeyDown={(logoTo || onLogoClick) ? handleLogoKeyDown : undefined}
                            role={(logoTo || onLogoClick) ? 'button' : undefined}
                            tabIndex={(logoTo || onLogoClick) ? 0 : undefined}
                        >
                            <span className="app-header-title">{title}</span>
                        </div>
                    )}
                </div>
            )}

            {center && <div className="app-header-center">{center}</div>}

            {right && <div className="app-header-right">{right}</div>}
        </header>
    );
};

export default React.memo(Header);
