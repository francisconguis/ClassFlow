import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useClassroom } from '../context/ClassroomContext';
import { AppScreen } from '../types/classroom';
import { COLORS, COURSE_THEMES } from '../theme/classroomTheme';
import { formatShortDate } from '../utils/dateUtils';

interface Props {
  onOpenDrawer: () => void;
  onNavigate: (screen: AppScreen) => void;
}

export const NotificationsScreen: React.FC<Props> = ({ onOpenDrawer, onNavigate }) => {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useClassroom();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const items = filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onOpenDrawer} style={styles.iconBtn}>
          <MaterialIcons name="menu" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Notifications</Text>
        <TouchableOpacity onPress={markAllNotificationsRead} style={styles.markAllBtn}>
          <Text style={styles.markAllText}>Mark all read</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.chip, filter === 'all' && styles.chipActive]}
          onPress={() => setFilter('all')}
        >
          <Text style={[styles.chipText, filter === 'all' && styles.chipTextActive]}>All</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.chip, filter === 'unread' && styles.chipActive]}
          onPress={() => setFilter('unread')}
        >
          <Text style={[styles.chipText, filter === 'unread' && styles.chipTextActive]}>Unread</Text>
        </TouchableOpacity>
      </View>

      <ScrollView>
        {items.length === 0 ? (
          <View style={styles.emptyWrap}>
            <MaterialIcons name="notifications-none" size={50} color={COLORS.border} />
            <Text style={styles.emptyText}>You&apos;re all caught up!</Text>
          </View>
        ) : (
          items.map((n) => {
            const theme = COURSE_THEMES[n.courseTheme];
            return (
              <TouchableOpacity
                key={n.id}
                style={[styles.row, !n.read && styles.rowUnread]}
                onPress={() => {
                  markNotificationRead(n.id);
                  if (n.classworkId) {
                    onNavigate({
                      name: 'assignment',
                      courseId: n.courseId,
                      classworkId: n.classworkId,
                    });
                  } else {
                    onNavigate({ name: 'course', courseId: n.courseId });
                  }
                }}
              >
                <View style={[styles.iconCircle, { backgroundColor: theme.primary }]}>
                  <MaterialIcons
                    name={n.kind === 'grade' ? 'grade' : 'assignment'}
                    size={19}
                    color="#FFFFFF"
                  />
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={[styles.title, !n.read && { fontWeight: '600' }]}>{n.title}</Text>
                  <Text style={styles.body}>{n.body}</Text>
                  <Text style={styles.meta}>
                    {n.courseName} • {formatShortDate(n.createdAt)}
                  </Text>
                </View>
                {!n.read && <View style={styles.unreadDot} />}
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  iconBtn: {
    padding: 8,
  },
  topBarTitle: {
    flex: 1,
    fontSize: 19,
    fontWeight: '500',
    color: COLORS.textPrimary,
    marginLeft: 8,
  },
  markAllBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  markAllText: {
    color: COLORS.googleBlue,
    fontSize: 13,
    fontWeight: '600',
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  chip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: COLORS.googleBlueLight,
    borderColor: COLORS.googleBlue,
  },
  chipText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.googleBlue,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  rowUnread: {
    backgroundColor: '#F4F8FE',
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  title: {
    fontSize: 14,
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  body: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  meta: {
    fontSize: 11,
    color: COLORS.textTertiary,
    marginTop: 4,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.googleBlue,
    marginTop: 6,
    marginLeft: 8,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 72,
  },
  emptyText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginTop: 10,
  },
});
