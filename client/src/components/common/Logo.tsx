import React from 'react';
import logoText from '../../assets/logotext.png';
import './Logo.css';

/**
 * Logo Component - Renders official Sceneity logotext.png brand image cleanly.
 */
export const Logo = ({ 
  size = 'md', // 'sm' | 'sidebar' | 'md' | 'nav' | 'lg' | 'xl' | 'hero'
  className = '', 
  onClick, 
  alt = 'Sceneity',
  height,
  width,
  style = {},
  ...props 
}: any) => {
  const imgStyle = {
    ...(height ? { height } : {}),
    ...(width ? { width } : {}),
    ...style,
  };

  return (
    <div 
      className={`app-logo-wrapper logo--${size} ${onClick ? 'logo--clickable' : ''} ${className}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      {...props}
    >
      <img 
        src={logoText} 
        alt={alt} 
        className="app-logo-img"
        style={imgStyle}
        loading="eager"
      />
    </div>
  );
};

export default Logo;
