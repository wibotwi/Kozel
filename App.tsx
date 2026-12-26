import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GameTableScreen } from './src/screens/GameTableScreen';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <GameTableScreen />
    </SafeAreaProvider>
  );
}
