import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { ClassroomProvider, useClassroom } from './src/context/ClassroomContext';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { SignInScreen } from './src/screens/SignInScreen';
import { AppScreen } from './src/types/classroom';
import { ClassroomDrawer } from './src/components/ClassroomDrawer';
import { HomeScreen } from './src/screens/HomeScreen';
import { CourseScreen } from './src/screens/CourseScreen';
import { AssignmentDetailScreen } from './src/screens/AssignmentDetailScreen';
import { TodoScreen } from './src/screens/TodoScreen';
import { CalendarScreen } from './src/screens/CalendarScreen';
import { NotificationsScreen } from './src/screens/NotificationsScreen';
import {
  ArchivedClassesScreen,
  ClassroomFoldersScreen,
  SettingsScreen,
} from './src/screens/SecondaryScreens';
import { COLORS } from './src/theme/classroomTheme';

const TOP_LEVEL_SCREENS = new Set([
  'home',
  'todo',
  'calendar',
  'notifications',
  'archived',
  'folders',
  'settings',
]);

function MainNavigator() {
  const { liveAlert, dismissLiveAlert, markNotificationRead } = useClassroom();
  const [stack, setStack] = useState<AppScreen[]>([{ name: 'home' }]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Auto-dismiss live notification banner after 6 seconds
  useEffect(() => {
    if (!liveAlert) return;
    const t = setTimeout(() => dismissLiveAlert(), 6000);
    return () => clearTimeout(t);
  }, [liveAlert, dismissLiveAlert]);

  const current = stack[stack.length - 1];

  const navigate = useCallback((next: AppScreen) => {
    setStack((prev) => {
      if (next.name === 'home') return [{ name: 'home' }];
      if (TOP_LEVEL_SCREENS.has(next.name) && !(next.name === 'todo' && next.courseIdFilter)) {
        return [{ name: 'home' }, next];
      }
      return [...prev, next];
    });
  }, []);

  const goBack = useCallback(() => {
    setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  // Support Android hardware back button
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (drawerOpen) {
        setDrawerOpen(false);
        return true;
      }
      if (stack.length > 1) {
        goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [drawerOpen, stack.length, goBack]);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {current.name === 'home' && (
        <HomeScreen onOpenDrawer={() => setDrawerOpen(true)} onNavigate={navigate} />
      )}

      {current.name === 'course' && (
        <CourseScreen
          courseId={current.courseId}
          initialTab={current.initialTab}
          onBack={goBack}
          onOpenDrawer={() => setDrawerOpen(true)}
          onNavigate={navigate}
        />
      )}

      {current.name === 'assignment' && (
        <AssignmentDetailScreen
          courseId={current.courseId}
          classworkId={current.classworkId}
          onBack={goBack}
        />
      )}

      {current.name === 'todo' && (
        <TodoScreen
          initialCourseFilter={current.courseIdFilter}
          onOpenDrawer={() => setDrawerOpen(true)}
          onBack={current.courseIdFilter ? goBack : undefined}
          onNavigate={navigate}
        />
      )}

      {current.name === 'calendar' && (
        <CalendarScreen onOpenDrawer={() => setDrawerOpen(true)} onNavigate={navigate} />
      )}

      {current.name === 'notifications' && (
        <NotificationsScreen onOpenDrawer={() => setDrawerOpen(true)} onNavigate={navigate} />
      )}

      {current.name === 'archived' && (
        <ArchivedClassesScreen onOpenDrawer={() => setDrawerOpen(true)} />
      )}

      {current.name === 'folders' && (
        <ClassroomFoldersScreen onOpenDrawer={() => setDrawerOpen(true)} />
      )}

      {current.name === 'settings' && (
        <SettingsScreen onOpenDrawer={() => setDrawerOpen(true)} />
      )}

      <ClassroomDrawer
        visible={drawerOpen}
        currentScreen={current}
        onClose={() => setDrawerOpen(false)}
        onNavigate={navigate}
      />

      {/* Real-Time In-App Notification Alert Banner */}
      {liveAlert && (
        <TouchableOpacity
          activeOpacity={0.92}
          style={styles.liveBanner}
          onPress={() => {
            const target = liveAlert;
            markNotificationRead(target.id);
            dismissLiveAlert();
            if (target.classworkId) {
              navigate({
                name: 'assignment',
                courseId: target.courseId,
                classworkId: target.classworkId,
              });
            } else {
              navigate({ name: 'course', courseId: target.courseId });
            }
          }}
        >
          <View style={styles.liveBannerIcon}>
            <MaterialIcons name="notifications-active" size={20} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1, marginHorizontal: 10 }}>
            <Text style={styles.liveBannerTitle} numberOfLines={1}>
              {liveAlert.title}
            </Text>
            <Text style={styles.liveBannerBody} numberOfLines={2}>
              {liveAlert.body}
            </Text>
          </View>
          <TouchableOpacity
            onPress={dismissLiveAlert}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <MaterialIcons name="close" size={18} color="#DADCE0" />
          </TouchableOpacity>
        </TouchableOpacity>
      )}
    </View>
  );
}

function RootGate() {
  const { user } = useAuth();
  if (!user) {
    return (
      <>
        <StatusBar style="dark" />
        <SignInScreen />
      </>
    );
  }
  return (
    <ClassroomProvider>
      <MainNavigator />
    </ClassroomProvider>
  );
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.errorFallback}>
          <Text style={styles.errorTitle}>Something went wrong</Text>
          <Text style={styles.errorMsg}>{this.state.message}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => this.setState({ hasError: false, message: '' })}
          >
            <Text style={styles.retryBtnText}>Return to ClassFlow</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <SafeAreaProvider>
        <AuthProvider>
          <RootGate />
        </AuthProvider>
      </SafeAreaProvider>
    </AppErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  errorFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: COLORS.background,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  errorMsg: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
  },
  retryBtn: {
    backgroundColor: COLORS.googleBlue,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 6,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  liveBanner: {
    position: 'absolute',
    top: 48,
    left: 14,
    right: 14,
    backgroundColor: '#202124',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    zIndex: 999,
  },
  liveBannerIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.googleBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveBannerTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  liveBannerBody: {
    color: '#E8EAED',
    fontSize: 12,
    marginTop: 2,
  },
});
