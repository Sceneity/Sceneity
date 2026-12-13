import React from 'react';

/**
 * Custom 2-Line Hamburger Menu Icon Component.
 * Features a top full line and a shorter bottom line.
 */
const Menu = ({
  size = 20,
  color = "currentColor",
  strokeWidth = 2.2,
  className = "",
  ...props
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <line x1="3" y1="8" x2="21" y2="8" />
      <line x1="3" y1="16" x2="14" y2="16" />
    </svg>
  );
};

export default Menu;
