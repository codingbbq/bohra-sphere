import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  StatusBar,
} from 'react-native';
import * as Haptics from 'expo-haptics';

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'tasbeeh'>('home');
  const [tasbeehCount, setTasbeehCount] = useState(0);
  const targetCount = 100;

  const handleTasbeehTap = () => {
    // Haptic feedback for tactile feel
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (e) {
      // fallback if haptics unavailable in simulator
    }
    setTasbeehCount((prev) => (prev + 1 > targetCount ? 1 : prev + 1));
  };

  const resetCount = () => {
    setTasbeehCount(0);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1b4d3e" />

      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerSubtitle}>28 JUMADA AL-AWWAL 1448</Text>
          <Text style={styles.headerTitle}>Bohra Sphere</Text>
        </View>
        <View style={styles.noorPointsPill}>
          <Text style={styles.noorPointsText}>✨ 180 NP</Text>
        </View>
      </View>

      {/* Main Content Area */}
      <ScrollView contentContainerStyle={styles.content}>
        {activeTab === 'home' ? (
          <View>
            {/* Next Prayer Hero Card */}
            <View style={styles.heroCard}>
              <View style={styles.badgeRow}>
                <View style={styles.activeBadge}>
                  <Text style={styles.activeBadgeText}>NEXT PRAYER</Text>
                </View>
                <Text style={styles.streakText}>🔥 7 Day Streak</Text>
              </View>
              <Text style={styles.prayerName}>Maghrib</Text>
              <Text style={styles.prayerTime}>06:35 PM</Text>
              <Text style={styles.countdown}>in 42 minutes</Text>
            </View>

            {/* Today's Prayers Timeline */}
            <Text style={styles.sectionTitle}>Today's Salat (Fatemi)</Text>
            <View style={styles.timingsList}>
              {[
                { name: 'Fajr', time: '05:32 AM', done: true },
                { name: 'Zohr', time: '12:42 PM', done: true },
                { name: 'Asr', time: '04:05 PM', done: true },
                { name: 'Maghrib', time: '06:35 PM', done: false, current: true },
                { name: 'Isha', time: '07:48 PM', done: false },
              ].map((p, index) => (
                <View
                  key={index}
                  style={[
                    styles.prayerRow,
                    p.current && styles.prayerRowActive,
                  ]}
                >
                  <View style={styles.prayerRowLeft}>
                    <Text style={styles.checkIcon}>{p.done ? '✓' : '○'}</Text>
                    <Text style={[styles.prayerRowName, p.current && styles.boldText]}>
                      {p.name}
                    </Text>
                  </View>
                  <Text style={[styles.prayerRowTime, p.current && styles.boldText]}>
                    {p.time}
                  </Text>
                </View>
              ))}
            </View>

            {/* Upcoming Bohra Miqaat Card */}
            <View style={styles.miqaatCard}>
              <Text style={styles.miqaatTag}>UPCOMING MIQAAT</Text>
              <Text style={styles.miqaatTitle}>Milad Imam uz Zaman SA</Text>
              <Text style={styles.miqaatDate}>4 Jumada al-Ukhra 1448</Text>
            </View>
          </View>
        ) : (
          <View style={styles.tasbeehContainer}>
            {/* Tasbeeh Info */}
            <View style={styles.tasbeehCard}>
              <Text style={styles.tasbeehTag}>TASBEEH OF THE DAY</Text>
              <Text style={styles.arabicText}>اللّهُمّ صَلّ عَلَى مُحَمّدٍ وَآلِ مُحَمّدٍ</Text>
              <Text style={styles.transliteration}>
                Allahumma salle ala Muhammadin wa Aale Muhammad
              </Text>
              <Text style={styles.meaning}>
                O Allah, bless Muhammad and the Family of Muhammad
              </Text>
            </View>

            {/* Circular Counter */}
            <View style={styles.counterCircle}>
              <Text style={styles.counterNumber}>{tasbeehCount}</Text>
              <Text style={styles.counterTarget}>/ {targetCount}</Text>
            </View>

            {/* Tap Button (Duolingo 3D Style) */}
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.chunkyButton}
              onPress={handleTasbeehTap}
            >
              <Text style={styles.chunkyButtonText}>TAP TO COUNT</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.resetButton} onPress={resetCount}>
              <Text style={styles.resetButtonText}>Reset Counter</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={[styles.navItem, activeTab === 'home' && styles.navItemActive]}
          onPress={() => setActiveTab('home')}
        >
          <Text style={styles.navIcon}>🕌</Text>
          <Text style={[styles.navLabel, activeTab === 'home' && styles.navLabelActive]}>
            Home
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navItem, activeTab === 'tasbeeh' && styles.navItemActive]}
          onPress={() => setActiveTab('tasbeeh')}
        >
          <Text style={styles.navIcon}>📿</Text>
          <Text style={[styles.navLabel, activeTab === 'tasbeeh' && styles.navLabelActive]}>
            Tasbeeh
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f6f7f6',
  },
  header: {
    backgroundColor: '#1b4d3e',
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerSubtitle: {
    color: '#d8f3dc',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
  },
  noorPointsPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  noorPointsText: {
    color: '#f4a261',
    fontWeight: '800',
    fontSize: 13,
  },
  content: {
    padding: 18,
    paddingBottom: 80,
  },
  heroCard: {
    backgroundColor: '#1b4d3e',
    borderRadius: 20,
    padding: 22,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  activeBadge: {
    backgroundColor: '#2d6a4f',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activeBadgeText: {
    color: '#d8f3dc',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  streakText: {
    color: '#f4a261',
    fontWeight: '700',
    fontSize: 12,
  },
  prayerName: {
    color: '#ffffff',
    fontSize: 32,
    fontWeight: '800',
  },
  prayerTime: {
    color: '#f4a261',
    fontSize: 24,
    fontWeight: '700',
    marginTop: 2,
  },
  countdown: {
    color: '#d8f3dc',
    fontSize: 13,
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1b4d3e',
    marginBottom: 12,
  },
  timingsList: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  prayerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  prayerRowActive: {
    backgroundColor: '#d8f3dc',
  },
  prayerRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkIcon: {
    fontSize: 16,
    color: '#2d6a4f',
    fontWeight: '700',
  },
  prayerRowName: {
    fontSize: 15,
    color: '#374151',
  },
  prayerRowTime: {
    fontSize: 15,
    color: '#6b7280',
  },
  boldText: {
    fontWeight: '800',
    color: '#1b4d3e',
  },
  miqaatCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 18,
    borderLeftWidth: 4,
    borderLeftColor: '#f4a261',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  miqaatTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#f4a261',
    letterSpacing: 0.5,
  },
  miqaatTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1b4d3e',
    marginTop: 4,
  },
  miqaatDate: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  tasbeehContainer: {
    alignItems: 'center',
  },
  tasbeehCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginBottom: 24,
  },
  tasbeehTag: {
    fontSize: 11,
    fontWeight: '800',
    color: '#2d6a4f',
    letterSpacing: 1,
    marginBottom: 10,
  },
  arabicText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1b4d3e',
    textAlign: 'center',
    marginBottom: 8,
  },
  transliteration: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4b5563',
    textAlign: 'center',
    marginBottom: 4,
  },
  meaning: {
    fontSize: 12,
    color: '#9ca3af',
    textAlign: 'center',
  },
  counterCircle: {
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 8,
    borderColor: '#2d6a4f',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  counterNumber: {
    fontSize: 48,
    fontWeight: '900',
    color: '#1b4d3e',
  },
  counterTarget: {
    fontSize: 14,
    color: '#9ca3af',
    fontWeight: '600',
  },
  chunkyButton: {
    backgroundColor: '#2d6a4f',
    width: '100%',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    borderBottomWidth: 5,
    borderBottomColor: '#1b4d3e',
    marginTop: 10,
  },
  chunkyButtonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 1,
  },
  resetButton: {
    marginTop: 16,
    padding: 8,
  },
  resetButtonText: {
    color: '#9ca3af',
    fontSize: 13,
    fontWeight: '600',
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 64,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navItemActive: {
    borderTopWidth: 3,
    borderTopColor: '#1b4d3e',
  },
  navIcon: {
    fontSize: 18,
  },
  navLabel: {
    fontSize: 11,
    color: '#9ca3af',
    fontWeight: '600',
    marginTop: 2,
  },
  navLabelActive: {
    color: '#1b4d3e',
    fontWeight: '800',
  },
});
