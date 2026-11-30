import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useClassroom } from '../context/ClassroomContext';
import { COLORS, COURSE_THEMES, CourseThemeKey } from '../theme/classroomTheme';
import { Avatar } from './Avatar';

const THEME_KEYS: CourseThemeKey[] = [
  'blue',
  'teal',
  'green',
  'purple',
  'orange',
  'pink',
  'slate',
];

export const CreateOrJoinActionSheet: React.FC<{
  visible: boolean;
  onClose: () => void;
  onSelectCreate: () => void;
  onSelectJoin: () => void;
}> = ({ visible, onClose, onSelectCreate, onSelectJoin }) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.sheetOverlay}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <TouchableOpacity
          style={styles.sheetRow}
          onPress={() => {
            onClose();
            onSelectCreate();
          }}
        >
          <MaterialIcons name="add-box" size={22} color={COLORS.textSecondary} />
          <Text style={styles.sheetRowText}>Create class</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.sheetRow}
          onPress={() => {
            onClose();
            onSelectJoin();
          }}
        >
          <MaterialIcons name="group-add" size={22} color={COLORS.textSecondary} />
          <Text style={styles.sheetRowText}>Join class</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

export const CreateClassModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onCreated: (courseId: string) => void;
}> = ({ visible, onClose, onCreated }) => {
  const { createCourse } = useClassroom();
  const [name, setName] = useState('');
  const [section, setSection] = useState('');
  const [room, setRoom] = useState('');
  const [subject, setSubject] = useState('');
  const [theme, setTheme] = useState<CourseThemeKey>('blue');

  const handleCreate = () => {
    if (!name.trim()) {
      Alert.alert('Class name required', 'Please enter a class name.');
      return;
    }
    const created = createCourse({ name, section, room, subject, theme });
    setName('');
    setSection('');
    setRoom('');
    setSubject('');
    setTheme('blue');
    onClose();
    onCreated(created.id);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onClose} style={styles.headerBtn}>
            <MaterialIcons name="close" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Create class</Text>
          <TouchableOpacity
            onPress={handleCreate}
            disabled={!name.trim()}
            style={[styles.createBtn, !name.trim() && styles.createBtnDisabled]}
          >
            <Text style={styles.createBtnText}>Create</Text>
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView contentContainerStyle={styles.formBody}>
            <TextInput
              style={styles.field}
              placeholder="Class name (required)"
              placeholderTextColor={COLORS.textTertiary}
              value={name}
              onChangeText={setName}
              autoFocus
            />
            <TextInput
              style={styles.field}
              placeholder="Section"
              placeholderTextColor={COLORS.textTertiary}
              value={section}
              onChangeText={setSection}
            />
            <TextInput
              style={styles.field}
              placeholder="Room"
              placeholderTextColor={COLORS.textTertiary}
              value={room}
              onChangeText={setRoom}
            />
            <TextInput
              style={styles.field}
              placeholder="Subject"
              placeholderTextColor={COLORS.textTertiary}
              value={subject}
              onChangeText={setSubject}
            />

            <Text style={styles.themeLabel}>Banner theme</Text>
            <View style={styles.themeRow}>
              {THEME_KEYS.map((key) => {
                const t = COURSE_THEMES[key];
                const selected = theme === key;
                return (
                  <TouchableOpacity
                    key={key}
                    onPress={() => setTheme(key)}
                    style={[
                      styles.themeSwatch,
                      { backgroundColor: t.primary },
                      selected && styles.themeSwatchSelected,
                    ]}
                  >
                    {selected && <MaterialIcons name="check" size={18} color="#FFFFFF" />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

export const JoinClassModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  onJoined: (courseId: string) => void;
}> = ({ visible, onClose, onJoined }) => {
  const { currentUser, joinCourse } = useClassroom();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);

  const handleJoin = async () => {
    if (joining) return;
    setJoining(true);
    setError('');
    try {
      const res = await joinCourse(code);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setCode('');
      setError('');
      onClose();
      if (res.course) {
        onJoined(res.course.id);
      }
    } finally {
      setJoining(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onClose} style={styles.headerBtn}>
            <MaterialIcons name="close" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Join class</Text>
          <TouchableOpacity
            onPress={handleJoin}
            disabled={joining || code.trim().length < 5}
            style={[
              styles.createBtn,
              (joining || code.trim().length < 5) && styles.createBtnDisabled,
            ]}
          >
            <Text style={styles.createBtnText}>{joining ? 'Joining...' : 'Join'}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.formBody}>
          <Text style={styles.signedInHeading}>You&apos;re currently signed in as</Text>
          <View style={styles.accountCard}>
            <Avatar name={currentUser.name} color={currentUser.avatarColor} size={40} />
            <View style={{ marginLeft: 12 }}>
              <Text style={styles.accountName}>{currentUser.name}</Text>
              <Text style={styles.accountEmail}>{currentUser.email}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <Text style={styles.joinPrompt}>
            Ask your teacher for the class code, then enter it here.
          </Text>
          <TextInput
            style={[styles.field, error ? styles.fieldError : null]}
            placeholder="Class code (try demo123)"
            placeholderTextColor={COLORS.textTertiary}
            value={code}
            onChangeText={(t) => {
              setCode(t);
              setError('');
            }}
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
          />
          {!!error && <Text style={styles.errorText}>{error}</Text>}

          <Text style={styles.bulletTitle}>To sign in with a class code</Text>
          <Text style={styles.bulletItem}>• Use an authorized account</Text>
          <Text style={styles.bulletItem}>
            • Use a class code with 5–8 letters or numbers, and no spaces or symbols
          </Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: COLORS.scrim,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 10,
    paddingBottom: 28,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 10,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 24,
  },
  sheetRowText: {
    fontSize: 16,
    color: COLORS.textPrimary,
    marginLeft: 18,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  headerBtn: {
    padding: 8,
  },
  modalTitle: {
    flex: 1,
    fontSize: 19,
    fontWeight: '500',
    color: COLORS.textPrimary,
    marginLeft: 8,
  },
  createBtn: {
    backgroundColor: COLORS.googleBlue,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 6,
  },
  createBtnDisabled: {
    backgroundColor: '#BDC1C6',
  },
  createBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  formBody: {
    padding: 20,
  },
  field: {
    backgroundColor: COLORS.surfaceVariant,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.border,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 16,
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  fieldError: {
    borderBottomColor: COLORS.googleRed,
  },
  errorText: {
    color: COLORS.googleRed,
    fontSize: 13,
    marginTop: -10,
    marginBottom: 12,
  },
  themeLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 6,
    marginBottom: 12,
  },
  themeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  themeSwatch: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeSwatchSelected: {
    borderWidth: 2.5,
    borderColor: COLORS.textPrimary,
  },
  signedInHeading: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  accountName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  accountEmail: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginBottom: 18,
  },
  joinPrompt: {
    fontSize: 14,
    color: COLORS.textPrimary,
    marginBottom: 14,
  },
  bulletTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 10,
    marginBottom: 8,
  },
  bulletItem: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: 4,
  },
});
