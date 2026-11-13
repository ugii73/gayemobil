import { formatPrice, formatStock, LOW_STOCK_THRESHOLD, toStockProduct, type StockProduct } from '@/data/stock-products';
import { getActiveProductById } from '@/services/products';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [product, setProduct] = useState<StockProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const requestId = useRef(0);

  const loadProduct = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError(false);
    try {
      const row = await getActiveProductById(id);
      if (currentRequest === requestId.current) setProduct(row ? toStockProduct(row) : null);
    } catch (loadError) {
      console.error('Ürün detayı alınamadı:', loadError);
      if (currentRequest === requestId.current) {
        setProduct(null);
        setError(true);
      }
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [id]);

  useFocusEffect(useCallback(() => {
    void loadProduct();
    return () => { requestId.current += 1; };
  }, [loadProduct]));

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Geri" onPress={() => router.back()} style={styles.headerButton}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} size={27} tintColor="#101622" />
        </Pressable>
        <Text style={styles.headerTitle}>Ürün Detayı</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Diğer seçenekler" style={styles.headerButton}>
          <SymbolView name={{ ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' }} size={27} tintColor="#101622" />
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.notFound}><ActivityIndicator color="#0865F5" /></View>
      ) : product ? (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <Text style={styles.productName}>{product.name}</Text>
            <Text style={styles.barcode}>{product.barcode ?? ''}</Text>
            <View style={styles.rows}>
              <DetailRow label="Satış Fiyatı" value={formatPrice(product.salePrice)} />
              <DetailRow label="Alış Fiyatı" value={formatPrice(product.purchasePrice)} />
              <DetailRow label="Stok Miktarı" value={formatStock(product.stockQuantity)} />
              <DetailRow label="Kritik Stok" value={`${LOW_STOCK_THRESHOLD} adet`} />
            </View>
          </View>

          <View style={styles.actions}>
            <Pressable accessibilityRole="button" style={[styles.actionButton, styles.primaryAction]}>
              <SymbolView name={{ ios: 'square.3.layers.3d', android: 'layers', web: 'layers' }} size={25} tintColor="#FFFFFF" />
              <Text style={styles.primaryActionText}>Stok Güncelle</Text>
              <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} size={22} tintColor="#FFFFFF" />
            </Pressable>
            <Pressable accessibilityRole="button" style={[styles.actionButton, styles.secondaryAction]}>
              <SymbolView name={{ ios: 'tag', android: 'sell', web: 'sell' }} size={25} tintColor="#101622" />
              <Text style={styles.secondaryActionText}>Fiyat Düzenle</Text>
              <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} size={22} tintColor="#101622" />
            </Pressable>
          </View>
        </ScrollView>
      ) : (
        <View style={styles.notFound}>
          <Text style={styles.notFoundText}>{error ? 'Ürün yüklenemedi. Bağlantınızı kontrol edin.' : 'Ürün bulunamadı.'}</Text>
          {error && <Pressable accessibilityRole="button" onPress={() => { void loadProduct(); }}>
            <Text style={styles.retryText}>Tekrar Dene</Text>
          </Pressable>}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC' },
  header: { height: 78, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerButton: { width: 42, height: 48, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#080C18', fontSize: 21, fontWeight: '800' },
  content: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 30 },
  card: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E7EBF2', borderRadius: 16, paddingHorizontal: 19, paddingTop: 14, paddingBottom: 8 },
  productName: { color: '#080C18', fontSize: 22, fontWeight: '800' },
  barcode: { color: '#46536D', fontSize: 17, marginTop: 3 },
  rows: { marginTop: 16, borderTopWidth: 1, borderTopColor: '#E8ECF2' },
  detailRow: { minHeight: 41, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderBottomWidth: 1, borderBottomColor: '#E8ECF2' },
  rowLabel: { color: '#151A24', fontSize: 16 },
  rowValue: { color: '#080C18', fontSize: 16, fontWeight: '700', textAlign: 'right' },
  actions: { marginTop: 31, gap: 13 },
  actionButton: { height: 53, borderRadius: 14, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 20 },
  primaryAction: { backgroundColor: '#0865F5' },
  secondaryAction: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E7EBF2' },
  primaryActionText: { flex: 1, color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  secondaryActionText: { flex: 1, color: '#080C18', fontSize: 18, fontWeight: '700' },
  notFound: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  notFoundText: { color: '#667189', fontSize: 16 },
  retryText: { color: '#0865F5', fontSize: 16, fontWeight: '700' },
});
