import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Constants from 'expo-constants';

const SERVER_URL = (() => {
  const debuggerHost = Constants.manifest?.debuggerHost;
  if (debuggerHost) {
    const ip = debuggerHost.split(':')[0];
    const isAndroid = Platform.OS === 'android';
    // Use Android emulator special address if needed
    const hostIp = isAndroid && (ip === '127.0.0.1' || ip === 'localhost') ? '10.0.2.2' : ip;
    return `http://${hostIp}:8000`;
  }
  // Fallback to localhost for web/debug
  return 'http://localhost:8000';
})();

// Define the navigation stack param list
type RootStackParamList = {
  Input: undefined;
  ResultsScreen: { results: any };
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Input'>;

const LOADING_STAGES = [
  'Extracting...',
  'Analyzing...',
  'Planning actions...',
  'Ready'
];

export default function InputScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [activeTab, setActiveTab] = useState<'paste' | 'upload'>('paste');
  const [inputText, setInputText] = useState('');
  const [selectedFile, setSelectedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loadingStageIndex, setLoadingStageIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Simulate loading stages progression
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isAnalyzing) {
      interval = setInterval(() => {
        setLoadingStageIndex((prev) => {
          if (prev < LOADING_STAGES.length - 1) {
            return prev + 1;
          }
          return prev;
        });
      }, 1500);
    } else {
      setLoadingStageIndex(0);
    }
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  const handleDocumentPick = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setSelectedFile(result.assets[0]);
        setErrorMessage(null);
      }
    } catch (err) {
      console.error('Error picking document:', err);
    }
  };

  const handleAnalyze = async () => {
    setErrorMessage(null);
    setIsAnalyzing(true);
    setLoadingStageIndex(0);

    try {
      const payloadText = activeTab === 'paste' ? inputText : `[PDF File: ${selectedFile?.name}]`;

      console.log('Attempting request to', SERVER_URL);
      const response = await fetch(`${SERVER_URL}/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ report_text: payloadText }),
      });
      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Analysis failed (${response.status}): ${errText}`);
      }

      const data = await response.json();
      
      // Wait for the "Ready" stage just for UX if it hasn't reached there yet
      setTimeout(() => {
        setIsAnalyzing(false);
        navigation.navigate('ResultsScreen', { results: data });
      }, 500);

    } catch (error) {
      setIsAnalyzing(false);
      setErrorMessage(error instanceof Error ? error.message : 'An unknown error occurred.');
    }
  };

  const isSubmitDisabled = activeTab === 'paste' 
    ? inputText.trim().length === 0 
    : selectedFile === null;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.appName}>MediChain AI</Text>
            <Text style={styles.subtitle}>Supply Chain Intelligence</Text>
          </View>

          {/* Tabs */}
          <View style={styles.tabContainer}>
            <TouchableOpacity 
              style={[styles.tab, activeTab === 'paste' && styles.activeTab]}
              onPress={() => setActiveTab('paste')}
            >
              <Text style={[styles.tabText, activeTab === 'paste' && styles.activeTabText]}>Paste Report</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.tab, activeTab === 'upload' && styles.activeTab]}
              onPress={() => setActiveTab('upload')}
            >
              <Text style={[styles.tabText, activeTab === 'upload' && styles.activeTabText]}>Upload PDF</Text>
            </TouchableOpacity>
          </View>

          {/* Input Area */}
          <View style={styles.inputContainer}>
            {activeTab === 'paste' ? (
              <TextInput
                style={styles.textInput}
                multiline
                placeholder={"e.g., Temperature excursion detected in Shipment 492 (Vaccines). Duration: 4 hours. Current temp: 8°C. Destination: Berlin Hub..."}
                placeholderTextColor="#999"
                value={inputText}
                onChangeText={(text) => {
                  setInputText(text);
                  setErrorMessage(null);
                }}
                textAlignVertical="top"
              />
            ) : (
              <View style={styles.uploadContainer}>
                <TouchableOpacity style={styles.uploadButton} onPress={handleDocumentPick}>
                  <Text style={styles.uploadButtonText}>
                    {selectedFile ? 'Select Different File' : 'Choose PDF File'}
                  </Text>
                </TouchableOpacity>
                {selectedFile && (
                  <Text style={styles.fileName}>{selectedFile.name}</Text>
                )}
              </View>
            )}
          </View>

          {/* Action Area */}
          <View style={styles.actionContainer}>
            {isAnalyzing ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="#1D9E75" />
                <Text style={styles.loadingText}>{LOADING_STAGES[loadingStageIndex]}</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.analyzeButton, isSubmitDisabled && styles.analyzeButtonDisabled]}
                onPress={handleAnalyze}
                disabled={isSubmitDisabled}
              >
                <Text style={styles.analyzeButtonText}>Analyze Report</Text>
              </TouchableOpacity>
            )}

            {errorMessage && (
              <Text style={styles.errorText}>{errorMessage}</Text>
            )}

            {/* Info Chips */}
            <View style={styles.chipsContainer}>
              <View style={styles.chip}>
                <Text style={styles.chipText}>Powered by Gemini 3</Text>
              </View>
              <View style={styles.chip}>
                <Text style={styles.chipText}>4 agents</Text>
              </View>
              <View style={styles.chip}>
                <Text style={styles.chipText}>Real-time execution</Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  scrollContent: {
    padding: 24,
    flexGrow: 1,
  },
  header: {
    marginTop: 20,
    marginBottom: 32,
  },
  appName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  tabContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    backgroundColor: '#EEEEEE',
    borderRadius: 8,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
  },
  activeTab: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeTabText: {
    color: '#111',
  },
  inputContainer: {
    marginBottom: 24,
  },
  textInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 16,
    height: 220,
    fontSize: 15,
    color: '#333',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  uploadContainer: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderStyle: 'dashed',
    borderRadius: 12,
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  uploadButton: {
    backgroundColor: '#F0F0F0',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginBottom: 12,
  },
  uploadButtonText: {
    color: '#333',
    fontSize: 15,
    fontWeight: '500',
  },
  fileName: {
    color: '#1D9E75',
    fontSize: 14,
    textAlign: 'center',
  },
  actionContainer: {
    marginTop: 'auto',
    paddingBottom: 20,
  },
  analyzeButton: {
    backgroundColor: '#1D9E75',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  analyzeButtonDisabled: {
    backgroundColor: '#A5D6C5',
  },
  analyzeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flexDirection: 'row',
    backgroundColor: '#E8F5F1',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1D9E75',
  },
  loadingText: {
    color: '#1D9E75',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
  errorText: {
    color: '#D32F2F',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  chip: {
    backgroundColor: '#EAEAEA',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 16,
  },
  chipText: {
    fontSize: 12,
    color: '#555',
  },
});
