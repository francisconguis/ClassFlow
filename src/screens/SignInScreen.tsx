import React from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/classroomTheme';
import { isGoogleOAuthConfigured } from '../config/firebase';

export const SignInScreen: React.FC = () => {
  const { loading, authError, signInWithGoogle, continueInDemoMode } = useAuth();

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.googleBlue} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.hero}>
        <Image
          source={require('../../assets/icon.png')}
          style={styles.logo}
          resizeMode="contain"
        />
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
        <Text style={styles.tagline}>
          Classroom helps classes communicate, save time, and stay organized.
        </Text>
      </View>

      <View style={styles.actions}>
        {!!authError && (
          <View style={styles.errorBox}>
            <MaterialIcons name="info-outline" size={18} color={COLORS.googleRed} />
            <Text style={styles.errorText}>{authError}</Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.googleBtn}
          activeOpacity={0.85}
          onPress={signInWithGoogle}
        >
          <View style={styles.gBadge}>
            <Text style={styles.gLetter}>G</Text>
          </View>
          <Text style={styles.googleBtnText}>Sign in with Google</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.demoBtn}
          activeOpacity={0.8}
          onPress={continueInDemoMode}
        >
          <Text style={styles.demoBtnText}>Continue in Offline Demo Mode</Text>
        </TouchableOpacity>

        <Text style={styles.statusHint}>
          {isGoogleOAuthConfigured
            ? 'Firebase Cloud Sync & Google OAuth are active.'
            : 'Tip: Add your Firebase keys in .env to enable live Google Sign-In & Cloud Sync.'}
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    paddingVertical: 36,
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 112,
    height: 112,
    borderRadius: 24,
    marginBottom: 20,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  brandGoogle: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  brandClassroom: {
    fontSize: 27,
    fontWeight: '400',
    color: COLORS.textSecondary,
  },
  tagline: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 300,
  },
  actions: {
    width: '100%',
    paddingBottom: 12,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.googleRedLight,
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.googleRed,
    lineHeight: 18,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.googleBlue,
    borderRadius: 8,
    paddingVertical: 13,
    paddingHorizontal: 18,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
  },
  gBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  gLetter: {
    fontSize: 16,
    fontWeight: '700',
    color: '#4285F4',
  },
  googleBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  demoBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingVertical: 13,
    marginBottom: 16,
    backgroundColor: COLORS.surface,
  },
  demoBtnText: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '500',
  },
  statusHint: {
    fontSize: 12,
    color: COLORS.textTertiary,
    textAlign: 'center',
    lineHeight: 17,
  },
});
