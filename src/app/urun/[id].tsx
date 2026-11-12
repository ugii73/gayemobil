import { getProductById } from '@/data/products';
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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
  const product = getProductById(id);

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

      {product ? (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.card}>
            <Text style={styles.productName}>{product.name}</Text>
            <Text style={styles.barcode}>{product.barcode}</Text>
            <View style={styles.rows}>
              <DetailRow label="Satış Fiyatı" value={`${product.salePrice} TL`} />
              <DetailRow label="Alış Fiyatı" value={`${product.purchasePrice} TL`} />
              <DetailRow label="Stok Miktarı" value={`${product.stockQuantity} adet`} />
              <DetailRow label="Kritik Stok" value={`${product.criticalStock} adet`} />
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
        <View style={styles.notFound}><Text style={styles.notFoundText}>Ürün bulunamadı.</Text></View>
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
  notFound: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  notFoundText: { color: '#667189', fontSize: 16 },
});
