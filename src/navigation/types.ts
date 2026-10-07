import {
  NavigationProp,
  NavigatorScreenParams,
  useNavigation,
} from '@react-navigation/native';

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  Dish: { id: string };
  Cart: undefined;
  Checkout: undefined;
  OrderDetail: { id: string };
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
  Favorites: undefined;
  Addresses: undefined;
  Profile: undefined;
  Contact: undefined;
  Staff: undefined;
  Inventory: undefined;
  Coupons: undefined;
  Payments: undefined;
  Reports: undefined;
  Users: undefined;
  Settings: undefined;
};

export type TabParamList = {
  Home: undefined;
  Menu: undefined;
  Orders: undefined;
  Account: undefined;
};

export function useAppNav() {
  return useNavigation<NavigationProp<RootStackParamList>>();
}
