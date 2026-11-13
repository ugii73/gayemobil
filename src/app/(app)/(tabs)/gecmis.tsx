import { filterHistory, groupHistory, historyRecords, type HistoryDateFilter, type HistoryRecord, type HistorySection, type HistoryTypeFilter } from '@/data/history';
import { SymbolView } from 'expo-symbols';
import { memo, useMemo, useState } from 'react';
import { Modal, Pressable, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const BLUE = '#0865F5';
const typeOptions: { key: HistoryTypeFilter; label: string }[] = [
  { key: 'all', label: 'Tümü' }, { key: 'sale', label: 'Satış' }, { key: 'stock', label: 'Stok' },
];
const dateOptions: { key: HistoryDateFilter; label: string }[] = [
  { key: 'today', label: 'Bugün' }, { key: 'sevenDays', label: 'Son 7 Gün' },
  { key: 'thirtyDays', label: 'Son 30 Gün' }, { key: 'allTime', label: 'Tüm Zamanlar' },
];
const money = (amount: number) => `₺${new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)}`;
const time = (date: string) => new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(date));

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

const HistoryRow = memo(function HistoryRow({ record, last }: { record: HistoryRecord; last: boolean }) {
  const sale = record.type === 'sale';
  const change = sale ? 0 : record.quantityChange;
  return <View style={[styles.row, !last && styles.rowBorder]}>
    <View style={styles.rowIdentity}>
      <Text style={styles.productName} numberOfLines={1}>{record.product.name}</Text>
      <Text style={styles.rowDetail} numberOfLines={1}>{sale ? `Barkod: ${record.product.barcode}` : 'Stok güncelleme'}</Text>
      <Text style={styles.rowDetail}>{time(record.occurredAt)}</Text>
    </View>
    <View style={styles.rowAmounts}>
      <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>{sale ? money(record.totalAmount) : `${change > 0 ? '+' : ''}${change} adet`}</Text>
      <Text style={styles.amountDetail} numberOfLines={1}>{sale ? `${record.quantity} adet` : change >= 0 ? 'stok eklendi' : 'stok çıkarıldı'}</Text>
    </View>
  </View>;
});

export default function HistoryScreen() {
  const [query, setQuery] = useState('');
  const [type, setType] = useState<HistoryTypeFilter>('all');
  const [period, setPeriod] = useState<HistoryDateFilter>('sevenDays');
  const [now] = useState(() => new Date());
  const sections = useMemo(() => groupHistory(filterHistory(historyRecords, query, type, period, now), now), [query, type, period, now]);

  return <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
    <View style={styles.header}>
      <Text style={styles.title}>Geçmiş</Text>
      <Text style={styles.subtitle}>Satış ve stok hareketleri</Text>
      <View style={styles.searchBox}>
        <SymbolView name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }} size={23} tintColor="#59667E" />
        <TextInput accessibilityLabel="Ürün adı veya barkod ara" placeholder="Ürün adı veya barkod ara..."
          placeholderTextColor="#69758A" value={query} onChangeText={setQuery} autoCorrect={false}
          returnKeyType="search" style={styles.searchInput} />
      </View>
      <View style={styles.filters}>
        <TypeFilters selected={type} onSelect={setType} />
        <DateFilter selected={period} onSelect={setPeriod} />
      </View>
    </View>
    <SectionList<HistoryRecord, HistorySection>
      style={styles.list} contentContainerStyle={sections.length === 0 ? styles.emptyList : styles.listContent}
      sections={sections} keyExtractor={(item) => `${item.type}-${item.id}`}
      renderSectionHeader={({ section }) => <Text style={styles.sectionTitle}>{section.title}</Text>}
      renderItem={({ item, index, section }) => <View style={[styles.card, index === 0 && styles.cardFirst, index === section.data.length - 1 && styles.cardLast]}>
        <HistoryRow record={item} last={index === section.data.length - 1} />
      </View>}
      ListEmptyComponent={<Text style={styles.emptyText}>Bu filtrelere uygun işlem bulunamadı.</Text>}
      stickySectionHeadersEnabled={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false} initialNumToRender={12} maxToRenderPerBatch={12} windowSize={5}
    />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC' },
  header: { paddingHorizontal: 17, paddingTop: 17 },
  title: { color: '#080C18', fontSize: 35, fontWeight: '800', lineHeight: 42 },
  subtitle: { color: '#59667E', fontSize: 17, marginTop: 1 },
  searchBox: { height: 51, flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: '#FFFFFF', borderColor: '#E1E6EF', borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, marginTop: 18, shadowColor: '#34425C', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 5, elevation: 2 },
  searchInput: { flex: 1, minWidth: 0, height: '100%', color: '#080C18', fontSize: 16 },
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
  sectionTitle: { color: '#080C18', fontSize: 22, fontWeight: '800', marginTop: 12, marginBottom: 9, marginHorizontal: 2 },
  card: { backgroundColor: '#FFFFFF', borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#E3E8F0', overflow: 'hidden' },
  cardFirst: { borderTopWidth: 1, borderTopLeftRadius: 15, borderTopRightRadius: 15 },
  cardLast: { borderBottomWidth: 1, borderBottomLeftRadius: 15, borderBottomRightRadius: 15, marginBottom: 8 },
  row: { minHeight: 80, paddingHorizontal: 15, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: '#E7EBF2' },
  rowIdentity: { flex: 1, minWidth: 0 },
  productName: { color: '#080C18', fontSize: 17, fontWeight: '800', lineHeight: 21 },
  rowDetail: { color: '#536078', fontSize: 14, lineHeight: 18 },
  rowAmounts: { width: '33%', minWidth: 105, borderLeftWidth: 1, borderLeftColor: '#D8DEE9', paddingLeft: 10, alignItems: 'flex-end', justifyContent: 'center', minHeight: 52 },
  amount: { color: '#080C18', fontSize: 19, fontWeight: '800', textAlign: 'right' },
  amountDetail: { color: '#536078', fontSize: 14, marginTop: 2, textAlign: 'right' },
});
