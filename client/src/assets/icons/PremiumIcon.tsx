import React from "react";

const PremiumIcon = ({
  size = 24,
  color = "currentColor",
  strokeWidth = 1.5,
  ...props
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      {/* Diamond outline */}
      <path
        d="M7.2 3.5H16.8C17.4 3.5 17.97 3.74 18.39 4.16L21.34 7.11C22.12 7.89 22.12 9.15 21.34 9.93L13.41 17.86C12.63 18.64 11.37 18.64 10.59 17.86L2.66 9.93C1.88 9.15 1.88 7.89 2.66 7.11L5.61 4.16C6.03 3.74 6.6 3.5 7.2 3.5Z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Inner premium cut */}
      <path
        d="M14.6 6.7L17.2 9.3L14.6 11.9"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default PremiumIcon;