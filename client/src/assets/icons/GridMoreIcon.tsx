import React from 'react';

const GridMoreIcon = ({ size = 16, strokeWidth = 2, ...props }) => (
    <svg 
        width={size} 
        height={size} 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth={strokeWidth} 
        strokeLinecap="round" 
        strokeLinejoin="round" 
        {...props}
    >
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect 
            x="14" 
            y="14" 
            width="7" 
            height="7" 
            rx="1.5" 
            transform="rotate(45 17.5 17.5)" 
            stroke="#85BCE2" 
        />
    </svg>
);

export default GridMoreIcon;
