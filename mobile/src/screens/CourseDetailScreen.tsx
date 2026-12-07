import React from 'react';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity } from 'react-native';
import { Colors } from '../styles/theme';
import { COURSES } from '../data/courses';

export default function CourseDetailScreen({ route, navigation }: { route: any; navigation: any }) {
  const { courseId } = route.params || {};
  const course = COURSES.find((c) => c.id === courseId) || COURSES[0];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerBox}>
        <Text style={styles.category}>{course.category}</Text>
        <Text style={styles.title}>{course.title}</Text>
        <Text style={styles.desc}>{course.description}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Key Syllabus &amp; Topics</Text>
        {course.syllabus.map((item, index) => (
          <View key={index} style={styles.syllabusItem}>
            <Text style={styles.syllabusNum}>{index + 1}</Text>
            <Text style={styles.syllabusText}>{item}</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity
        style={styles.btnInquiry}
        onPress={() => navigation.navigate('Contact', { courseName: course.title })}
      >
        <Text style={styles.btnInquiryText}>Enquire About This Course</Text>
      </TouchableOpacity>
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
  headerBox: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  category: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  title: {
    color: Colors.white,
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  desc: {
    color: Colors.border,
    fontSize: 14,
    lineHeight: 20,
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
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 14,
  },
  syllabusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  syllabusNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.background,
    color: Colors.accent,
    textAlign: 'center',
    lineHeight: 26,
    fontWeight: 'bold',
    marginRight: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  syllabusText: {
    fontSize: 14,
    color: Colors.text,
    flex: 1,
  },
  btnInquiry: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  btnInquiryText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
});
