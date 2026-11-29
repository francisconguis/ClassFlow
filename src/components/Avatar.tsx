import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getInitials } from '../theme/classroomTheme';

interface AvatarProps {
  name: string;
  color: string;
  size?: number;
}

export const Avatar: React.FC<AvatarProps> = ({ name, color, size = 36 }) => {
  const fontSize = Math.round(size * 0.4);
  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
      ]}
    >
      <Text style={[styles.text, { fontSize }]}>{getInitials(name)}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: '#FFFFFF',
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
