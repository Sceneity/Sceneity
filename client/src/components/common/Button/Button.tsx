/**
 * Button Component - Versatile button with variants
 */

import React from 'react';
import './Button.css';

const Button = ({
    children,
    variant = 'primary', // primary, secondary, ghost, danger, success
    size = 'md', // sm, md, lg
    fullWidth = false,
    loading = false,
    disabled = false,
    icon,
    iconPosition = 'left',
    className = '',
    onClick,
    type = 'button',
    ...props
}: any) => {
    const classes = [
        'btn',
        `btn-${variant}`,
        `btn-${size}`,
        fullWidth && 'btn-full',
        loading && 'btn-loading',
        icon && !children && 'btn-icon-only',
        className
    ].filter(Boolean).join(' ');

    return (
        <button
            type={type}
            className={classes}
            disabled={disabled || loading}
            onClick={onClick}
            {...props}
        >
            {loading && <span className="btn-spinner" />}
            {!loading && icon && iconPosition === 'left' && (
                <span className="btn-icon">{icon}</span>
            )}
            {children && <span className="btn-text">{children}</span>}
            {!loading && icon && iconPosition === 'right' && (
                <span className="btn-icon">{icon}</span>
            )}
        </button>
    );
};

export default Button;
