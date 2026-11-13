import { usePathname } from 'expo-router';
import { Tabs, TabList, TabSlot, TabTrigger } from 'expo-router/ui';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const BLUE = '#0865F5';
const GRAY = '#7B8493';

const tabs = [
  { name: 'home', href: '/', label: 'Ana Sayfa', icon: { ios: 'house', android: 'home', web: 'home' } },
  { name: 'stock', href: '/stok', label: 'Stok', icon: { ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' } },
  { name: 'barcode', href: '/barkod', label: 'Barkod', icon: { ios: 'barcode.viewfinder', android: 'barcode_scanner', web: 'barcode_scanner' } },
  { name: 'revenue', href: '/ciro', label: 'Ciro', icon: { ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' } },
  { name: 'history', href: '/gecmis', label: 'Geçmiş', icon: { ios: 'clock.arrow.circlepath', android: 'history', web: 'history' } },
] as const;

export function BottomNavigation() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const hideBar = pathname === '/barkod';

  return (
    <Tabs style={styles.container}>
      <TabSlot style={[styles.content, { marginBottom: hideBar ? 0 : 76 + insets.bottom }]} />
      <View pointerEvents="none" style={[styles.bar, { height: 76 + insets.bottom }, hideBar && styles.hidden]} />
      <TabList style={[styles.list, { bottom: insets.bottom }, hideBar && styles.hidden]}>
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          const central = tab.name === 'barcode';

          return (
            <TabTrigger
              key={tab.name}
              name={tab.name}
              href={tab.href}
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: active }}
              style={[styles.tab, central && styles.centralTab]}>
              {central ? (
                <View style={styles.barcodeButton}>
                  <SymbolView name={tab.icon} size={32} tintColor="#FFFFFF" />
                </View>
              ) : (
                <>
                  <SymbolView name={tab.icon} size={24} tintColor={active ? BLUE : GRAY} />
                  <Text style={[styles.label, active && styles.activeLabel]} numberOfLines={1}>
                    {tab.label}
                  </Text>
                  {active && <View style={styles.indicator} />}
                </>
              )}
            </TabTrigger>
          );
        })}
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9FC',
  },
  content: {
    flex: 1,
  },
  bar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: '#FFFFFF',
    shadowColor: '#172337',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.09,
    shadowRadius: 9,
    elevation: 6,
  },
  list: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'stretch',
    height: 76,
  },
  tab: {
    flex: 1,
    minWidth: 0,
    height: 76,
    alignItems: 'center',
    paddingTop: 16,
    gap: 4,
  },
  centralTab: {
    paddingTop: 8,
    zIndex: 1,
  },
  barcodeButton: {
    width: 104,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BLUE,
    shadowColor: BLUE,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.23,
    shadowRadius: 7,
    elevation: 5,
  },
  label: {
    color: GRAY,
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
  },
  activeLabel: {
    color: BLUE,
  },
  indicator: {
    position: 'absolute',
    bottom: 5,
    width: 20,
    height: 3,
    borderRadius: 2,
    backgroundColor: BLUE,
  },
  hidden: {
    display: 'none',
  },
});
