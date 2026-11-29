import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useClassroom } from '../context/ClassroomContext';
import { AppScreen, ClassworkItem } from '../types/classroom';
import { COLORS, COURSE_THEMES } from '../theme/classroomTheme';
import { formatDueDate, getSubmissionBadge } from '../utils/dateUtils';

interface Props {
  initialCourseFilter?: string;
  onOpenDrawer: () => void;
  onBack?: () => void;
  onNavigate: (screen: AppScreen) => void;
}

type TodoTab = 'assigned' | 'missing' | 'done';

export const TodoScreen: React.FC<Props> = ({
  initialCourseFilter,
  onOpenDrawer,
  onBack,
  onNavigate,
}) => {
  const { currentUser, courses, classwork } = useClassroom();
  const [tab, setTab] = useState<TodoTab>('assigned');
  const [courseFilter, setCourseFilter] = useState<string | null>(initialCourseFilter ?? null);

  const enrolledCourses = useMemo(
    () => courses.filter((c) => !c.archived && c.role === 'student'),
    [courses]
  );

  const enrolledMap = useMemo(
    () => new Map(enrolledCourses.map((c) => [c.id, c])),
    [enrolledCourses]
  );

  const filteredItems = useMemo(() => {
    const out: ClassworkItem[] = [];
    for (const cw of classwork) {
      if (cw.type === 'material') continue;
      if (!enrolledMap.has(cw.courseId)) continue;
      if (courseFilter && cw.courseId !== courseFilter) continue;

      const badge = getSubmissionBadge(cw, cw.submissions[currentUser.id]);
      if (tab === 'assigned' && !badge.isSubmitted && !badge.isMissing) out.push(cw);
      if (tab === 'missing' && badge.isMissing) out.push(cw);
      if (tab === 'done' && badge.isSubmitted) out.push(cw);
    }
    return out.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });
  }, [classwork, enrolledMap, courseFilter, currentUser.id, tab]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack ?? onOpenDrawer} style={styles.iconBtn}>
          <MaterialIcons
            name={onBack ? 'arrow-back' : 'menu'}
            size={24}
            color={COLORS.textSecondary}
          />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>To-do</Text>
      </View>

      {/* 3-Tab Bar: Assigned | Missing | Done */}
      <View style={styles.tabBar}>
        {(['assigned', 'missing', 'done'] as TodoTab[]).map((t) => {
          const active = tab === t;
          const label = t === 'assigned' ? 'Assigned' : t === 'missing' ? 'Missing' : 'Done';
          return (
            <TouchableOpacity
              key={t}
              style={[styles.tabItem, active && styles.tabItemActive]}
              onPress={() => setTab(t)}
            >
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Class Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
        style={{ flexGrow: 0 }}
      >
        <TouchableOpacity
          style={[styles.filterChip, !courseFilter && styles.filterChipActive]}
          onPress={() => setCourseFilter(null)}
        >
          <Text style={[styles.filterChipText, !courseFilter && styles.filterChipTextActive]}>
            All classes
          </Text>
        </TouchableOpacity>
        {enrolledCourses.map((c) => {
          const active = courseFilter === c.id;
          return (
            <TouchableOpacity
              key={c.id}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setCourseFilter(active ? null : c.id)}
            >
              <Text
                style={[styles.filterChipText, active && styles.filterChipTextActive]}
                numberOfLines={1}
              >
                {c.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.listContent}>
        {filteredItems.length === 0 ? (
          <View style={styles.emptyWrap}>
            <MaterialIcons name="check-circle-outline" size={52} color={COLORS.border} />
            <Text style={styles.emptyTitle}>
              {tab === 'assigned'
                ? 'Woohoo! No work due soon'
                : tab === 'missing'
                ? 'No missing work'
                : 'No completed work yet'}
            </Text>
          </View>
        ) : (
          filteredItems.map((cw) => {
            const course = enrolledMap.get(cw.courseId);
            if (!course) return null;
            const theme = COURSE_THEMES[course.theme];
            const badge = getSubmissionBadge(cw, cw.submissions[currentUser.id]);
            return (
              <TouchableOpacity
                key={cw.id}
                style={styles.itemRow}
                activeOpacity={0.75}
                onPress={() =>
                  onNavigate({ name: 'assignment', courseId: course.id, classworkId: cw.id })
                }
              >
                <View style={[styles.iconCircle, { backgroundColor: theme.primary }]}>
                  <MaterialIcons name="assignment" size={20} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={styles.itemTitle} numberOfLines={1}>
                    {cw.title}
                  </Text>
                  <Text style={styles.itemCourse} numberOfLines={1}>
                    {course.name}
                  </Text>
                  <Text
                    style={[
                      styles.itemDue,
                      badge.isMissing && { color: COLORS.googleRed, fontWeight: '600' },
                    ]}
                  >
                    {formatDueDate(cw.dueDate)}
                  </Text>
                </View>
                <Text style={[styles.badgeLabel, { color: badge.color }]}>{badge.label}</Text>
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
    backgroundColor: COLORS.surface,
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
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomColor: COLORS.googleBlue,
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  tabLabelActive: {
    color: COLORS.googleBlue,
    fontWeight: '600',
  },
  filterRow: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  filterChip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 6,
    maxWidth: 180,
  },
  filterChipActive: {
    backgroundColor: COLORS.googleBlueLight,
    borderColor: COLORS.googleBlue,
  },
  filterChipText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: COLORS.googleBlue,
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  itemCourse: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  itemDue: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  badgeLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 10,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 72,
  },
  emptyTitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginTop: 12,
  },
});
