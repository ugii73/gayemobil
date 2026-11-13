import { router, useFocusEffect } from 'expo-router';
import { Typography } from '@/constants/theme';
import { getHomeData, type HomeData, type RecentSale } from '@/services/home';
import { subscribeToSales } from '@/services/sale-refresh';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const BLUE = '#0865F5';
const MUTED = '#647087';
const money = (amount: number) => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(amount);
const saleTime = (soldAt: string) => new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'Europe/Istanbul', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
}).format(new Date(soldAt));

function formatTurkishDate(date: Date) {
  const parts = new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'long',
    timeZone: 'Europe/Istanbul',
  }).formatToParts(date);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase('tr-TR') + text.slice(1);

  return `${value('day')} ${capitalize(value('month'))} ${value('year')}, ${capitalize(value('weekday'))}`;
}

function RecentSaleRow({ sale }: { sale: RecentSale }) {
  return <View style={styles.saleRow}>
    <View style={styles.saleIdentity}>
      <Text style={styles.saleName} numberOfLines={1}>{sale.items.map((item) => item.name).join(', ') || 'Ürün bilgisi yok'}</Text>
      <Text style={styles.saleDetail} numberOfLines={2}>{sale.items.map((item) => `${item.quantity} adet · ${item.unitPrice === null ? 'Fiyat yok' : money(item.unitPrice)}`).join('  •  ')}</Text>
      <Text style={styles.saleDetail}>{saleTime(sale.soldAt)}</Text>
    </View>
    <Text style={styles.saleAmount} numberOfLines={1} adjustsFontSizeToFit>{money(sale.totalAmount)}</Text>
  </View>;
}

