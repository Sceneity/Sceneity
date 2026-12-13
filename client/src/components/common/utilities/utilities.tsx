/**
 * Badge, Spinner, Tabs, Tooltip Components
 */

import React from 'react';
import './utilities.css';

/**
 * Badge Component
 */
export const Badge = ({
    children,
    variant = 'default', // default, primary, success, warning, danger
    size = 'md', // sm, md
    dot = false,
    className = ''
}: any) => {
    const classes = [
        'badge',
        `badge-${variant}`,
        `badge-${size}`,
        dot && 'badge-dot',
        className
    ].filter(Boolean).join(' ');

    return (
        <span className={classes}>
            {dot && <span className="badge-dot-indicator" />}
            {children}
        </span>
    );
};

/**
 * Spinner Component
 */
export const Spinner = ({
    size = 'md', // sm, md, lg
    color = 'primary',
    className = ''
}) => {
    const classes = [
        'spinner',
        `spinner-${size}`,
        `spinner-${color}`,
        className
    ].filter(Boolean).join(' ');

    return <div className={classes} />;
};

/**
 * Tabs Component
 */
export const Tabs = ({
    tabs,
    activeTab,
    onChange,
    variant = 'default', // default, pills, underline
    fullWidth = false,
    className = ''
}: any) => {
    const classes = [
        'tabs',
        `tabs-${variant}`,
        fullWidth && 'tabs-full',
        className
    ].filter(Boolean).join(' ');

    return (
        <div className={classes}>
            {tabs.map((tab: any) => (
                <button
                    key={tab.id}
                    className={`tab-item ${activeTab === tab.id ? 'active' : ''}`}
                    onClick={() => onChange(tab.id)}
                    disabled={tab.disabled}
                >
                    {tab.icon && <span className="tab-icon">{tab.icon}</span>}
                    {tab.label}
                    {tab.badge && (
                        <span className="tab-badge">{tab.badge}</span>
                    )}
                </button>
            ))}
        </div>
    );
};

/**
 * Tooltip Component
 */
export const Tooltip = ({
    children,
    content,
    position = 'top', // top, bottom, left, right
    className = ''
}: any) => {
    return (
        <div className={`tooltip-wrapper ${className}`}>
            {children}
            <div className={`tooltip-content tooltip-${position}`}>
                {content}
            </div>
        </div>
    );
};

// Default exports
export default { Badge, Spinner, Tabs, Tooltip };
