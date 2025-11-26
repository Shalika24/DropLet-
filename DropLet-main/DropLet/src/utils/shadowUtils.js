/**
 * Utility function to convert old shadow properties to new boxShadow format
 * This helps with React Native Web deprecation warnings
 */

export const convertShadowToBoxShadow = ({
  shadowColor = '#000',
  shadowOffset = { width: 0, height: 0 },
  shadowOpacity = 0,
  shadowRadius = 0,
}) => {
  const { width, height } = shadowOffset;
  const rgba = shadowColor === '#000' 
    ? `rgba(0, 0, 0, ${shadowOpacity})`
    : `${shadowColor}${Math.round(shadowOpacity * 255).toString(16).padStart(2, '0')}`;
  
  return `${width}px ${height}px ${shadowRadius}px ${rgba}`;
};

// Pre-defined common shadow styles
export const shadowStyles = {
  small: {
    elevation: 2,
    boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.1)',
  },
  medium: {
    elevation: 4,
    boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.1)',
  },
  large: {
    elevation: 8,
    boxShadow: '0px 4px 8px rgba(0, 0, 0, 0.25)',
  },
  card: {
    elevation: 2,
    boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.08)',
  },
  button: {
    elevation: 4,
    boxShadow: '0px 2px 3px rgba(0, 0, 0, 0.3)',
  },
  fab: {
    elevation: 6,
    boxShadow: '0px 4px 6px rgba(0, 0, 0, 0.3)',
  },
};
