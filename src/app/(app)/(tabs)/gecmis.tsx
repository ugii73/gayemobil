import { useAuth } from '@/contexts/auth-context';
import { filterHistory, groupHistory, type HistoryDateFilter, type HistorySale, type HistorySection, type HistoryTypeFilter } from '@/data/history';
import { getHistoryPage } from '@/services/history';
import { subscribeToSales } from '@/services/sale-refresh';
import { useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, RefreshControl, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const BLUE = '#0865F5';
const typeOptions: { key: HistoryTypeFilter; label: string }[] = [
  { key: 'all', label: 'Tümü' }, { key: 'sale', label: 'Satış' }, { key: 'stock', label: 'Stok' },
];
const dateOptions: { key: HistoryDateFilter; label: string }[] = [
  { key: 'today', label: 'Bugün' }, { key: 'sevenDays', label: 'Son 7 Gün' },
  { key: 'thirtyDays', label: 'Son 30 Gün' }, { key: 'allTime', label: 'Tüm Zamanlar' },
];
const money = (amount: number) => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(amount);
const unitMoney = (amount: number) => `${new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)} ₺`;
const time = (date: string) => new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(date));

function TypeFilters({ selected, onSelect }: { selected: HistoryTypeFilter; onSelect: (value: HistoryTypeFilter) => void }) {
  return <View style={styles.typeFilters}>{typeOptions.map((option) => <Pressable
    key={option.key} accessibilityRole="button" accessibilityState={{ selected: selected === option.key }}
    onPress={() => onSelect(option.key)} style={[styles.filterPill, selected === option.key && styles.selectedPill]}>
    <Text style={[styles.filterLabel, selected === option.key && styles.selectedLabel]}>{option.label}</Text>
  </Pressable>)}</View>;
}

