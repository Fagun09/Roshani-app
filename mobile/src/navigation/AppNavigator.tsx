import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text, View, Image } from 'react-native';

import HomeScreen from '../screens/HomeScreen';
import CoursesScreen from '../screens/CoursesScreen';
import CourseDetailScreen from '../screens/CourseDetailScreen';
import ServicesScreen from '../screens/ServicesScreen';
import ContactScreen from '../screens/ContactScreen';
import PortalScreen from '../screens/PortalScreen';
import { Colors } from '../styles/theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function CoursesStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="CoursesList" component={CoursesScreen} />
      <Stack.Screen name="CourseDetail" component={CourseDetailScreen} />
    </Stack.Navigator>
  );
}

const renderHeaderLogo = () => (
  <View style={{ marginLeft: 12, marginRight: 6, width: 32, height: 32, borderRadius: 16, backgroundColor: '#ffffff', justifyContent: 'center', alignItems: 'center', overflow: 'hidden', borderWidth: 1, borderColor: '#D8CEBE' }}>
    <Image source={require('../../assets/logo.png')} style={{ width: 26, height: 26, resizeMode: 'contain' }} />
  </View>
);

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerStyle: { backgroundColor: Colors.primary },
          headerTintColor: Colors.white,
          headerTitleStyle: { fontWeight: 'bold' },
          headerLeft: renderHeaderLogo,
          tabBarStyle: { backgroundColor: Colors.card, borderTopColor: Colors.border, height: 60, paddingBottom: 8 },
          tabBarActiveTintColor: Colors.accent,
          tabBarInactiveTintColor: Colors.muted,
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
          tabBarIcon: ({ color, size }) => {
            let label = '🏠';
            if (route.name === 'Courses') label = '📚';
            else if (route.name === 'Services') label = '⚙️';
            else if (route.name === 'Contact') label = '✉️';
            else if (route.name === 'Portal') label = '🔐';
            return <Text style={{ fontSize: size }}>{label}</Text>;
          },
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Roshani' }} />
        <Tab.Screen name="Courses" component={CoursesStack} options={{ title: 'Courses' }} />
        <Tab.Screen name="Services" component={ServicesScreen} options={{ title: 'Services' }} />
        <Tab.Screen name="Contact" component={ContactScreen} options={{ title: 'Inquiry' }} />
        <Tab.Screen name="Portal" component={PortalScreen} options={{ title: 'Portal' }} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
