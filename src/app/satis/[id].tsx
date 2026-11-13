import { getProductById } from '@/data/products';
import { clampSaleQuantity, formatTurkishMoney, getSaleTotal } from '@/utils/sale';
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const BLUE = '#0865F5';

function InfoRow({ icon, label, value }: {
  icon: { ios: 'tag' | 'square.3.layers.3d'; android: 'sell' | 'layers'; web: 'sell' | 'layers' };
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <SymbolView name={icon} size={25} tintColor="#101622" />
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export default function SaleProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const product = getProductById(id);
  const [quantity, setQuantity] = useState(product && product.stockQuantity > 0 ? 1 : 0);
  const [confirmationMessage, setConfirmationMessage] = useState('');
  const stockQuantity = product?.stockQuantity ?? 0;
  const total = getSaleTotal(product?.salePrice ?? 0, quantity);

  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Barkod okuyucuya geri dön" onPress={() => router.back()} style={styles.backButton}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} size={27} tintColor="#101622" />
        </Pressable>
        <Text style={styles.headerTitle}>Ürün Bilgisi</Text>
        <View style={styles.headerSpacer} />
      </View>

      {product ? (
        <>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.productCard}>
              <Text style={styles.productName}>{product.name}</Text>
              <Text style={styles.barcode}>{product.barcode}</Text>
              <View style={styles.infoRows}>
                <InfoRow icon={{ ios: 'tag', android: 'sell', web: 'sell' }} label="Satış Fiyatı" value={`${product.salePrice} TL`} />
                <InfoRow icon={{ ios: 'square.3.layers.3d', android: 'layers', web: 'layers' }} label="Stok Miktarı" value={`${stockQuantity} adet`} />
              </View>
            </View>

            <View style={styles.saleCard}>
              <Text style={styles.sectionTitle}>Satış Adedi</Text>
              <View style={styles.quantityControl}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Satış adedini azalt"
                  disabled={quantity <= 1}
                  onPress={() => setQuantity((current) => clampSaleQuantity(current - 1, stockQuantity))}
                  style={styles.quantityButton}>
                  <Text style={[styles.quantitySymbol, quantity <= 1 && styles.disabledSymbol]}>−</Text>
                </Pressable>
                <Text style={styles.quantityValue}>{quantity}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Satış adedini artır"
                  disabled={quantity >= stockQuantity}
                  onPress={() => setQuantity((current) => clampSaleQuantity(current + 1, stockQuantity))}
                  style={styles.quantityButton}>
                  <Text style={[styles.quantitySymbol, quantity >= stockQuantity && styles.disabledSymbol]}>+</Text>
                </Pressable>
              </View>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Toplam Tutar</Text>
                <Text style={styles.totalValue}>{formatTurkishMoney(total)}</Text>
              </View>
              {stockQuantity === 0 && <Text style={styles.stockMessage}>Bu ürün stokta olmadığı için satılamaz.</Text>}
            </View>
          </ScrollView>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: stockQuantity === 0 }}
            disabled={stockQuantity === 0}
            onPress={() => setConfirmationMessage('Satış kaydı için veritabanı bağlantısı gerekiyor. Stok miktarı değiştirilmedi.')}
            style={[styles.confirmButton, stockQuantity === 0 && styles.disabledConfirm]}>
            <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={27} tintColor="#FFFFFF" />
            <Text style={styles.confirmText}>Satışı Onayla</Text>
          </Pressable>
          {!!confirmationMessage && <Text style={styles.confirmationMessage} accessibilityLiveRegion="polite">{confirmationMessage}</Text>}
        </>
      ) : (
        <View style={styles.notFound}><Text style={styles.notFoundText}>Ürün bulunamadı.</Text></View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC', paddingHorizontal: 17, paddingBottom: 15 },
  header: { height: 84, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { width: 43, height: 50, justifyContent: 'center' },
  headerSpacer: { width: 43 },
  headerTitle: { color: '#080C18', fontSize: 21, fontWeight: '800' },
  content: { paddingTop: 20, paddingBottom: 30, gap: 20 },
  productCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8ECF3', borderRadius: 17, paddingHorizontal: 20, paddingTop: 15, paddingBottom: 8 },
  productName: { color: '#080C18', fontSize: 23, fontWeight: '800' },
  barcode: { color: '#46536D', fontSize: 17, marginTop: 3 },
  infoRows: { marginTop: 15, borderTopWidth: 1, borderTopColor: '#E9EDF3' },
  infoRow: { minHeight: 47, flexDirection: 'row', alignItems: 'center', gap: 17, borderBottomWidth: 1, borderBottomColor: '#E9EDF3' },
  infoLabel: { flex: 1, color: '#151A24', fontSize: 16 },
  infoValue: { color: '#080C18', fontSize: 17, fontWeight: '700' },
  saleCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8ECF3', borderRadius: 17, paddingHorizontal: 17, paddingTop: 16, paddingBottom: 15 },
  sectionTitle: { color: '#080C18', fontSize: 16, fontWeight: '700', marginHorizontal: 5, marginBottom: 11 },
  quantityControl: { height: 52, borderRadius: 27, borderWidth: 3, borderColor: '#ECF0F7', backgroundColor: '#F3F5FA', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  quantityButton: { width: 49, height: 46, borderRadius: 24, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', elevation: 1 },
  quantitySymbol: { color: '#080C18', fontSize: 30, lineHeight: 34, fontWeight: '500' },
  disabledSymbol: { color: '#A9B0BD' },
  quantityValue: { color: '#080C18', fontSize: 23, fontWeight: '700' },
  totalRow: { height: 52, borderRadius: 13, backgroundColor: '#E8F0FF', marginTop: 18, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  totalLabel: { color: '#101A2F', fontSize: 16, fontWeight: '700' },
  totalValue: { color: BLUE, fontSize: 22, fontWeight: '800' },
  stockMessage: { color: '#B73434', fontSize: 14, marginTop: 12 },
  confirmButton: { height: 53, borderRadius: 14, backgroundColor: BLUE, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  disabledConfirm: { opacity: 0.45 },
  confirmText: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  confirmationMessage: { color: '#B73434', fontSize: 14, textAlign: 'center', marginTop: 8 },
  notFound: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notFoundText: { color: '#667189', fontSize: 16 },
});
