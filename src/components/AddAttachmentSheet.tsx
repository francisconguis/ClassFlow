import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Attachment, OfficePreviewData } from '../types/classroom';
import { COLORS } from '../theme/classroomTheme';
import { extractOfficePreviewData, isImageFile } from '../utils/officePreview';
import { isCloudinaryConfigured, uploadToCloudinary } from '../utils/cloudinaryUpload';
import { isSupabaseStorageConfigured, uploadToSupabaseStorage } from '../utils/supabaseStorage';

interface Props {
  visible: boolean;
  title?: string;
  onClose: () => void;
  onAddAttachment: (attachment: Attachment) => void;
}

type SheetMode = 'menu' | 'link' | 'doc';

export const AddAttachmentSheet: React.FC<Props> = ({
  visible,
  title = 'Add work',
  onClose,
  onAddAttachment,
}) => {
  const [mode, setMode] = useState<SheetMode>('menu');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [docTitle, setDocTitle] = useState('');
  const [docBody, setDocBody] = useState('');

  const resetAndClose = () => {
    setMode('menu');
    setUploadError(null);
    setLinkUrl('');
    setLinkTitle('');
    setDocTitle('');
    setDocBody('');
    onClose();
  };

  const readFileForPreview = async (
    uri: string,
    webFile?: File,
    mimeType?: string,
    name?: string
  ): Promise<{ persistentUri: string; docContent?: string; previewData?: OfficePreviewData }> => {
    try {
      const lowerName = (name || '').toLowerCase();
      const isOfficeOrCsv = /\.(docx|pptx|xlsx|xls|csv)$/.test(lowerName) || mimeType === 'text/csv';
      const isText =
        !isOfficeOrCsv &&
        ((mimeType && mimeType.startsWith('text/')) ||
          /\.(txt|md|json|js|ts|tsx|jsx|html|css|py|java|xml|sql)$/.test(lowerName));

      // On native iOS/Android, extract text/Office/CSV preview via fetch(uri).arrayBuffer()
      if (Platform.OS !== 'web') {
        if (isText || isOfficeOrCsv) {
          const resp = await fetch(uri);
          if (isText) {
            const txt = await resp.text();
            return { persistentUri: uri, docContent: txt.slice(0, 100000) };
          }
          const buf = await resp.arrayBuffer();
          const previewData = await extractOfficePreviewData(buf, name || '');
          return { persistentUri: uri, previewData };
        }
        return { persistentUri: uri };
      }

      // On Web (Desktop, iOS Safari PWA, Android Chrome PWA)
      const blob = webFile ?? (await (await fetch(uri)).blob());
      let docContent: string | undefined;
      let previewData: OfficePreviewData | undefined;

      if (isText && blob.size < 512 * 1024) {
        docContent = await blob.text();
      } else if (isOfficeOrCsv && blob.size <= 15 * 1024 * 1024) {
        previewData = await extractOfficePreviewData(blob, name || '');
      }

      // Convert files up to 9MB to persistent data URL so viewing & downloading work across accounts
      if (blob.size <= 9 * 1024 * 1024) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result || uri));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        return { persistentUri: dataUrl, docContent, previewData };
      }
      return { persistentUri: uri, docContent, previewData };
    } catch {
      return { persistentUri: uri };
    }
  };

  const uploadFileToCloud = async (
    uri: string,
    filename: string,
    mimeType?: string,
    webFile?: File
  ): Promise<{ url: string | null; error?: string; configured: boolean }> => {
    if (isSupabaseStorageConfigured) {
      const res = await uploadToSupabaseStorage(uri, filename, mimeType, webFile);
      return { ...res, configured: true };
    }
    if (isCloudinaryConfigured) {
      const res = await uploadToCloudinary(uri, filename, mimeType, webFile);
      return { ...res, configured: true };
    }
    return { url: null, configured: false };
  };

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setUploadError(null);
        setUploading(true);
        const file = result.assets[0];
        const filename = file.name || 'Uploaded File';
        const webFile = (file as any).file as File | undefined;
        const [{ persistentUri, docContent, previewData }, cloudRes] = await Promise.all([
          readFileForPreview(file.uri, webFile, file.mimeType, filename),
          uploadFileToCloud(file.uri, filename, file.mimeType, webFile),
        ]);
        setUploading(false);
        if (cloudRes.configured && !cloudRes.url && cloudRes.error) {
          setUploadError(cloudRes.error);
          return;
        }
        onAddAttachment({
          id: `att-${Date.now()}`,
          type: isImageFile(filename, file.mimeType) ? 'image' : 'file',
          name: filename,
          uri: persistentUri,
          url: cloudRes.url || undefined,
          mimeType: file.mimeType,
          sizeBytes: file.size,
          docContent,
          previewData,
          addedAt: new Date().toISOString(),
        });
        resetAndClose();
      }
    } catch {
      setUploading(false);
      Alert.alert('File Picker Error', 'Could not open document picker.');
    }
  };

  const handlePickImage = async (fromCamera: boolean) => {
    try {
      if (fromCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission needed', 'Camera permission is required to take a photo.');
          return;
        }
        const res = await ImagePicker.launchCameraAsync({
          quality: 0.85,
        });
        if (!res.canceled && res.assets[0]) {
          setUploadError(null);
          setUploading(true);
          const asset = res.assets[0];
          const name = asset.fileName || `Photo_${new Date().toISOString().slice(0, 10)}.jpg`;
          const [{ persistentUri }, cloudRes] = await Promise.all([
            readFileForPreview(asset.uri, undefined, asset.mimeType, name),
            uploadFileToCloud(asset.uri, name, asset.mimeType || 'image/jpeg'),
          ]);
          setUploading(false);
          if (cloudRes.configured && !cloudRes.url && cloudRes.error) {
            setUploadError(cloudRes.error);
            return;
          }
          onAddAttachment({
            id: `att-${Date.now()}`,
            type: 'image',
            name,
            uri: persistentUri,
            url: cloudRes.url || undefined,
            mimeType: asset.mimeType || 'image/jpeg',
            sizeBytes: asset.fileSize,
            addedAt: new Date().toISOString(),
          });
          resetAndClose();
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission needed', 'Photo library permission is required.');
          return;
        }
        const res = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.85,
        });
        if (!res.canceled && res.assets[0]) {
          setUploadError(null);
          setUploading(true);
          const asset = res.assets[0];
          const name = asset.fileName || `Image_${Date.now().toString().slice(-4)}.jpg`;
          const [{ persistentUri }, cloudRes] = await Promise.all([
            readFileForPreview(asset.uri, undefined, asset.mimeType, name),
            uploadFileToCloud(asset.uri, name, asset.mimeType || 'image/jpeg'),
          ]);
          setUploading(false);
          if (cloudRes.configured && !cloudRes.url && cloudRes.error) {
            setUploadError(cloudRes.error);
            return;
          }
          onAddAttachment({
            id: `att-${Date.now()}`,
            type: 'image',
            name,
            uri: persistentUri,
            url: cloudRes.url || undefined,
            mimeType: asset.mimeType || 'image/jpeg',
            sizeBytes: asset.fileSize,
            addedAt: new Date().toISOString(),
          });
          resetAndClose();
        }
      }
    } catch {
      setUploading(false);
      Alert.alert('Image Error', 'Could not select image.');
    }
  };

  const handleSaveLink = () => {
    let url = linkUrl.trim();
    if (!url) {
      Alert.alert('Enter a link', 'Please enter a valid URL.');
      return;
    }
    if (!/^https?:\/\//i.test(url)) {
      url = `https://${url}`;
    }
    onAddAttachment({
      id: `att-${Date.now()}`,
      type: 'link',
      name: linkTitle.trim() || url.replace(/^https?:\/\//i, ''),
      url,
      addedAt: new Date().toISOString(),
    });
    resetAndClose();
  };

  const handleSaveDoc = () => {
    const titleVal = docTitle.trim() || 'Untitled Document';
    onAddAttachment({
      id: `att-${Date.now()}`,
      type: 'doc',
      name: titleVal.endsWith('.docx') ? titleVal : `${titleVal}.docx`,
      docContent: docBody.trim() || '(Empty document)',
      addedAt: new Date().toISOString(),
    });
    resetAndClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={resetAndClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={resetAndClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />

          {uploading ? (
            <View style={styles.uploadingBox}>
              <ActivityIndicator size="large" color={COLORS.googleBlue} />
              <Text style={styles.uploadingText}>Uploading file to cloud...</Text>
            </View>
          ) : mode === 'menu' && (
            <>
              <Text style={styles.sheetTitle}>{title}</Text>
              {!!uploadError && (
                <View style={styles.uploadErrorBox}>
                  <MaterialIcons name="error-outline" size={18} color={COLORS.googleRed} />
                  <Text style={styles.uploadErrorText}>{uploadError}</Text>
                </View>
              )}
              <View style={styles.grid}>
                <SheetOption
                  icon="file-upload"
                  label="Upload file"
                  color="#1A73E8"
                  onPress={handlePickDocument}
                />
                <SheetOption
                  icon="photo-library"
                  label="Upload photo"
                  color="#137333"
                  onPress={() => handlePickImage(false)}
                />
                <SheetOption
                  icon="photo-camera"
                  label="Take photo"
                  color="#E37400"
                  onPress={() => handlePickImage(true)}
                />
                <SheetOption
                  icon="link"
                  label="Insert link"
                  color="#7627BB"
                  onPress={() => setMode('link')}
                />
                <SheetOption
                  icon="description"
                  label="Create doc"
                  color="#1967D2"
                  onPress={() => setMode('doc')}
                />
              </View>
            </>
          )}

          {mode === 'link' && (
            <View style={styles.form}>
              <View style={styles.formHeader}>
                <TouchableOpacity onPress={() => setMode('menu')}>
                  <MaterialIcons name="arrow-back" size={22} color={COLORS.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.formTitle}>Add link</Text>
                <View style={{ width: 22 }} />
              </View>
              <TextInput
                style={styles.input}
                placeholder="https://github.com/..."
                placeholderTextColor={COLORS.textTertiary}
                value={linkUrl}
                onChangeText={setLinkUrl}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                autoFocus
              />
              <TextInput
                style={styles.input}
                placeholder="Link label (optional)"
                placeholderTextColor={COLORS.textTertiary}
                value={linkTitle}
                onChangeText={setLinkTitle}
              />
              <View style={styles.formActions}>
                <TouchableOpacity onPress={resetAndClose} style={styles.textBtn}>
                  <Text style={styles.textBtnLabel}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleSaveLink} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnLabel}>Add</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {mode === 'doc' && (
            <View style={styles.form}>
              <View style={styles.formHeader}>
                <TouchableOpacity onPress={() => setMode('menu')}>
                  <MaterialIcons name="arrow-back" size={22} color={COLORS.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.formTitle}>New Google Doc</Text>
                <View style={{ width: 22 }} />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Document title"
                placeholderTextColor={COLORS.textTertiary}
                value={docTitle}
                onChangeText={setDocTitle}
                autoFocus
              />
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Write your submission notes or answers here..."
                placeholderTextColor={COLORS.textTertiary}
                value={docBody}
                onChangeText={setDocBody}
                multiline
                textAlignVertical="top"
              />
              <View style={styles.formActions}>
                <TouchableOpacity onPress={resetAndClose} style={styles.textBtn}>
                  <Text style={styles.textBtnLabel}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleSaveDoc} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnLabel}>Attach Doc</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const SheetOption: React.FC<{
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  color: string;
  onPress: () => void;
}> = ({ icon, label, color, onPress }) => (
  <TouchableOpacity style={styles.optionItem} onPress={onPress} activeOpacity={0.7}>
    <View style={styles.optionCircle}>
      <MaterialIcons name={icon} size={24} color={color} />
    </View>
    <Text style={styles.optionLabel}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  overlay: {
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
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 32,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 20,
  },
  uploadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 44,
  },
  uploadingText: {
    marginTop: 14,
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  uploadErrorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.googleRedLight,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  uploadErrorText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.googleRed,
    lineHeight: 18,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  optionItem: {
    width: '33.33%',
    alignItems: 'center',
    marginBottom: 20,
  },
  optionCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    backgroundColor: COLORS.surfaceVariant,
  },
  optionLabel: {
    fontSize: 13,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  form: {
    paddingTop: 4,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  formTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  textArea: {
    height: 120,
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  textBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 8,
  },
  textBtnLabel: {
    color: COLORS.textSecondary,
    fontWeight: '600',
    fontSize: 14,
  },
  primaryBtn: {
    backgroundColor: COLORS.googleBlue,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 6,
  },
  primaryBtnLabel: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
});
