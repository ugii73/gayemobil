import { sales } from '@/data/sales';
import { Typography } from '@/constants/theme';
import { getChartMaximum, getRevenueSummary, type RevenuePeriod, type RevenuePoint } from '@/utils/revenue';
import { SymbolView } from 'expo-symbols';
import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const BLUE = '#0865F5';
const INK = '#172337';
const MUTED = '#697890';
const periods: { key: RevenuePeriod; label: string }[] = [
  { key: 'daily', label: 'Günlük' },
  { key: 'weekly', label: 'Haftalık' },
  { key: 'monthly', label: 'Aylık' },
];
const money = (amount: number) => `₺${new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)}`;
const number = (amount: number) => new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(amount);
const shortDate = (date: Date) => new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);

function periodDate(period: RevenuePeriod, start: Date, end: Date) {
  if (period === 'daily') {
    const weekday = new Intl.DateTimeFormat('tr-TR', { weekday: 'long' }).format(start);
    return `${shortDate(start)}, ${weekday.charAt(0).toLocaleUpperCase('tr-TR')}${weekday.slice(1)}`;
  }
  const last = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1);
  return `${shortDate(start)} – ${shortDate(last)}`;
}

function PeriodControl({ selected, onSelect }: { selected: RevenuePeriod; onSelect: (period: RevenuePeriod) => void }) {
  const [width, setWidth] = useState(0);
  const [position] = useState(() => new Animated.Value(0));
  const segmentWidth = (width - 6) / 3;

  useEffect(() => {
    Animated.timing(position, {
      toValue: periods.findIndex((item) => item.key === selected),
      duration: 300,
      easing: Easing.bezier(0.2, 0.8, 0.2, 1),
      useNativeDriver: true,
    }).start();
  }, [position, selected]);

  return (
    <View style={styles.segmented} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 && <Animated.View pointerEvents="none" style={[styles.selectionPill, {
        width: segmentWidth,
        transform: [{ translateX: Animated.multiply(position, segmentWidth) }],
      }]}><View style={styles.pillHighlight} /></Animated.View>}
      {periods.map((item) => <Pressable key={item.key} accessibilityRole="tab"
        accessibilityState={{ selected: selected === item.key }} onPress={() => onSelect(item.key)} style={styles.segment}>
        <Text style={[styles.segmentText, selected === item.key && styles.selectedSegmentText]}>{item.label}</Text>
      </Pressable>)}
    </View>
  );
}

