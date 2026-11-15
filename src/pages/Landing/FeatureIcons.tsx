import React from 'react';

type IconProps = React.SVGProps<SVGSVGElement>;

const Base: React.FC<IconProps> = ({ children, ...props }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...props}
  >
    {children}
  </svg>
);

/** Three chains linked into one portfolio core, inside a dashed orbit. */
export const ChainMapIcon: React.FC<IconProps> = (props) => (
  <Base {...props}>
    <circle cx="16" cy="16" r="13" strokeDasharray="1.5 3.2" opacity=".5" />
    <path d="M16 8v4.6M8.9 21.2l4-2.4M23.1 21.2l-4-2.4" />
    <circle cx="16" cy="5.8" r="2.4" fill="currentColor" stroke="none" />
    <circle cx="7" cy="22.4" r="2.4" fill="currentColor" stroke="none" />
    <circle cx="25" cy="22.4" r="2.4" fill="currentColor" stroke="none" />
    <path d="M16 12.4l3.6 3.6-3.6 3.6-3.6-3.6z" fill="currentColor" fillOpacity=".35" />
  </Base>
);

/** Orders from several venues converging into one fast fill. */
export const SmartRouteIcon: React.FC<IconProps> = (props) => (
  <Base {...props}>
    <path d="M6 8c7 0 8 8 15 8M6 24c7 0 8-8 15-8" opacity=".55" />
    <path d="M6 16h21" />
    <path d="M23.5 12.5L27 16l-3.5 3.5" />
    <circle cx="4.5" cy="8" r="1.6" fill="currentColor" stroke="none" opacity=".55" />
    <circle cx="4.5" cy="16" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="4.5" cy="24" r="1.6" fill="currentColor" stroke="none" opacity=".55" />
  </Base>
);

/** Market noise resolving into one clear, flagged signal. */
export const SignalIcon: React.FC<IconProps> = (props) => (
  <Base {...props}>
    <path d="M3 18l1.6-2.6 1.6 4.2 1.6-5.4 1.6 6 1.6-4 1.5 1.8H13" opacity=".45" />
    <path d="M13 18h3l3.2-10L23 24l2-6h4" />
    <circle cx="19.2" cy="8" r="3.6" opacity=".4" />
    <circle cx="19.2" cy="8" r="1.4" fill="currentColor" stroke="none" />
  </Base>
);

/** A coin stack with a sprout: assets growing while held. */
export const YieldIcon: React.FC<IconProps> = (props) => (
  <Base {...props}>
    <ellipse cx="16" cy="20.5" rx="9.5" ry="3.4" />
    <path d="M6.5 20.5v4c0 1.9 4.3 3.4 9.5 3.4s9.5-1.5 9.5-3.4v-4" />
    <path d="M16 17V9" />
    <path d="M16 11.5c0-4 2.8-6.3 7.2-6.3 0 4-2.8 6.3-7.2 6.3z" fill="currentColor" fillOpacity=".35" />
    <path d="M16 13.6c0-3.2-2.3-5-5.8-5 0 3.2 2.3 5 5.8 5z" fill="currentColor" fillOpacity=".35" />
  </Base>
);

/** A P&L ring with a cost-basis breakdown inside. */
export const LedgerRingIcon: React.FC<IconProps> = (props) => (
  <Base {...props}>
    <circle cx="16" cy="16" r="11.5" opacity=".35" />
    <circle cx="16" cy="16" r="11.5" pathLength={100} strokeDasharray="64 100" transform="rotate(-90 16 16)" strokeWidth={2.6} />
    <path d="M12 19.5v-2.5M16 19.5v-7M20 19.5v-4.5" strokeWidth={2.2} />
  </Base>
);
