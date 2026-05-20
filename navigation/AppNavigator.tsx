import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import InputScreen from '../screens/InputScreen';
import ResultsScreen from '../screens/ResultsScreen';
import SimulationScreen from '../screens/SimulationScreen';
import { RootStackParamList } from '../types/navigation';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  return (
    <Stack.Navigator initialRouteName="Input">
      <Stack.Screen 
        name="Input" 
        component={InputScreen} 
        options={{ headerShown: false }} 
      />
      <Stack.Screen 
        name="ResultsScreen" 
        component={ResultsScreen} 
        options={{ title: 'Analysis Results', headerBackTitle: 'Back' }} 
      />
      <Stack.Screen 
        name="SimulationScreen" 
        component={SimulationScreen} 
        options={{ title: 'Action Simulation', headerBackTitle: 'Back' }} 
      />
    </Stack.Navigator>
  );
}
