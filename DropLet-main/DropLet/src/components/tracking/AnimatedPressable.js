import React, { useRef } from 'react';
import { Pressable, Animated, Easing } from 'react-native';

/*
  AnimatedPressable
  - Reusable press feedback with scale + opacity
  Props:
    onPress, style, children, disabled, scaleTo (default 0.94), duration (default 120)
*/

const AnimatedPressable = ({ children, onPress, style, disabled, scaleTo = 0.94, duration = 120, hitSlop }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const animateTo = (toValue, toOpacity) => {
    Animated.parallel([
      Animated.timing(scale, { toValue, duration, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(opacity, { toValue: toOpacity, duration, useNativeDriver: true })
    ]).start();
  };

  return (
    <Pressable
      disabled={disabled}
      hitSlop={hitSlop}
      onPress={onPress}
      onPressIn={() => !disabled && animateTo(scaleTo, 0.85)}
      onPressOut={() => animateTo(1, 1)}
      style={({ pressed }) => [style, { opacity: pressed ? 0.9 : 1 }]}
    >
      <Animated.View style={{ transform: [{ scale }], opacity }}>
        {children}
      </Animated.View>
    </Pressable>
  );
};

export default AnimatedPressable;
