import React from 'react';

const FillIcon = ({
    size = 20,
    color = 'currentColor',
    strokeWidth = 1.5,
    ...props
}) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        {...props}
    >
        {/* Dashed Selection Loop */}
        <path
            d="M15.5 6.5C13.5 4.5 9.5 4.5 6.5 7.5C3.5 10.5 3.5 15.5 6.5 18.5C9.5 21.5 14.5 21.5 17.5 18.5C19.5 16.5 20 14 20 11"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray="0.1 3.5"
        />
        
        {/* Main Large Sparkle (Top Right) */}
        <path
            d="M18 4C18 4 18.5 7.5 19.5 8.5C20.5 9.5 24 10 24 10C24 10 20.5 10.5 19.5 11.5C18.5 12.5 18 16 18 16C18 16 17.5 12.5 16.5 11.5C15.5 10.5 12 10 12 10C12 10 15.5 9.5 16.5 8.5C17.5 7.5 18 4 18 4Z"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
        />

        {/* Small Solid Sparkle (Inside Loop) */}
        <path
            d="M10 11C10 11 10.2 12.2 10.8 12.8C11.4 13.4 12.5 13.5 12.5 13.5C12.5 13.5 11.4 13.6 10.8 14.2C10.2 14.8 10 16 10 16C10 16 9.8 14.8 9.2 14.2C8.6 13.6 7.5 13.5 7.5 13.5C7.5 13.5 8.6 13.4 9.2 12.8C9.8 12.2 10 11 10 11Z"
            fill={color}
        />
    </svg>
);

export default FillIcon;
