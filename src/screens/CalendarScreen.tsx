import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useClassroom } from '../context/ClassroomContext';
import { AppScreen } from '../types/classroom';
import { COLORS, COURSE_THEMES } from '../theme/classroomTheme';
import { formatDayHeader, formatTime12h, isSameDay } from '../utils/dateUtils';

const DAY_NAMES = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

interface Props {
  onOpenDrawer: () => void;
  onNavigate: (screen: AppScreen) => void;
}

export const CalendarScreen: React.FC<Props> = ({ onOpenDrawer, onNavigate }) => {
  const { courses, classwork } = useClassroom();
  const [selectedOffset, setSelectedOffset] = useState(0);

  const days = useMemo(() => {
    const arr: { offset: number; date: Date }[] = [];
    for (let i = -3; i <= 10; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      arr.push({ offset: i, date: d });
    }
    return arr;
  }, []);

  const courseMap = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);
  const selectedDate = days.find((d) => d.offset === selectedOffset)?.date ?? new Date();

  const dueOnDate = (date: Date) =>
    classwork.filter(
      (cw) =>
        cw.dueDate &&
        courseMap.get(cw.courseId) &&
        !courseMap.get(cw.courseId)?.archived &&
        isSameDay(new Date(cw.dueDate), date)
    );

  const selectedItems = dueOnDate(selectedDate);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onOpenDrawer} style={styles.iconBtn}>
          <MaterialIcons name="menu" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Calendar</Text>
      </View>

      {/* Horizontal 14-day date strip */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.strip}
        style={{ flexGrow: 0 }}
      >
        {days.map(({ offset, date }) => {
          const active = offset === selectedOffset;
          const isToday = offset === 0;
          const items = dueOnDate(date);
          return (
            <TouchableOpacity
              key={offset}
              style={[styles.dayCell, active && styles.dayCellActive]}
              onPress={() => setSelectedOffset(offset)}
            >
              <Text style={[styles.dayLetter, active && styles.dayTextActive]}>
                {DAY_NAMES[date.getDay()]}
              </Text>
              <Text
                style={[
                  styles.dayNum,
                  isToday && !active && { color: COLORS.googleBlue, fontWeight: '700' },
                  active && styles.dayTextActive,
                ]}
              >
                {date.getDate()}
              </Text>
              <View style={styles.dotRow}>
                {items.slice(0, 3).map((it) => {
                  const c = courseMap.get(it.courseId);
                  const color = active
                    ? '#FFFFFF'
                    : c
                    ? COURSE_THEMES[c.theme].primary
                    : COLORS.googleBlue;
                  return <View key={it.id} style={[styles.dot, { backgroundColor: color }]} />;
                })}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.agendaContent}>
        <Text style={styles.dayHeading}>
          {formatDayHeader(selectedDate)}
          {selectedOffset === 0 ? ' • Today' : ''}
        </Text>

        {selectedItems.length === 0 ? (
          <View style={styles.emptyBox}>
            <MaterialIcons name="event-available" size={44} color={COLORS.border} />
            <Text style={styles.emptyText}>No assignments due on this day</Text>
          </View>
        ) : (
          selectedItems.map((cw) => {
            const course = courseMap.get(cw.courseId);
            if (!course) return null;
            const theme = COURSE_THEMES[course.theme];
            return (
              <TouchableOpacity
                key={cw.id}
                style={[styles.agendaCard, { borderLeftColor: theme.primary }]}
                onPress={() =>
                  onNavigate({ name: 'assignment', courseId: course.id, classworkId: cw.id })
                }
              >
                <Text style={styles.agendaTime}>
                  Due {formatTime12h(new Date(cw.dueDate!))}
                </Text>
                <Text style={styles.agendaTitle}>{cw.title}</Text>
                <Text style={styles.agendaCourse}>{course.name}</Text>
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
    fontSize: 19,
    fontWeight: '500',
    color: COLORS.textPrimary,
    marginLeft: 8,
  },
  strip: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  dayCell: {
    width: 48,
    height: 68,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceVariant,
  },
  dayCellActive: {
    backgroundColor: COLORS.googleBlue,
  },
  dayLetter: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  dayNum: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  dayTextActive: {
    color: '#FFFFFF',
  },
  dotRow: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 5,
    height: 6,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  agendaContent: {
    padding: 16,
  },
  dayHeading: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 14,
  },
  agendaCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderLeftWidth: 4,
    padding: 14,
    marginBottom: 12,
  },
  agendaTime: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  agendaTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  agendaCourse: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginTop: 10,
  },
});
