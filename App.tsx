import React from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from './src/navigation/AppNavigator';
import { BootScreen } from './src/components/ui';
import { AuthProvider, useAuth } from './src/store/auth';
import { CartProvider, useCart } from './src/store/cart';
import { colors } from './src/theme';

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    primary: colors.violet,
    card: colors.surface,
    text: colors.ink,
    border: colors.line,
    notification: colors.violet,
  },
};

function Root() {
  const auth = useAuth();
  const cart = useCart();
  if (!auth.ready || !cart.ready) {
    return <BootScreen />;
  }
  return (
    <NavigationContainer theme={navTheme}>
      <AppNavigator />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <AuthProvider>
        <CartProvider>
          <Root />
        </CartProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
