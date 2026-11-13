import { filterProducts, getStockStatistics, sampleProducts, type Product, type StockFilter } from '@/data/products';
import { Typography } from '@/constants/theme';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { memo, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const BLUE = '#0865F5';
const filterOptions: { key: StockFilter; label: string }[] = [
  { key: 'all', label: 'Tümü' },
  { key: 'inStock', label: 'Stokta' },
  { key: 'low', label: 'Azalan' },
  { key: 'outOfStock', label: 'Tükenen' },
];

const ProductRow = memo(function ProductRow({ product }: { product: Product }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${product.stockQuantity} adet, ürün detayına git`}
      onPress={() => router.push({ pathname: '/urun/[id]', params: { id: product.id } })}
      style={styles.productRow}>
      <View style={styles.productIdentity}>
        <Text style={styles.productName} numberOfLines={1}>{product.name}</Text>
        <Text style={styles.barcode} numberOfLines={1}>{product.barcode}</Text>
      </View>
      <View style={styles.productAmounts}>
        <Text style={styles.price} numberOfLines={1}>{product.salePrice} TL</Text>
        <Text style={styles.quantity} numberOfLines={1}>{product.stockQuantity} adet</Text>
      </View>
      <SymbolView name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} size={21} tintColor="#45516A" />
    </Pressable>
  );
});

export default function StockScreen() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<StockFilter>('all');
  const products = useMemo(() => filterProducts(sampleProducts, query, filter), [query, filter]);
  const statistics = useMemo(() => getStockStatistics(sampleProducts), []);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.title}>Stok</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Yeni ürün" style={styles.addButton}>
          <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} size={29} tintColor="#111827" />
        </Pressable>
      </View>

      <View style={styles.searchBox}>
        <SymbolView name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }} size={22} tintColor="#536078" />
        <TextInput
          accessibilityLabel="Ürün adı veya barkod ara"
          placeholder="Ürün adı veya barkod ara..."
          placeholderTextColor="#667189"
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          returnKeyType="search"
          style={styles.searchInput}
        />
      </View>

      <View style={styles.statistics}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>Ürün Çeşidi</Text>
          <Text style={styles.statValue}>{statistics.productTypes}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>Azalan Stok</Text>
          <Text style={styles.statValue}>{statistics.lowStock}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit>Stokta Yok</Text>
          <Text style={styles.statValue}>{statistics.outOfStock}</Text>
        </View>
      </View>

      <View style={styles.filters}>
        {filterOptions.map((option) => (
          <Pressable
            key={option.key}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === option.key }}
            onPress={() => setFilter(option.key)}
            style={[styles.filterButton, filter === option.key && styles.selectedFilter]}>
            <Text style={[styles.filterText, filter === option.key && styles.selectedFilterText]}>{option.label}</Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        style={styles.list}
        contentContainerStyle={products.length === 0 ? styles.emptyList : undefined}
        data={products}
        keyExtractor={(product) => product.id}
        renderItem={({ item }) => <ProductRow product={item} />}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={<Text style={styles.emptyText}>Eşleşen ürün bulunamadı.</Text>}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={5}
        removeClippedSubviews
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC', paddingHorizontal: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 20, paddingBottom: 17, paddingHorizontal: 3 },
  title: { color: '#080C18', ...Typography.pageTitle },
  addButton: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E9ECF3', elevation: 2, shadowColor: '#263B5B', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  searchBox: { height: 46, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, backgroundColor: '#EBEEF5', paddingHorizontal: 16 },
  searchInput: { flex: 1, minWidth: 0, height: '100%', color: '#111827', ...Typography.body },
  statistics: { flexDirection: 'row', gap: 12, marginTop: 16 },
  statCard: { flex: 1, minWidth: 0, height: 70, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8ECF4', borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 4 },
  statLabel: { color: '#171B24', ...Typography.helper, textAlign: 'center', paddingHorizontal: 3 },
  statValue: { color: '#080C18', fontSize: 23, fontWeight: '700' },
  filters: { flexDirection: 'row', gap: 8, marginTop: 16, marginBottom: 16 },
  filterButton: { flex: 1, minWidth: 0, height: 39, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8ECF4', alignItems: 'center', justifyContent: 'center' },
  selectedFilter: { backgroundColor: BLUE, borderColor: BLUE },
  filterText: { color: '#171B24', ...Typography.helper, textAlign: 'center' },
  selectedFilterText: { color: '#FFFFFF' },
  list: { flex: 1, minHeight: 0, backgroundColor: '#FFFFFF', borderRadius: 15, borderWidth: 1, borderColor: '#E7EBF2' },
  productRow: { minHeight: 66, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10 },
  productIdentity: { flex: 1, minWidth: 0 },
  productName: { color: '#080C18', ...Typography.productName },
  barcode: { color: '#46536D', ...Typography.helper, marginTop: 2 },
  productAmounts: { minWidth: 100, maxWidth: '42%', borderLeftWidth: 1, borderLeftColor: '#E3E8F0', paddingLeft: 10, alignItems: 'flex-end' },
  price: { color: '#080C18', fontSize: 17, fontWeight: '600' },
  quantity: { color: '#222630', ...Typography.body, marginTop: 2 },
  separator: { height: 1, backgroundColor: '#EDF0F5', marginHorizontal: 16 },
  emptyList: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  emptyText: { color: '#667189', ...Typography.body, textAlign: 'center' },
});