function DateFilter({ selected, onSelect }: { selected: HistoryDateFilter; onSelect: (value: HistoryDateFilter) => void }) {
  const [open, setOpen] = useState(false);
  const label = dateOptions.find((option) => option.key === selected)?.label;
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={`Tarih aralığı: ${label}`} accessibilityHint="Tarih aralığını seç"
      onPress={() => setOpen(true)} style={styles.datePill}>
      <SymbolView name={{ ios: 'calendar', android: 'calendar_today', web: 'calendar_today' }} size={19} tintColor="#59667E" />
      <Text style={styles.dateLabel} numberOfLines={1}>{label}</Text>
      <SymbolView name={{ ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' }} size={18} tintColor="#59667E" />
    </Pressable>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <Pressable style={styles.modalBackdrop} onPress={() => setOpen(false)} accessibilityLabel="Tarih seçimini kapat" />
      <View style={styles.dateMenu} accessibilityViewIsModal>
        <Text style={styles.menuTitle}>Tarih Aralığı</Text>
        {dateOptions.map((option) => <Pressable key={option.key} accessibilityRole="button"
          accessibilityState={{ selected: selected === option.key }}
          onPress={() => { onSelect(option.key); setOpen(false); }} style={styles.menuOption}>
          <Text style={[styles.menuOptionText, selected === option.key && styles.menuSelected]}>{option.label}</Text>
          {selected === option.key && <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={19} tintColor={BLUE} />}
        </Pressable>)}
      </View>
    </Modal>
  </>;
}

const HistoryRow = memo(function HistoryRow({ record, last }: { record: HistorySale; last: boolean }) {
  const voided = record.status === 'voided';
  return <View style={[styles.row, !last && styles.rowBorder]}>
    <View style={styles.rowIdentity}>
      <View style={styles.nameLine}>
        <Text style={styles.productName} numberOfLines={1}>{record.productName}</Text>
        <Text style={[styles.saleBadge, voided && styles.voidedBadge]}>{voided ? 'İptal' : 'Satış'}</Text>
      </View>
      <Text style={styles.rowDetail} numberOfLines={1}>Barkod: {record.barcode || '—'}</Text>
      <Text style={styles.rowDetail}>{time(record.occurredAt)}</Text>
    </View>
    <View style={styles.rowAmounts}>
      <Text style={[styles.amount, voided && styles.voidedAmount]} numberOfLines={1} adjustsFontSizeToFit>{record.lineTotal === null ? 'Tutar yok' : money(record.lineTotal)}</Text>
      <Text style={styles.amountDetail} numberOfLines={1}>{record.quantity} adet × {record.unitPrice === null ? 'Fiyat yok' : unitMoney(record.unitPrice)}</Text>
    </View>
  </View>;
});

export default function HistoryScreen() {
  const { session } = useAuth();
  const [query, setQuery] = useState('');
  const [type, setType] = useState<HistoryTypeFilter>('all');
  const [period, setPeriod] = useState<HistoryDateFilter>('sevenDays');
  const [records, setRecords] = useState<HistorySale[]>([]);
  const [now, setNow] = useState(() => new Date());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const requestId = useRef(0);
  const page = useRef(0);
  const busy = useRef(false);

  const loadFirst = useCallback(async (pull = false) => {
    const currentRequest = ++requestId.current;
    busy.current = true;
    page.current = 0;
    setError(false);
    setMoreError(false);
    if (pull) setRefreshing(true);
    else setLoading(true);
    try {
      if (!session) throw new Error('Oturum bulunamadı. Yeniden giriş yapın.');
      const currentNow = new Date();
      const result = await getHistoryPage(period, 0, currentNow);
      if (currentRequest !== requestId.current) return;
      setNow(currentNow);
      setRecords(result.records);
      setHasMore(result.hasMore);
    } catch (loadError) {
      console.error('Geçmiş yüklenemedi:', loadError);
      if (currentRequest === requestId.current) {
        setRecords([]);
        setHasMore(false);
        setError(true);
      }
    } finally {
      if (currentRequest === requestId.current) {
        busy.current = false;
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [period, session]);

  const loadMore = useCallback(async () => {
    if (busy.current || !hasMore || !session) return;
    busy.current = true;
    const currentRequest = requestId.current;
    const nextPage = page.current + 1;
    setLoadingMore(true);
    setMoreError(false);
    try {
      const result = await getHistoryPage(period, nextPage, now);
      if (currentRequest !== requestId.current) return;
      page.current = nextPage;
      setRecords((current) => [...current, ...result.records]);
      setHasMore(result.hasMore);
    } catch (loadError) {
      console.error('Geçmişin devamı yüklenemedi:', loadError);
      if (currentRequest === requestId.current) setMoreError(true);
    } finally {
      if (currentRequest === requestId.current) {
        busy.current = false;
        setLoadingMore(false);
      }
    }
  }, [hasMore, now, period, session]);

  useFocusEffect(useCallback(() => {
    void loadFirst();
    return () => { requestId.current += 1; busy.current = false; };
  }, [loadFirst]));
  useEffect(() => subscribeToSales(() => { void loadFirst(); }), [loadFirst]);

  const sections = useMemo(() => groupHistory(filterHistory(records, query, type), now), [records, query, type, now]);

  return <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
    <View style={styles.header}>
      <Text style={styles.brand}>STOKAPP</Text>
      <Text style={styles.title}>Geçmiş</Text>
      <Text style={styles.subtitle}>Satış ve stok hareketleri</Text>
      <View style={styles.searchBox}>
        <SymbolView name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }} size={23} tintColor="#59667E" />
        <TextInput accessibilityLabel="Ürün adı veya barkod ara" placeholder="Ürün adı veya barkod ara..."
          placeholderTextColor="#69758A" value={query} onChangeText={setQuery} autoCorrect={false}
          returnKeyType="search" style={styles.searchInput} />
        {query.length > 0 && <Pressable
          accessibilityRole="button"
          accessibilityLabel="Aramayı temizle"
          onPress={() => setQuery('')}
          style={styles.clearButton}>
          <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} size={17} tintColor="#69758A" />
        </Pressable>}
      </View>
      <View style={styles.filters}>
        <TypeFilters selected={type} onSelect={setType} />
        <DateFilter selected={period} onSelect={setPeriod} />
      </View>
    </View>
    <SectionList<HistorySale, HistorySection>
      style={styles.list} contentContainerStyle={sections.length === 0 ? styles.emptyList : styles.listContent}
      sections={sections} keyExtractor={(item) => item.id}
      renderSectionHeader={({ section }) => <Text style={styles.sectionTitle}>{section.title}</Text>}
      renderItem={({ item, index, section }) => <View style={[styles.card, index === 0 && styles.cardFirst, index === section.data.length - 1 && styles.cardLast]}>
        <HistoryRow record={item} last={index === section.data.length - 1} />
      </View>}
      ListEmptyComponent={loading ? <ActivityIndicator color={BLUE} /> : error ? <View style={styles.emptyState}>
        <Text style={styles.emptyText}>Geçmiş yüklenemedi. Bağlantınızı veya satış okuma yetkinizi kontrol edin.</Text>
        <Pressable accessibilityRole="button" onPress={() => { void loadFirst(); }}><Text style={styles.retryText}>Tekrar Dene</Text></Pressable>
      </View> : <Text style={styles.emptyText}>{type === 'stock' ? 'Stok hareketleri bu görünümde bulunmuyor.' : 'Bu filtrelere uygun satış bulunamadı.'}</Text>}
      ListFooterComponent={loadingMore ? <ActivityIndicator color={BLUE} style={styles.listFooter} /> : moreError ? <Pressable accessibilityRole="button" onPress={() => { void loadMore(); }} style={styles.listFooter}><Text style={styles.retryText}>Devamını yüklemek için tekrar dene</Text></Pressable> : undefined}
      onEndReached={() => { if (type !== 'stock' && !moreError) void loadMore(); }} onEndReachedThreshold={0.35}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { void loadFirst(true); }} tintColor={BLUE} colors={[BLUE]} />}
      stickySectionHeadersEnabled={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false} initialNumToRender={12} maxToRenderPerBatch={12} windowSize={5}
    />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC' },
  header: { paddingHorizontal: 17, paddingTop: 17 },
  brand: { color: '#526077', fontSize: 14, fontWeight: '700', letterSpacing: 0.3 },
  title: { color: '#080C18', fontSize: 35, fontWeight: '800', lineHeight: 42 },
  subtitle: { color: '#59667E', fontSize: 17, marginTop: 1 },
  searchBox: { height: 51, flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: '#FFFFFF', borderColor: '#E1E6EF', borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, marginTop: 18, shadowColor: '#34425C', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 5, elevation: 2 },
  searchInput: { flex: 1, minWidth: 0, height: '100%', color: '#080C18', fontSize: 16 },
  clearButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 7, marginTop: 16, marginBottom: 11 },
  typeFilters: { flexDirection: 'row', gap: 6, flexShrink: 1 },
  filterPill: { height: 39, minWidth: 58, paddingHorizontal: 12, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E7EF', shadowColor: '#34425C', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 5, elevation: 2 },
  selectedPill: { backgroundColor: BLUE, borderColor: BLUE },
  filterLabel: { color: '#273044', fontSize: 14, fontWeight: '600' },
  selectedLabel: { color: '#FFFFFF' },
  datePill: { height: 39, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 9, marginLeft: 'auto', borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D9DFEA', shadowColor: '#34425C', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 5, elevation: 2 },
  dateLabel: { color: '#111827', fontSize: 13, fontWeight: '600' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(11, 20, 39, 0.32)' },
  dateMenu: { position: 'absolute', left: 20, right: 20, bottom: 32, borderRadius: 18, backgroundColor: '#FFFFFF', paddingHorizontal: 18, paddingTop: 16, paddingBottom: 12, shadowColor: '#15223A', shadowOpacity: 0.18, shadowRadius: 14, elevation: 8 },
  menuTitle: { color: '#080C18', fontSize: 18, fontWeight: '700', marginBottom: 7 },
  menuOption: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#EDF0F5' },
  menuOptionText: { color: '#273044', fontSize: 16 },
  menuSelected: { color: BLUE, fontWeight: '700' },
  list: { flex: 1, minHeight: 0 },
  listContent: { paddingHorizontal: 17, paddingBottom: 24 },
  emptyList: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingBottom: 50 },
  emptyText: { color: '#69758A', fontSize: 15, textAlign: 'center' },
  emptyState: { alignItems: 'center', gap: 10 },
  retryText: { color: BLUE, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  listFooter: { paddingVertical: 18, alignItems: 'center' },
  sectionTitle: { color: '#080C18', fontSize: 22, fontWeight: '800', marginTop: 12, marginBottom: 9, marginHorizontal: 2 },
  card: { backgroundColor: '#FFFFFF', borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#E3E8F0', overflow: 'hidden' },
  cardFirst: { borderTopWidth: 1, borderTopLeftRadius: 15, borderTopRightRadius: 15 },
  cardLast: { borderBottomWidth: 1, borderBottomLeftRadius: 15, borderBottomRightRadius: 15, marginBottom: 8 },
  row: { minHeight: 80, paddingHorizontal: 15, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: '#E7EBF2' },
  rowIdentity: { flex: 1, minWidth: 0 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  productName: { color: '#080C18', fontSize: 17, fontWeight: '800', lineHeight: 21, flexShrink: 1 },
  saleBadge: { color: BLUE, backgroundColor: '#EAF2FF', fontSize: 11, fontWeight: '700', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, overflow: 'hidden', flexShrink: 0 },
  voidedBadge: { color: '#B73434', backgroundColor: '#FFF0F0' },
  rowDetail: { color: '#536078', fontSize: 14, lineHeight: 18 },
  rowAmounts: { width: '33%', minWidth: 105, borderLeftWidth: 1, borderLeftColor: '#D8DEE9', paddingLeft: 10, alignItems: 'flex-end', justifyContent: 'center', minHeight: 52 },
  amount: { color: '#080C18', fontSize: 19, fontWeight: '800', textAlign: 'right' },
  voidedAmount: { color: '#69758A', textDecorationLine: 'line-through' },
  amountDetail: { color: '#536078', fontSize: 14, marginTop: 2, textAlign: 'right' },
});
