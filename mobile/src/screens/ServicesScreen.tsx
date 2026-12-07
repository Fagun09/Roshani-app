import React from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import { Colors } from '../styles/theme';

export default function ServicesScreen() {
  const services = [
    { title: "Software Solutions", desc: "Enterprise CAD, BIM & engineering software deployment and customization." },
    { title: "Technical Consultancy", desc: "Expert advisory on complex engineering structures, BIM workflows and manufacturing." },
    { title: "Corporate Training", desc: "Customized upskilling programmes for engineering firms and corporate teams." },
    { title: "Design Services", desc: "High-precision architectural modelling, structural detailing and product design." },
  ];

  const methodology = [
    { step: "01", title: "Understand", desc: "Comprehending engineering goals, technical requirements and project constraints." },
    { step: "02", title: "Practise", desc: "Hands-on workstation exercises and guided tool proficiency." },
    { step: "03", title: "Apply", desc: "Real-world project implementation and industry case studies." },
    { step: "04", title: "Review", desc: "Rigorous quality assessment, optimization and mentorship feedback." },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.headerTitle}>Our Services &amp; Methodology</Text>

      {services.map((s, idx) => (
        <View key={idx} style={styles.card}>
          <Text style={styles.cardTitle}>{s.title}</Text>
          <Text style={styles.cardDesc}>{s.desc}</Text>
        </View>
      ))}

      <Text style={[styles.headerTitle, { marginTop: 20 }]}>Four-Stage Training Methodology</Text>
      {methodology.map((m, idx) => (
        <View key={idx} style={styles.methodCard}>
          <Text style={styles.stepNum}>{m.step}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.methodTitle}>{m.title}</Text>
            <Text style={styles.methodDesc}>{m.desc}</Text>
          </View>
        </View>
      ))}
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
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 16,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 6,
  },
  cardDesc: {
    fontSize: 13,
    color: Colors.muted,
  },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  stepNum: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.accent,
    marginRight: 16,
    width: 40,
  },
  methodTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 4,
  },
  methodDesc: {
    fontSize: 12,
    color: Colors.muted,
  },
});
