import React from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Image } from 'react-native';
import { Colors } from '../styles/theme';

export default function HomeScreen({ navigation }: { navigation: any }) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Roshani Technologies Pvt. Ltd. · Vadodara</Text>
        <Text style={styles.title}>Shaping Tomorrow Through Precision Design &amp; Engineering.</Text>
        <Text style={styles.subtitle}>
          Practical engineering technology solutions, technical consultancy and hands-on CAD, BIM and product design training.
        </Text>
        <View style={styles.ctaRow}>
          <TouchableOpacity
            style={styles.btnPrimary}
            onPress={() => navigation.navigate('Courses')}
          >
            <Text style={styles.btnPrimaryText}>Explore Courses →</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.btnSecondary}
            onPress={() => navigation.navigate('Contact')}
          >
            <Text style={styles.btnSecondaryText}>Contact Our Team</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Draw. Model. Build.</Text>
        <Text style={styles.aboutText}>
          Roshani Technologies is a Vadodara-based engineering and technology partner delivering software solutions, technical consultancy, skilled engineering talent, and practical CAD, BIM and product design training.
        </Text>
        <Text style={styles.address}>
          Technology Park Roshani, near Karelibaug Water Tank, Vadodara, Gujarat, India.
        </Text>
      </View>

      <View style={styles.leadershipCard}>
        <Text style={styles.leadName}>Dipak O Shah</Text>
        <Text style={styles.leadRole}>Founder</Text>
        <Text style={styles.leadDesc}>
          Driving innovation at Roshani Technologies since 1988 across CAD, CAM, CAE, BIM and AR/VR — empowering professionals through continuous learning.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  hero: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
  },
  eyebrow: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  title: {
    color: Colors.white,
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 12,
    lineHeight: 34,
  },
  subtitle: {
    color: Colors.border,
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 20,
  },
  ctaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  btnPrimary: {
    backgroundColor: Colors.accent,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 8,
  },
  btnPrimaryText: {
    color: Colors.white,
    fontWeight: '600',
    fontSize: 14,
  },
  btnSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 8,
  },
  btnSecondaryText: {
    color: Colors.white,
    fontWeight: '600',
    fontSize: 14,
  },
  section: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 10,
  },
  aboutText: {
    fontSize: 14,
    color: Colors.text,
    lineHeight: 22,
    marginBottom: 10,
  },
  address: {
    fontSize: 12,
    color: Colors.muted,
  },
  leadershipCard: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 20,
    borderLeftWidth: 4,
    borderLeftColor: Colors.accent,
  },
  leadName: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
  leadRole: {
    color: Colors.accent,
    fontSize: 13,
    marginBottom: 8,
    fontWeight: '600',
  },
  leadDesc: {
    color: Colors.border,
    fontSize: 13,
    lineHeight: 18,
  },
});
