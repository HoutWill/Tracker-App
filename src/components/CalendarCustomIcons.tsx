import React from 'react';

interface CustomIconProps {
  size?: number;
  color?: string;
  className?: string;
}

/**
 * Authentic Khmer Bayon / Angkor-style Buddha & Lunar Holy Day (ថ្ងៃសីល) SVG.
 * Features the rounded Khmer lotus-bud ushnisha (distinct from Thai sharp flame),
 * broad-shouldered Dhyana Mudra meditation posture, Lunar Halo for Uposatha days,
 * and a multi-petal Khmer Padmasana lotus pedestal.
 */
export const BuddhaIcon: React.FC<CustomIconProps> = ({ size = 22, color = '#F3A85B', className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ display: 'inline-block', verticalAlign: 'middle' }}
  >
    {/* Sacred Lunar Holy Day Halo (Uposatha / Thngai Sel) */}
    <path
      d="M6.2 10.5C6.2 6.8 8.8 3.8 12 3.8C15.2 3.8 17.8 6.8 17.8 10.5"
      stroke={color}
      strokeWidth="1.2"
      strokeLinecap="round"
      opacity="0.45"
    />
    {/* Khmer Rounded Lotus-Bud Ushnisha (Topknot) & Head */}
    <ellipse cx="12" cy="4.3" rx="1.15" ry="1.35" fill={color} />
    <circle cx="12" cy="6.9" r="2.2" fill={color} />

    {/* Broad-Shouldered Khmer Meditating Torso & Crossed Legs (Dhyana Mudra) */}
    <path
      d="M12 9.4C9.2 9.4 7.7 11.1 7.2 13.4C6.8 14.8 5.2 15.6 4.4 16.4C3.9 16.9 4.2 17.6 5.1 17.8C7.6 18.3 16.4 18.3 18.9 17.8C19.8 17.6 20.1 16.9 19.6 16.4C18.8 15.6 17.2 14.8 16.8 13.4C16.3 11.1 14.8 9.4 12 9.4Z"
      fill={color}
    />
    {/* Subtle Hands in Meditation Lap */}
    <ellipse cx="12" cy="15.9" rx="2.1" ry="0.8" fill="#161618" opacity="0.35" />

    {/* Layered Khmer Lotus Throne (Padmasana) */}
    <path
      d="M3.5 19.2C6.2 21.1 9 21.8 12 21.8C15 21.8 17.8 21.1 20.5 19.2C17.8 19.8 15 20.4 12 20.4C9 20.4 6.2 19.8 3.5 19.2Z"
      fill={color}
    />
    <path
      d="M6.5 18.4C8.4 19.3 10.2 19.7 12 19.7C13.8 19.7 15.6 19.3 17.5 18.4C15.5 18.9 13.8 19.1 12 19.1C10.2 19.1 8.5 18.9 6.5 18.4Z"
      fill="#FFF"
      opacity="0.4"
    />
  </svg>
);

/**
 * Authentic Khmer Choeung Pean (ជើងពាន) Footed Offering Tray with Bay Ben Rice Cone.
 */
export const BenOfferingIcon: React.FC<CustomIconProps> = ({ size = 20, color = '#E67E22', className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ display: 'inline-block', verticalAlign: 'middle' }}
  >
    {/* Incense Stems */}
    <path d="M12 2V5.8M9.2 3.8V6.5M14.8 3.8V6.5" stroke={color} strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
    {/* Conical Bay Ben Rice Mound */}
    <path d="M12 6.8L6.2 13.8H17.8L12 6.8Z" fill={color} />
    {/* Khmer Choeung Pean Offering Bowl */}
    <path d="M3.8 13.8C4.3 16.5 6.8 18 12 18C17.2 18 19.7 16.5 20.2 13.8H3.8Z" fill={color} opacity="0.92" />
    {/* Flared Pedestal Base */}
    <path d="M9.5 18L7.2 21.4H16.8L14.5 18H9.5Z" fill={color} />
  </svg>
);

// Cambodian KH Badge for National Holidays
export const CambodiaFlagBadge: React.FC<CustomIconProps> = ({ size = 18, className = '' }) => (
  <span
    className={className}
    style={{
      fontSize: `${Math.max(9, Math.round(size * 0.7))}px`,
      fontWeight: 800,
      color: '#EF4444',
      backgroundColor: 'rgba(239, 68, 68, 0.12)',
      border: '1px solid rgba(239, 68, 68, 0.3)',
      borderRadius: '4px',
      padding: '1px 4px',
      lineHeight: 1,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      userSelect: 'none',
      verticalAlign: 'middle',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      letterSpacing: '0.3px',
    }}
    role="img"
    aria-label="Cambodia KH"
  >
    KH
  </span>
);

/**
 * Authentic Cambodian Angkor Wat Three-Prang Silhouette SVG.
 * Uses stepped Khmer lotus-bud towers (prang) and wide cruciform gallery terraces
 * matching the Cambodian national emblem (distinct from slender Thai chedi spires).
 */
