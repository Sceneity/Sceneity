/**
 * Card Component - Styled container with variants
 */

import React from 'react';
import './Card.css';

const Card = ({
    children,
    variant = 'default', // default, elevated, bordered, glass
    padding = 'md', // none, sm, md, lg
    hover = false,
    onClick,
    className = '',
    ...props
}: any) => {
    const classes = [
        'card',
        `card-${variant}`,
        `card-p-${padding}`,
        hover && 'card-hover',
        onClick && 'card-clickable',
        className
    ].filter(Boolean).join(' ');

    return (
        <div
            className={classes}
            onClick={onClick}
            {...props}
        >
            {children}
        </div>
    );
};

export const CardHeader = ({ children, className = '' }: any) => (
    <div className={`card-header ${className}`}>
        {children}
    </div>
);

export const CardBody = ({ children, className = '' }: any) => (
    <div className={`card-body ${className}`}>
        {children}
    </div>
);

export const CardFooter = ({ children, className = '' }: any) => (
    <div className={`card-footer ${className}`}>
        {children}
    </div>
);

export default Card;
