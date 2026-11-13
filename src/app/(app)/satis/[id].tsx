import { useAuth } from '@/contexts/auth-context';
import { formatPrice, formatStock, toStockProduct, type StockProduct } from '@/data/stock-products';
import { getActiveProductById } from '@/services/products';
import { notifySaleRecorded } from '@/services/sale-refresh';
import { recordSale, saleErrorMessage } from '@/services/sales';
import { clampSaleQuantity, formatTurkishMoney, getSaleTotal } from '@/utils/sale';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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
  const { session } = useAuth();
  const [product, setProduct] = useState<StockProduct | null>(null);
  const [quantity, setQuantity] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sold, setSold] = useState(false);
  const [confirmationMessage, setConfirmationMessage] = useState('');
  const submitLocked = useRef(false);
  const requestId = useRef(0);
  const stockQuantity = product?.stockQuantity ?? 0;
  const total = getSaleTotal(product?.salePrice ?? 0, quantity);
  const canSell = !!product && !loading && !submitting && !sold && stockQuantity >= quantity && quantity > 0 && product.salePrice !== null && Number.isFinite(product.salePrice) && product.salePrice > 0;

  const loadProduct = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setLoadError(false);
    try {
      const row = await getActiveProductById(id);
      if (currentRequest !== requestId.current) return;
      const nextProduct = row ? toStockProduct(row) : null;
      setProduct(nextProduct);
      setQuantity(nextProduct ? clampSaleQuantity(1, nextProduct.stockQuantity ?? 0) : 0);
    } catch {
      if (currentRequest === requestId.current) {
        setProduct(null);
        setLoadError(true);
      }
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [id]);

  useFocusEffect(useCallback(() => {
    void loadProduct();
    return () => { requestId.current += 1; };
  }, [loadProduct]));

  const confirmSale = async () => {
    if (submitLocked.current || !canSell || !product) return;
    submitLocked.current = true;
    setSubmitting(true);
    setConfirmationMessage('');
    try {
      if (!session) throw { code: 'PGRST301' };
      const freshRow = await getActiveProductById(product.id);
      if (!freshRow) {
        setProduct(null);
        setConfirmationMessage('Ürün artık aktif değil veya bulunamadı.');
        return;
      }
      const fresh = toStockProduct(freshRow);
      setProduct(fresh);
      if (fresh.stockQuantity === null || fresh.stockQuantity < quantity) {
        setQuantity(clampSaleQuantity(quantity, fresh.stockQuantity ?? 0));
        setConfirmationMessage('Yeterli stok yok. Güncel stok miktarını kontrol edin.');
        return;
      }
      if (fresh.salePrice === null || !Number.isFinite(fresh.salePrice) || fresh.salePrice <= 0) {
        setConfirmationMessage('Ürünün satış fiyatı eksik. Satış yapılamadı.');
        return;
      }
      await recordSale(freshRow.id, quantity);
      setSold(true);
      notifySaleRecorded();
      try {
        const updated = await getActiveProductById(product.id);
        setProduct(updated ? toStockProduct(updated) : null);
        setConfirmationMessage(updated ? 'Satış kaydedildi. Güncel stok gösteriliyor.' : 'Satış kaydedildi. Ürün artık aktif değil.');
      } catch {
        setProduct((current) => current ? { ...current, stockQuantity: null } : null);
        setConfirmationMessage('Satış kaydedildi. Güncel stok alınamadı; ekranı yeniden açarak kontrol edin.');
      }
    } catch (error) {
      setConfirmationMessage(saleErrorMessage(error));
      if (/stock|stok|quantity|miktar/i.test(String((error as { message?: string })?.message ?? ''))) {
        try {
          const updated = await getActiveProductById(product.id);
          if (updated) {
            const fresh = toStockProduct(updated);
            setProduct(fresh);
            setQuantity(clampSaleQuantity(quantity, fresh.stockQuantity ?? 0));
          }
        } catch { /* The sale error remains visible. */ }
      }
    } finally {
      submitLocked.current = false;
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Barkod okuyucuya geri dön" onPress={() => router.back()} style={styles.backButton}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} size={27} tintColor="#101622" />
        </Pressable>
        <Text style={styles.headerTitle}>Ürün Bilgisi</Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.notFound}><ActivityIndicator color={BLUE} /></View>
      ) : product ? (
        <>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.productCard}>
              <Text style={styles.productName}>{product.name}</Text>
              <Text style={styles.barcode}>{product.barcode ?? ''}</Text>
              <View style={styles.infoRows}>
                <InfoRow icon={{ ios: 'tag', android: 'sell', web: 'sell' }} label="Satış Fiyatı" value={formatPrice(product.salePrice)} />
                <InfoRow icon={{ ios: 'square.3.layers.3d', android: 'layers', web: 'layers' }} label="Stok Miktarı" value={formatStock(product.stockQuantity)} />
              </View>
            </View>

            <View style={styles.saleCard}>
              <Text style={styles.sectionTitle}>Satış Adedi</Text>
              <View style={styles.quantityControl}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Satış adedini azalt"
                  disabled={quantity <= 1 || submitting || sold}
                  onPress={() => setQuantity((current) => clampSaleQuantity(current - 1, stockQuantity))}
                  style={styles.quantityButton}>
                  <Text style={[styles.quantitySymbol, quantity <= 1 && styles.disabledSymbol]}>−</Text>
                </Pressable>
                <Text style={styles.quantityValue}>{quantity}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Satış adedini artır"
                  disabled={quantity >= stockQuantity || submitting || sold}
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
              {product.stockQuantity === null && <Text style={styles.stockMessage}>Stok miktarı bilinmiyor. Satış yapılamaz.</Text>}
              {(product.salePrice === null || product.salePrice <= 0) && <Text style={styles.stockMessage}>Satış fiyatı eksik. Satış yapılamaz.</Text>}
            </View>
          </ScrollView>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSell }}
            disabled={!canSell}
            onPress={() => { void confirmSale(); }}
            style={[styles.confirmButton, !canSell && styles.disabledConfirm]}>
            <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={27} tintColor="#FFFFFF" />
            <Text style={styles.confirmText}>{submitting ? 'Kaydediliyor...' : sold ? 'Satış Kaydedildi' : 'Satışı Onayla'}</Text>
          </Pressable>
          {!!confirmationMessage && <Text style={[styles.confirmationMessage, sold && styles.successMessage]} accessibilityLiveRegion="polite">{confirmationMessage}</Text>}
        </>
      ) : (
        <View style={styles.notFound}>
          <Text style={styles.notFoundText}>{loadError ? 'Ürün yüklenemedi. Bağlantınızı veya yetkinizi kontrol edin.' : 'Ürün bulunamadı.'}</Text>
          {loadError && <Pressable accessibilityRole="button" onPress={() => { void loadProduct(); }}><Text style={styles.retryText}>Tekrar Dene</Text></Pressable>}
          {!!confirmationMessage && <Text style={styles.confirmationMessage} accessibilityLiveRegion="polite">{confirmationMessage}</Text>}
        </View>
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
  successMessage: { color: '#078247' },
  notFound: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notFoundText: { color: '#667189', fontSize: 16 },
  retryText: { color: BLUE, fontSize: 16, fontWeight: '700', marginTop: 12 },
});