export const KhmerHolidayIcon: React.FC<CustomIconProps> = ({ size = 22, color = '#ED6C6C', className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ display: 'inline-block', verticalAlign: 'middle' }}
  >
    {/* Central Tall Angkor Lotus-Bud Prang (Stepped Tiers) */}
    <path
      d="M12 2.2C12.7 3.2 13.2 4.3 13.3 5.5H10.7C10.8 4.3 11.3 3.2 12 2.2Z"
      fill={color}
    />
    <rect x="10.1" y="5.7" width="3.8" height="2" rx="0.4" fill={color} />
    <rect x="9.6" y="7.9" width="4.8" height="2.3" rx="0.4" fill={color} />
    <rect x="9.2" y="10.4" width="5.6" height="4.4" rx="0.4" fill={color} />

    {/* Left Angkor Flanking Lotus-Bud Prang */}
    <path
      d="M5.8 5.6C6.4 6.4 6.7 7.2 6.8 8.2H4.8C4.9 7.2 5.2 6.4 5.8 5.6Z"
      fill={color}
      opacity="0.9"
    />
    <rect x="4.3" y="8.4" width="3" height="1.8" rx="0.3" fill={color} opacity="0.9" />
    <rect x="3.9" y="10.4" width="3.8" height="4.4" rx="0.3" fill={color} opacity="0.9" />

    {/* Right Angkor Flanking Lotus-Bud Prang */}
    <path
      d="M18.2 5.6C18.8 6.4 19.1 7.2 19.2 8.2H17.2C17.3 7.2 17.6 6.4 18.2 5.6Z"
      fill={color}
      opacity="0.9"
    />
    <rect x="16.7" y="8.4" width="3" height="1.8" rx="0.3" fill={color} opacity="0.9" />
    <rect x="16.3" y="10.4" width="3.8" height="4.4" rx="0.3" fill={color} opacity="0.9" />

    {/* Connecting Angkor Gallery Wings */}
    <rect x="7.5" y="12" width="1.9" height="2.8" fill={color} opacity="0.8" />
    <rect x="14.6" y="12" width="1.9" height="2.8" fill={color} opacity="0.8" />

    {/* Stepped Khmer Terrace Base */}
    <rect x="2.5" y="15" width="19" height="2.3" rx="0.7" fill={color} />
    <rect x="1.5" y="17.8" width="21" height="2.8" rx="0.9" fill={color} opacity="0.78" />

    {/* Central Gopura Sanctuary Doorway */}
    <path d="M11 14.8V12.4C11 11.8 11.4 11.4 12 11.4C12.6 11.4 13 11.8 13 12.4V14.8H11Z" fill="#161618" opacity="0.55" />
  </svg>
);

/**
 * Creative Custom SVG for World Holidays (Globe with Meridian Arcs & Celebration Sparkle).
 */
export const WorldHolidayIcon: React.FC<CustomIconProps> = ({ size = 22, color = '#4A99E9', className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ display: 'inline-block', verticalAlign: 'middle' }}
  >
    <circle cx="11" cy="13" r="7.8" stroke={color} strokeWidth="1.9" />
    <ellipse cx="11" cy="13" rx="3.5" ry="7.8" stroke={color} strokeWidth="1.4" opacity="0.85" />
    <path d="M3.4 13H18.6" stroke={color} strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />
    <path d="M5 9.3C6.8 10.2 15.2 10.2 17 9.3" stroke={color} strokeWidth="1.2" strokeLinecap="round" opacity="0.65" />
    <path
      d="M19.2 2L20 4.5L22.5 5.3L20 6.1L19.2 8.6L18.4 6.1L15.9 5.3L18.4 4.5L19.2 2Z"
      fill="#F3A85B"
    />
  </svg>
);

/**
 * Custom Full Moon SVG (ព្រះចន្ទពេញបូណ៌មី — 15th Waxing Lunar Day).
 * Features a clean muted golden disc with subtle lunar maria craters and orbital ring.
 */
export const FullMoonIcon: React.FC<CustomIconProps> = ({ size = 22, color = '#F3A85B', className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ display: 'inline-block', verticalAlign: 'middle' }}
  >
    {/* Subtle Outer Lunar Halo Ring */}
    <circle cx="12" cy="12" r="10" stroke={color} strokeWidth="1.1" strokeDasharray="2.5 2.5" opacity="0.55" />
    {/* Full Moon Disc */}
    <circle cx="12" cy="12" r="7.2" fill={color} />
    {/* Subtle Lunar Maria / Crater Details */}
    <circle cx="9.6" cy="9.8" r="1.4" fill="#161618" opacity="0.18" />
    <circle cx="14.5" cy="13.2" r="1.9" fill="#161618" opacity="0.14" />
    <circle cx="10.8" cy="15.2" r="0.9" fill="#161618" opacity="0.16" />
  </svg>
);