function SalesChart({ points, period }: { points: readonly RevenuePoint[]; period: RevenuePeriod }) {
  const maximum = getChartMaximum(points);
  const [fade] = useState(() => new Animated.Value(1));
  useEffect(() => {
    fade.setValue(0.45);
    Animated.timing(fade, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [fade, period]);
  const axis = [3, 2, 1, 0].map((step) => maximum * step / 3);

  return <View style={styles.chartCard}>
    <View style={styles.chartHeader}>
      <Text style={styles.sectionTitle}>Satış Grafiği</Text>
      <Text style={styles.chartPeriod}>{period === 'daily' ? 'Saatlik' : 'Günlük'} · ₺</Text>
    </View>
    <Animated.View style={[styles.chartBody, { opacity: fade }]}>
      <View style={styles.yAxis}>{axis.map((value, index) => <Text key={index} style={styles.axisText}>{number(value)}</Text>)}</View>
      <View style={styles.plotColumn}>
        <View style={styles.plot}>
          {axis.map((_, index) => <View key={index} style={[styles.gridLine, { top: `${index * 33.333}%` }]} />)}
          <View style={styles.bars}>{points.map((point, index) => <View key={index} style={styles.barSlot}>
            {maximum > 0 && point.amount > 0 && <View style={[styles.bar, { height: `${point.amount / maximum * 100}%` }]} />}
          </View>)}</View>
        </View>
        <View style={styles.xAxis}>{points.map((point, index) => {
          const show = period !== 'monthly' || index === 0 || (index + 1) % 7 === 0;
          return <Text key={index} style={styles.xLabel} numberOfLines={1}>{show ? point.label : ''}</Text>;
        })}</View>
      </View>
    </Animated.View>
    {maximum === 0 && <Text style={styles.emptyChart}>Bu dönemde henüz satış yok.</Text>}
  </View>;
}

export default function RevenueScreen() {
  const [period, setPeriod] = useState<RevenuePeriod>('daily');
  const today = useMemo(() => new Date(), []);
  const summary = useMemo(() => getRevenueSummary(sales, period, today), [period, today]);
  const positive = summary.profit >= 0;

  return <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Ciro</Text>
      <PeriodControl selected={period} onSelect={setPeriod} />
      <View style={styles.dateRow}>
        <SymbolView name={{ ios: 'calendar', android: 'calendar_today', web: 'calendar_today' }} size={15} tintColor="#536783" />
        <Text style={styles.dateText} numberOfLines={1} adjustsFontSizeToFit>{periodDate(period, summary.start, summary.end)}</Text>
        <Text style={styles.dateAside}>{period === 'daily' ? 'Bugün' : period === 'weekly' ? 'Bu hafta' : 'Bu ay'}</Text>
      </View>
      <View style={styles.revenueCard}>
        <View style={styles.cardHeader}><Text style={styles.cardLabel}>Toplam Gelir</Text>
          <Text style={styles.periodBadge}>{periods.find((item) => item.key === period)?.label}</Text></View>
        <Text style={styles.revenueValue} numberOfLines={1} adjustsFontSizeToFit>{money(summary.revenue)}</Text>
        <Text style={styles.cardHint}>Seçilen dönemdeki toplam satış</Text>
      </View>
      <View style={styles.financialRow}>
        <View style={styles.smallCard}><Text style={styles.cardLabel}>Toplam Gider</Text>
          <Text style={styles.smallValue} numberOfLines={1} adjustsFontSizeToFit>{money(summary.expense)}</Text>
          <Text style={styles.cardHint}>Satılan ürün maliyeti</Text></View>
        <View style={styles.smallCard}><Text style={styles.cardLabel}>Net Kâr / Zarar</Text>
          <Text style={[styles.smallValue, { color: positive ? '#078247' : '#C43E3E' }]} numberOfLines={1} adjustsFontSizeToFit>
            {positive && summary.profit > 0 ? '+' : ''}{money(summary.profit)}</Text>
          <Text style={styles.cardHint}>Gelir − Gider</Text></View>
      </View>
      <SalesChart points={summary.points} period={period} />
      <Text style={styles.summaryTitle}>Satış Özeti</Text>
      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}><Text style={styles.summaryLabel}>Satış İşlemi</Text><Text style={styles.summaryValue}>{number(summary.transactionCount)}</Text></View>
        <View style={styles.summaryCard}><Text style={styles.summaryLabel}>Ürün Adedi</Text><Text style={styles.summaryValue}>{number(summary.itemCount)}</Text></View>
        <View style={styles.summaryCard}><Text style={styles.summaryLabel}>Ort. İşlem</Text><Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>{money(summary.averageTransaction)}</Text></View>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC' },
  content: { paddingHorizontal: 17, paddingTop: 23, paddingBottom: 28 },
  title: { color: INK, ...Typography.pageTitle, marginBottom: 13 },
  segmented: { height: 43, borderRadius: 12, backgroundColor: '#E9EEF6', padding: 3, flexDirection: 'row', alignItems: 'center' },
  selectionPill: { position: 'absolute', left: 3, top: 3, bottom: 3, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.88)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.95)', shadowColor: '#7292B9', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.16, shadowRadius: 4, elevation: 2, overflow: 'hidden' },
  pillHighlight: { height: 2, marginHorizontal: 11, backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 2 },
  segment: { flex: 1, height: 37, alignItems: 'center', justifyContent: 'center' },
  segmentText: { color: MUTED, fontSize: 14, fontWeight: '600' },
  selectedSegmentText: { color: BLUE, fontWeight: '700' },
  dateRow: { marginTop: 15, marginBottom: 15, flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 20 },
  dateText: { color: INK, ...Typography.helper, flex: 1 },
  dateAside: { color: MUTED, ...Typography.helper },
  revenueCard: { backgroundColor: '#FFFFFF', borderColor: '#D9E8FF', borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, paddingTop: 15, paddingBottom: 14, shadowColor: '#3766A8', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.07, shadowRadius: 8, elevation: 2 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardLabel: { color: '#586B86', fontSize: 16, fontWeight: '600' },
  periodBadge: { color: BLUE, backgroundColor: '#EDF4FF', fontSize: 12, fontWeight: '600', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 5, overflow: 'hidden' },
  revenueValue: { color: BLUE, ...Typography.primaryAmount, marginTop: 4 },
  cardHint: { color: '#77859B', ...Typography.helper, marginTop: 5 },
  financialRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  smallCard: { flex: 1, minWidth: 0, backgroundColor: '#FFFFFF', borderRadius: 13, paddingHorizontal: 12, paddingTop: 13, paddingBottom: 12, minHeight: 102 },
  smallValue: { color: INK, ...Typography.secondaryAmount, marginTop: 7 },
  chartCard: { backgroundColor: '#FFFFFF', borderRadius: 15, marginTop: 16, paddingHorizontal: 14, paddingTop: 16, paddingBottom: 12 },
  chartHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: INK, ...Typography.sectionTitle },
  chartPeriod: { color: MUTED, fontSize: 12 },
  chartBody: { flexDirection: 'row', marginTop: 20, height: 152 },
  yAxis: { width: 43, height: 118, justifyContent: 'space-between', alignItems: 'flex-end', paddingRight: 6 },
  axisText: { color: MUTED, fontSize: 11, lineHeight: 13 },
  plotColumn: { flex: 1, minWidth: 0 },
  plot: { height: 118 },
  gridLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: '#E8EDF4' },
  bars: { position: 'absolute', left: 2, right: 2, top: 0, bottom: 0, flexDirection: 'row', alignItems: 'flex-end' },
  barSlot: { flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center', minWidth: 0 },
  bar: { width: '52%', maxWidth: 17, minWidth: 2, backgroundColor: BLUE, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  xAxis: { flexDirection: 'row', marginTop: 7 },
  xLabel: { flex: 1, minWidth: 0, textAlign: 'center', color: MUTED, fontSize: 10 },
  emptyChart: { color: MUTED, ...Typography.helper, textAlign: 'center', marginTop: -8 },
  summaryTitle: { color: INK, ...Typography.sectionTitle, marginTop: 18, marginBottom: 11 },
  summaryRow: { flexDirection: 'row', gap: 8 },
  summaryCard: { flex: 1, minWidth: 0, backgroundColor: '#FFFFFF', borderRadius: 12, paddingHorizontal: 10, paddingTop: 12, paddingBottom: 10, minHeight: 70 },
  summaryLabel: { color: MUTED, fontSize: 12 },
  summaryValue: { color: INK, fontSize: 18, fontWeight: '700', marginTop: 5 },
});
