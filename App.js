import 'react-native-gesture-handler';
import React from 'react';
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
        options={({ route }) => ({
          title: route.params?.word
            ? route.params.word.charAt(0).toUpperCase() + route.params.word.slice(1)
            : 'Definition',
        })}
      />
    </Stack.Navigator>
  );
}

export default function App() {
  return (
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
  );
}
