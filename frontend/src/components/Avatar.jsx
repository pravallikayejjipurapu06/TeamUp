const PALETTE = ['#1d4ed8', '#0284c7', '#2563eb', '#0d9488', '#4f46e5', '#0369a1'];

const getInitials = (name = 'TU') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getColor = (name = '') => {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
};

const SIZES = {
  xs: { width: 28, height: 28, fontSize: '0.7rem' },
  sm: { width: 34, height: 34, fontSize: '0.8rem' },
  md: { width: 42, height: 42, fontSize: '0.95rem' },
  lg: { width: 58, height: 58, fontSize: '1.25rem' },
  xl: { width: 82, height: 82, fontSize: '1.65rem' },
};

const Avatar = ({ name, src, size = 'md', className = '' }) => {
  const dims = SIZES[size] || SIZES.md;

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'Avatar'}
        className={`tu-avatar object-fit-cover border ${className}`}
        style={{ width: dims.width, height: dims.height }}
      />
    );
  }

  return (
    <span
      className={`tu-avatar ${className}`}
      style={{
        width: dims.width,
        height: dims.height,
        fontSize: dims.fontSize,
        backgroundColor: getColor(name),
      }}
      title={name}
    >
      {getInitials(name)}
    </span>
  );
};

export default Avatar;
