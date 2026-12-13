import React from "react";

const ImageMagicIcon = ({
  size = 24,
  color = "#000000",
  strokeWidth = 2,
  className = "",
  ...props
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
    focusable="false"
    {...props}
  >
    <path
      d="M4.75 5.75C4.75 4.64543 5.64543 3.75 6.75 3.75H14.25C15.3546 3.75 16.25 4.64543 16.25 5.75V6.25H15.25C12.7647 6.25 10.75 8.26472 10.75 10.75V11.75H9.85C9.31957 11.75 8.81086 11.9607 8.43579 12.3358L4.75 16.0216V5.75Z"
      fill={color}
      opacity="0.14"
    />
    <path
      d="M4.75 16.25L8.43579 12.5642C8.81086 12.1891 9.31957 11.9784 9.85 11.9784C10.3804 11.9784 10.8891 12.1891 11.2642 12.5642L12.25 13.55L14.2338 11.5662C14.6089 11.1911 15.1176 10.9804 15.648 10.9804C16.1784 10.9804 16.6871 11.1911 17.0622 11.5662L19.25 13.754V17.25C19.25 18.3546 18.3546 19.25 17.25 19.25H6.75C5.64543 19.25 4.75 18.3546 4.75 17.25V16.25Z"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14.25 4H6.75C5.23122 4 4 5.23122 4 6.75V17.25C4 18.7688 5.23122 20 6.75 20H17.25C18.7688 20 20 18.7688 20 17.25V13.75"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M8.25 8.25H8.26042"
      stroke={color}
      strokeWidth={strokeWidth + 1}
      strokeLinecap="round"
    />
    <path
      d="M18.25 2.75L19.0732 5.17682L21.5 6L19.0732 6.82318L18.25 9.25L17.4268 6.82318L15 6L17.4268 5.17682L18.25 2.75Z"
      fill={color}
    />
    <path
      d="M14.25 7.75L14.8262 9.42381L16.5 10L14.8262 10.5762L14.25 12.25L13.6738 10.5762L12 10L13.6738 9.42381L14.25 7.75Z"
      fill={color}
    />
  </svg>
);

export default ImageMagicIcon;
