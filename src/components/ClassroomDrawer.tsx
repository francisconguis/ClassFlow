import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useClassroom } from '../context/ClassroomContext';
import { AppScreen } from '../types/classroom';
import { COLORS, COURSE_THEMES } from '../theme/classroomTheme';

const DRAWER_WIDTH = Math.min(Dimensions.get('window').width * 0.82, 310);

interface Props {
  visible: boolean;
  currentScreen: AppScreen;
  onClose: () => void;
  onNavigate: (screen: AppScreen) => void;
}

export const ClassroomDrawer: React.FC<Props> = ({
  visible,
  currentScreen,
  onClose,
  onNavigate,
}) => {
  const { courses, unreadNotificationCount } = useClassroom();
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
    } else {
      slideAnim.setValue(-DRAWER_WIDTH);
    }
  }, [visible, slideAnim]);

  const activeCourses = courses.filter((c) => !c.archived);
  const teaching = activeCourses.filter((c) => c.role === 'teacher');
  const enrolled = activeCourses.filter((c) => c.role === 'student');

  const go = (screen: AppScreen) => {
    onClose();
    onNavigate(screen);
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.container}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
        <Animated.View style={[styles.drawer, { transform: [{ translateX: slideAnim }] }]}>
          <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
            {/* Google Classroom Header */}
            <View style={styles.brandRow}>
              <Text style={styles.brandGoogle}>
                <Text style={{ color: '#4285F4' }}>G</Text>
                <Text style={{ color: '#EA4335' }}>o</Text>
                <Text style={{ color: '#FBBC05' }}>o</Text>
                <Text style={{ color: '#4285F4' }}>g</Text>
                <Text style={{ color: '#34A853' }}>l</Text>
                <Text style={{ color: '#EA4335' }}>e</Text>
              </Text>
              <Text style={styles.brandClassroom}> Classroom</Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <DrawerRow
                icon="home"
                label="Classes"
                active={currentScreen.name === 'home'}
                onPress={() => go({ name: 'home' })}
              />
              <DrawerRow
                icon="calendar-today"
                label="Calendar"
                active={currentScreen.name === 'calendar'}
                onPress={() => go({ name: 'calendar' })}
              />
              <DrawerRow
                icon="notifications-none"
                label="Notifications"
                badge={unreadNotificationCount > 0 ? unreadNotificationCount : undefined}
                active={currentScreen.name === 'notifications'}
                onPress={() => go({ name: 'notifications' })}
              />

              {/* Teaching Section */}
              {teaching.length > 0 && (
                <>
                  <View style={styles.divider} />
                  <Text style={styles.sectionHeader}>TEACHING</Text>
                  {teaching.map((c) => {
                    const theme = COURSE_THEMES[c.theme];
                    const isActive =
                      currentScreen.name === 'course' && currentScreen.courseId === c.id;
                    return (
                      <TouchableOpacity
                        key={c.id}
                        style={[styles.courseItem, isActive && styles.activeItem]}
                        onPress={() => go({ name: 'course', courseId: c.id })}
                      >
                        <View style={[styles.courseDot, { backgroundColor: theme.primary }]}>
                          <Text style={styles.courseDotText}>
                            {c.name.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                        <View style={styles.courseTextWrap}>
                          <Text style={styles.courseName} numberOfLines={1}>
                            {c.name}
                          </Text>
                          {!!c.section && (
                            <Text style={styles.courseSection} numberOfLines={1}>
                              {c.section}
                            </Text>
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </>
              )}

              {/* Enrolled Section */}
              <View style={styles.divider} />
              <Text style={styles.sectionHeader}>ENROLLED</Text>
              <DrawerRow
                icon="assignment"
                label="To-do"
                active={currentScreen.name === 'todo'}
                onPress={() => go({ name: 'todo' })}
              />
              {enrolled.map((c) => {
                const theme = COURSE_THEMES[c.theme];
                const isActive =
                  currentScreen.name === 'course' && currentScreen.courseId === c.id;
                return (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.courseItem, isActive && styles.activeItem]}
                    onPress={() => go({ name: 'course', courseId: c.id })}
                  >
                    <View style={[styles.courseDot, { backgroundColor: theme.primary }]}>
                      <Text style={styles.courseDotText}>{c.name.charAt(0).toUpperCase()}</Text>
                    </View>
                    <View style={styles.courseTextWrap}>
                      <Text style={styles.courseName} numberOfLines={1}>
                        {c.name}
                      </Text>
                      {!!c.section && (
                        <Text style={styles.courseSection} numberOfLines={1}>
                          {c.section}
                        </Text>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}

              <View style={styles.divider} />
              <DrawerRow
                icon="archive"
                label="Archived classes"
                active={currentScreen.name === 'archived'}
                onPress={() => go({ name: 'archived' })}
              />
              <DrawerRow
                icon="folder-open"
                label="Classroom folders"
                active={currentScreen.name === 'folders'}
                onPress={() => go({ name: 'folders' })}
              />
              <DrawerRow
                icon="settings"
                label="Settings"
                active={currentScreen.name === 'settings'}
                onPress={() => go({ name: 'settings' })}
              />
              <View style={{ height: 24 }} />
            </ScrollView>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const DrawerRow: React.FC<{
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  active?: boolean;
  badge?: number;
  onPress: () => void;
}> = ({ icon, label, active, badge, onPress }) => (
  <TouchableOpacity
    style={[styles.row, active && styles.activeItem]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <MaterialIcons
      name={icon}
      size={22}
      color={active ? COLORS.googleBlue : COLORS.textSecondary}
      style={styles.rowIcon}
    />
    <Text style={[styles.rowLabel, active && styles.activeLabel]}>{label}</Text>
    {badge !== undefined && (
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{badge}</Text>
      </View>
    )}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: COLORS.scrim,
  },
  drawer: {
    width: DRAWER_WIDTH,
    backgroundColor: COLORS.surface,
    height: '100%',
    elevation: 16,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  brandGoogle: {
    fontSize: 21,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  brandClassroom: {
    fontSize: 20,
    fontWeight: '400',
    color: COLORS.textSecondary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginRight: 12,
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
  },
  activeItem: {
    backgroundColor: COLORS.googleBlueLight,
  },
  rowIcon: {
    marginRight: 18,
  },
  rowLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  activeLabel: {
    color: COLORS.googleBlue,
    fontWeight: '600',
  },
  badge: {
    backgroundColor: COLORS.googleRed,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: 8,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    letterSpacing: 0.8,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  courseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 20,
    marginRight: 12,
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
  },
  courseDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  courseDotText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  courseTextWrap: {
    flex: 1,
  },
  courseName: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  courseSection: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
});
