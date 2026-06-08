import 'react-native-gesture-handler';
import React from 'react';
import { useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createStackNavigator } from '@react-navigation/stack';

import { SearchHistoryProvider } from './src/context/SearchHistoryContext';
import SearchScreen from './src/screens/SearchScreen';
import WordDetailScreen from './src/screens/WordDetailScreen';
import DrawerContent from './src/components/DrawerContent';

const Drawer = createDrawerNavigator();
const Stack = createStackNavigator();

function MainStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#1E3A8A' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Stack.Screen
        name="Search"
        component={SearchScreen}
        options={{ title: 'LexiSearch', headerShown: false }}
      />
      <Stack.Screen
        name="WordDetail"
        component={WordDetailScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}

export default function App() {
  const { height } = useWindowDimensions();

  return (
    <GestureHandlerRootView style={{ flex: 1, height }}>
      <SafeAreaProvider>
        <SearchHistoryProvider>
          <NavigationContainer>
            <Drawer.Navigator
              drawerContent={(props) => <DrawerContent {...props} />}
              screenOptions={{
                headerShown: false,
                drawerStyle: { width: '75%' },
              }}
            >
              <Drawer.Screen name="Main" component={MainStack} />
            </Drawer.Navigator>
          </NavigationContainer>
        </SearchHistoryProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
