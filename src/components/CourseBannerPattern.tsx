import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import { CourseTheme } from '../theme/classroomTheme';

interface Props {
  theme: CourseTheme;
}

export const CourseBannerPattern: React.FC<Props> = ({ theme }) => {
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.primary, overflow: 'hidden' }]}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 360 120"
        preserveAspectRatio="xMaxYMid slice"
      >
        {/* Subtle right-side decorative shapes like Google Classroom banners */}
        <Circle cx="330" cy="24" r="68" fill={theme.secondary} opacity={0.45} />
        <Circle cx="282" cy="108" r="52" fill={theme.accent} opacity={0.28} />

        {theme.pattern === 'code' && (
          <>
            <Rect x="245" y="18" width="88" height="58" rx="6" fill="#FFFFFF" opacity={0.14} />
            <Rect x="255" y="30" width="38" height="5" rx="2.5" fill="#FFFFFF" opacity={0.35} />
            <Rect x="255" y="42" width="60" height="5" rx="2.5" fill="#FFFFFF" opacity={0.25} />
            <Rect x="255" y="54" width="46" height="5" rx="2.5" fill="#FFFFFF" opacity={0.25} />
          </>
        )}

        {theme.pattern === 'chemistry' && (
          <>
            <Polygon points="295,14 328,72 262,72" fill="#FFFFFF" opacity={0.16} />
            <Circle cx="268" cy="90" r="14" fill="#FFFFFF" opacity={0.18} />
            <Circle cx="322" cy="88" r="9" fill="#FFFFFF" opacity={0.24} />
          </>
        )}

        {theme.pattern === 'geometry' && (
          <>
            <Polygon points="250,95 295,20 340,95" fill="#FFFFFF" opacity={0.15} />
            <Rect
              x="298"
              y="18"
              width="36"
              height="36"
              rx="4"
              transform="rotate(20 316 36)"
              fill="#FFFFFF"
              opacity={0.18}
            />
          </>
        )}

        {theme.pattern === 'books' && (
          <>
            <Rect x="258" y="28" width="18" height="72" rx="3" fill="#FFFFFF" opacity={0.2} />
            <Rect x="280" y="18" width="20" height="82" rx="3" fill="#FFFFFF" opacity={0.15} />
            <Rect
              x="306"
              y="26"
              width="18"
              height="74"
              rx="3"
              transform="rotate(-8 315 63)"
              fill="#FFFFFF"
              opacity={0.22}
            />
          </>
        )}

        {theme.pattern === 'notebook' && (
          <>
            <Rect x="256" y="16" width="70" height="84" rx="6" fill="#FFFFFF" opacity={0.16} />
            <Path
              d="M270 36 H312 M270 50 H312 M270 64 H300 M270 78 H308"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinecap="round"
              opacity={0.3}
            />
          </>
        )}

        {(theme.pattern === 'art' || theme.pattern === 'graduation') && (
          <>
            <Circle cx="288" cy="48" r="28" fill="#FFFFFF" opacity={0.16} />
            <Circle cx="324" cy="76" r="18" fill="#FFFFFF" opacity={0.22} />
          </>
        )}
      </Svg>
    </View>
  );
};
