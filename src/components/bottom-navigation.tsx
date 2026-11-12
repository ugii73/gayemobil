import { usePathname } from 'expo-router';
import { Tabs, TabList, TabSlot, TabTrigger } from 'expo-router/ui';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const BLUE = '#0865F5';
const GRAY = '#6B7280';

const tabs = [
  { name: 'home', href: '/', label: 'Ana Sayfa', icon: { ios: 'house.fill', android: 'home', web: 'home' } },
  { name: 'stock', href: '/stok', label: 'Stok', icon: { ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' } },
  { name: 'barcode', href: '/barkod', label: 'Barkod', icon: { ios: 'barcode.viewfinder', android: 'barcode_scanner', web: 'barcode_scanner' } },
  { name: 'revenue', href: '/ciro', label: 'Ciro', icon: { ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' } },
  { name: 'history', href: '/gecmis', label: 'Geçmiş', icon: { ios: 'clock.arrow.circlepath', android: 'history', web: 'history' } },
] as const;

export function BottomNavigation() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 8);
  const hideBar = pathname === '/barkod';

  return (
    <Tabs style={styles.container}>
      <TabSlot style={[styles.content, { marginBottom: hideBar ? 0 : 112 + bottom }]} />
      <View pointerEvents="none" style={[styles.bar, { bottom }, hideBar && styles.hidden]} />
      <TabList style={[styles.list, { bottom }, hideBar && styles.hidden]}>
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          const central = tab.name === 'barcode';

          return (
            <TabTrigger
              key={tab.name}
              name={tab.name}
              href={tab.href}
              accessibilityLabel={tab.label}
              style={[styles.tab, central && styles.centralTab]}>
              {central ? (
                <View style={styles.barcodeButton}>
                  <SymbolView name={tab.icon} size={40} tintColor="#FFFFFF" />
                  <Text style={styles.barcodeLabel}>{tab.label}</Text>
                </View>
              ) : (
                <>
                  <SymbolView name={tab.icon} size={29} tintColor={active ? BLUE : GRAY} />
                  <Text style={[styles.label, active && styles.activeLabel]} numberOfLines={1}>
                    {tab.label}
                  </Text>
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
    left: 8,
    right: 8,
    height: 78,
    borderRadius: 34,
    backgroundColor: '#FFFFFF',
    shadowColor: '#172337',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.13,
    shadowRadius: 12,
    elevation: 7,
  },
  list: {
    position: 'absolute',
    left: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    height: 112,
  },
  tab: {
    flex: 1,
    height: 78,
    marginTop: 34,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  centralTab: {
    height: 112,
    marginTop: 0,
    zIndex: 1,
  },
  barcodeButton: {
    width: '100%',
    maxWidth: 82,
    height: 96,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#10243D',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    backgroundColor: BLUE,
    shadowColor: '#0A3F95',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 9,
  },
  barcodeLabel: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  label: {
    color: GRAY,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  activeLabel: {
    color: BLUE,
  },
  hidden: {
    display: 'none',
  },
});
