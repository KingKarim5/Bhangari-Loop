/** Bhangari Loop mark: a recycling loop around a taka sign. */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill="#17150f" stroke="var(--line)" strokeWidth="1" />
      <path
        d="M11 22.5a9.2 9.2 0 0 1 15.6-8.4"
        fill="none"
        stroke="#e8561c"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path d="M27.8 9.6l-.2 5.8-5.6-1.2z" fill="#e8561c" />
      <path
        d="M29 17.5a9.2 9.2 0 0 1-15.6 8.4"
        fill="none"
        stroke="#f4eee2"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path d="M12.2 30.4l.2-5.8 5.6 1.2z" fill="#f4eee2" />
      <text
        x="20"
        y="24.6"
        textAnchor="middle"
        fontSize="13"
        fontWeight="700"
        fill="#f4eee2"
        fontFamily="var(--font-body), sans-serif"
      >
        ৳
      </text>
    </svg>
  );
}