function StatisticCard({
  value,
  label,
  icon,
}: {
  value: string;
  label: string;
  icon: { ios: 'cart' | 'square.stack.3d.up'; android: 'shopping_cart' | 'inventory_2'; web: 'shopping_cart' | 'inventory_2' };
}) {
  return (
    <View style={styles.statCard}>
      <View style={styles.iconTile}>
        <SymbolView name={icon} size={30} tintColor="#0B4B9A" />
      </View>
      <View style={styles.statText}>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>
          {label}
        </Text>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const requestId = useRef(0);
  const load = useCallback(async (pull = false) => {
    const currentRequest = ++requestId.current;
    if (pull) setRefreshing(true);
    else setLoading(true);
    setError(false);
    try {
      const next = await getHomeData();
      if (currentRequest === requestId.current) setData(next);
    } catch (loadError) {
      console.error('Ana Sayfa verileri alınamadı:', loadError);
      if (currentRequest === requestId.current) setError(true);
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void load();
    return () => { requestId.current += 1; };
  }, [load]));
  useEffect(() => subscribeToSales(() => { void load(); }), [load]);

  const today = formatTurkishDate(data?.today ?? new Date());

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { void load(true); }} tintColor={BLUE} colors={[BLUE]} />}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>STOKAPP</Text>
            <Text style={styles.pageTitle}>Ana Sayfa</Text>
            <Text style={styles.date}>{today}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Bildirimler"
            disabled
            style={styles.notificationButton}>
            <SymbolView
              name={{ ios: 'bell', android: 'notifications_none', web: 'notifications_none' }}
              size={27}
              tintColor="#394A64"
            />
          </Pressable>
        </View>

        <View style={styles.revenueCard}>
          <Image
            source={require('@/assets/images/revenue-gradient.png')}
            resizeMode="stretch"
            style={styles.revenueImage}
          />
          <View>
            <Text style={styles.revenueLabel}>Bugünkü Ciro</Text>
            <Text style={styles.revenueValue}>{data ? money(data.revenue) : '—'}</Text>
          </View>
          <SymbolView
            name={{ ios: 'chart.bar.fill', android: 'bar_chart', web: 'bar_chart' }}
            size={66}
            tintColor="#A6D2FF"
          />
        </View>

        <View style={styles.statistics}>
          <StatisticCard
            value={data ? String(data.saleCount) : '—'}
            label="Bugünkü Satış"
            icon={{ ios: 'cart', android: 'shopping_cart', web: 'shopping_cart' }}
          />
          <StatisticCard
            value={data ? String(data.productCount) : '—'}
            label="Kayıtlı Ürün"
            icon={{ ios: 'square.stack.3d.up', android: 'inventory_2', web: 'inventory_2' }}
          />
        </View>

        <View style={styles.salesCard}>
          <View style={styles.salesHeader}>
            <Text style={styles.sectionTitle}>Son Satışlar</Text>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.navigate('/gecmis')}
              style={styles.seeAll}>
              <Text style={styles.seeAllText}>Tümünü Gör</Text>
              <SymbolView
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                size={17}
                tintColor={BLUE}
              />
            </Pressable>
          </View>
          {loading && !data ? <View style={styles.emptySales}><ActivityIndicator color={BLUE} /></View>
            : error ? <View style={styles.emptySales}>
              <Text style={styles.emptyText}>Veriler yüklenemedi. Bağlantınızı veya erişim yetkinizi kontrol edin.</Text>
              <Pressable accessibilityRole="button" onPress={() => { void load(); }}><Text style={styles.retryText}>Tekrar Dene</Text></Pressable>
            </View>
              : data?.recentSales.length ? data.recentSales.map((sale) => <RecentSaleRow key={sale.id} sale={sale} />)
                : <View style={styles.emptySales}><Text style={styles.emptyText}>Henüz satış kaydı bulunmuyor.</Text></View>}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Stok Durumu, Stok ekranına git"
          onPress={() => router.navigate('/stok')}
          style={styles.stockCard}>
          <View style={styles.stockIconTile}>
            <SymbolView
              name={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }}
              size={34}
              tintColor="#0B4B9A"
            />
          </View>
          <View style={styles.stockText}>
            <Text style={styles.stockTitle}>Stok Durumu</Text>
            <Text style={styles.stockDescription}>
              Güncel ürün ve stok bilgilerini görüntüleyin.
            </Text>
          </View>
          <SymbolView
            name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
            size={22}
            tintColor="#42516A"
          />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const cardShadow = {
  shadowColor: '#263B5B',
  shadowOffset: { width: 0, height: 3 },
  shadowOpacity: 0.08,
  shadowRadius: 12,
  elevation: 3,
} as const;

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC' },
  scrollContent: { paddingHorizontal: 16, paddingTop: 22, paddingBottom: 28, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  brand: { color: '#526077', fontSize: 14, fontWeight: '700', letterSpacing: 0.3 },
  pageTitle: { color: '#080C18', ...Typography.pageTitle, marginTop: 7 },
  date: { color: MUTED, ...Typography.body, marginTop: 6 },
  notificationButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#EBEFF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  revenueCard: {
    height: 128,
    borderRadius: 22,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  revenueImage: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: 22 },
  revenueLabel: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  revenueValue: { color: '#FFFFFF', ...Typography.primaryAmount, marginTop: 6 },
  statistics: { flexDirection: 'row', gap: 10 },
  statCard: {
    ...cardShadow,
    flex: 1,
    minWidth: 0,
    minHeight: 88,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconTile: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#E9F1FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statText: { flex: 1, minWidth: 0 },
  statValue: { color: '#080C18', ...Typography.secondaryAmount },
  statLabel: { color: '#34435B', ...Typography.helper, marginTop: 1 },
  salesCard: {
    ...cardShadow,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingTop: 17,
    paddingBottom: 16,
  },
  salesHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { color: '#080C18', ...Typography.sectionTitle },
  seeAll: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: 5 },
  seeAllText: { color: BLUE, fontSize: 14, fontWeight: '600' },
  emptySales: { minHeight: 100, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: MUTED, ...Typography.helper, textAlign: 'center' },
  retryText: { color: BLUE, ...Typography.helper, fontWeight: '700', marginTop: 10 },
  saleRow: { minHeight: 73, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: '#E9EDF3', marginTop: 12, paddingTop: 12 },
  saleIdentity: { flex: 1, minWidth: 0 },
  saleName: { color: '#080C18', ...Typography.productName },
  saleDetail: { color: MUTED, ...Typography.helper, marginTop: 3 },
  saleAmount: { color: '#080C18', fontSize: 16, fontWeight: '700', maxWidth: '36%' },
  stockCard: {
    ...cardShadow,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stockIconTile: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#E9F1FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stockText: { flex: 1 },
  stockTitle: { color: '#080C18', ...Typography.productName },
  stockDescription: { color: MUTED, ...Typography.helper, lineHeight: 19, marginTop: 3 },
});
