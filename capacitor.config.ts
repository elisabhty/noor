import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.hormend.noor',
  appName: 'Noor',
  webDir: 'dist',
  backgroundColor: '#0b1f1e',
  ios: { backgroundColor: '#0b1f1e', contentInset: 'never', handleApplicationNotifications: false }, // les rappels sont gérés par NoorPlanner.swift
};

export default config;
