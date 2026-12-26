export const BrandLogo = ({ size = 34 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="twLogoGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#8B5CF6" />
        <stop offset="100%" stopColor="#6D28D9" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="18" fill="url(#twLogoGrad)" />
    <path
      d="M17 24.5C17 20.91 19.91 18 23.5 18H40.5C44.09 18 47 20.91 47 24.5V35.5C47 39.09 44.09 42 40.5 42H28L19.5 49V42H23.5"
      stroke="#FFFFFF"
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="26" cy="30" r="2.6" fill="#FFFFFF" />
    <circle cx="32" cy="30" r="2.6" fill="#FFFFFF" />
    <circle cx="38" cy="30" r="2.6" fill="#FFFFFF" />
  </svg>
);
