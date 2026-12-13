export default function ColorFiltersIcon({
  size = 24,
  color = "currentColor",
  strokeWidth = 1.8,
  ...props
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M5.25 7.75C5.25 6.36929 6.36929 5.25 7.75 5.25H16.25C17.6307 5.25 18.75 6.36929 18.75 7.75V16.25C18.75 17.6307 17.6307 18.75 16.25 18.75H7.75C6.36929 18.75 5.25 17.6307 5.25 16.25V7.75Z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path
        d="M8.25 5.25L10.25 3.25H16.75C18.9591 3.25 20.75 5.04086 20.75 7.25V13.75L18.75 15.75"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 8.75V15.25"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <path
        d="M8.75 12H15.25"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <path
        d="M14.75 9.25C15.3603 9.91043 15.75 10.8795 15.75 12C15.75 14.0711 14.0711 15.75 12 15.75C9.92893 15.75 8.25 14.0711 8.25 12C8.25 9.92893 9.92893 8.25 12 8.25"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <circle cx="12" cy="12" r="1.35" fill={color} />
    </svg>
  );
}
