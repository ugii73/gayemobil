import { getActiveProductByBarcode } from '@/services/products';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import * as Linking from 'expo-linking';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const BLUE = '#0865F5';
const BARCODE_TYPES = ['ean13', 'ean8', 'upc_a', 'code128'] as const;

export default function BarcodeScreen() {
  const isFocused = useIsFocused();
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [cameraError, setCameraError] = useState(false);
  const [scanPaused, setScanPaused] = useState(false);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualBarcode, setManualBarcode] = useState('');
  const [message, setMessage] = useState('');
  const [searching, setSearching] = useState(false);
  const scanLocked = useRef(false);
  useFocusEffect(useCallback(() => {
    scanLocked.current = false;
    setScanPaused(false);
    setCameraError(false);
    void getPermission();
    return () => { scanLocked.current = true; };
  }, [getPermission]));

  const findAndOpenProduct = async (barcode: string) => {
    if (scanLocked.current) return;
    scanLocked.current = true;
    setScanPaused(true);
    setSearching(true);
    let opened = false;
    try {
      if (!barcode.trim()) {
        setMessage('Lütfen bir barkod girin.');
        return;
      }
      const product = await getActiveProductByBarcode(barcode);
      if (!product) {
        setMessage('Aktif ürün bulunamadı.');
        return;
      }
      setMessage('');
      setManualOpen(false);
      setManualBarcode('');
      opened = true;
      router.push({ pathname: '/satis/[id]', params: { id: String(product.id) } });
    } catch {
      setMessage('Ürün aranamadı. Bağlantınızı veya yetkinizi kontrol edip tekrar deneyin.');
    } finally {
      if (!opened) scanLocked.current = false;
      setSearching(false);
    }
  };

  const handleScanned = ({ data }: BarcodeScanningResult) => {
    void findAndOpenProduct(data);
  };

  const showCamera = isFocused && !manualOpen && permission?.granted && !cameraError;

  const resumeScanning = () => {
    setMessage('');
    setScanPaused(false);
    scanLocked.current = false;
  };

  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Geri" onPress={() => router.replace('/')} style={styles.headerButton}>
          <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} size={27} tintColor="#101622" />
        </Pressable>
        <Text style={styles.title}>Barkod Okut</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={torchEnabled ? 'Flaşı kapat' : 'Flaşı aç'}
          accessibilityState={{ disabled: !showCamera }}
          disabled={!showCamera}
          onPress={() => setTorchEnabled((enabled) => !enabled)}
          style={styles.flashButton}>
          <SymbolView name={{ ios: torchEnabled ? 'bolt.fill' : 'bolt', android: 'flash_on', web: 'flash_on' }} size={25} tintColor={torchEnabled ? BLUE : '#101622'} />
        </Pressable>
      </View>

      <Text style={styles.instruction}>Ürünün barkodunu çerçeve içine hizalayın.</Text>

      <View style={styles.cameraFrame}>
        {showCamera ? (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            active={!scanPaused}
            enableTorch={torchEnabled}
            barcodeScannerSettings={{ barcodeTypes: [...BARCODE_TYPES] }}
            onBarcodeScanned={scanPaused ? undefined : handleScanned}
            onMountError={() => setCameraError(true)}
          />
        ) : (
          <View style={styles.cameraFallback}>
            <Text style={styles.fallbackText}>
              {cameraError
                ? 'Bu ortamda kamera kullanılamıyor. Barkodu manuel girebilirsiniz.'
                : permission && !permission.granted
                  ? 'Barkod okutmak için kamera izni gerekiyor.'
                  : 'Kamera hazırlanıyor...'}
            </Text>
            {permission && !permission.granted && !cameraError && (
              <Pressable
                accessibilityRole="button"
                onPress={() => permission.canAskAgain ? requestPermission() : Linking.openSettings()}
                style={styles.permissionButton}>
                <Text style={styles.permissionText}>{permission.canAskAgain ? 'Kamera İzni Ver' : 'Ayarları Aç'}</Text>
              </Pressable>
            )}
          </View>
        )}
        <View pointerEvents="none" style={styles.scanOutline}>
          <View style={[styles.corner, styles.topLeft]} />
          <View style={[styles.corner, styles.topRight]} />
          <View style={[styles.corner, styles.bottomLeft]} />
          <View style={[styles.corner, styles.bottomRight]} />
        </View>
      </View>

      <Text style={styles.message} accessibilityLiveRegion="polite">{message}</Text>
      {scanPaused && !!message && (
        <Pressable accessibilityRole="button" onPress={resumeScanning} style={styles.rescanButton}>
          <Text style={styles.manualButtonText}>Yeniden Tara</Text>
        </Pressable>
      )}
      <Pressable accessibilityRole="button" onPress={() => { setMessage(''); setManualOpen(true); }} style={styles.manualButton}>
        <SymbolView name={{ ios: 'keyboard', android: 'keyboard', web: 'keyboard' }} size={22} tintColor={BLUE} />
        <Text style={styles.manualButtonText}>Barkodu Manuel Gir</Text>
      </Pressable>

      <Modal visible={manualOpen} transparent animationType="fade" onRequestClose={() => { setManualOpen(false); resumeScanning(); }}>
        <SafeAreaView style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Barkodu Manuel Gir</Text>
            <TextInput
              accessibilityLabel="Barkod"
              autoFocus
              autoCapitalize="characters"
              autoCorrect={false}
              placeholder="Barkod numarası"
              placeholderTextColor="#7B8598"
              value={manualBarcode}
              onChangeText={setManualBarcode}
              onSubmitEditing={() => { void findAndOpenProduct(manualBarcode); }}
              returnKeyType="search"
              style={styles.modalInput}
            />
            <Text style={styles.modalMessage} accessibilityLiveRegion="polite">{message}</Text>
            <View style={styles.modalActions}>
              <Pressable accessibilityRole="button" onPress={() => { setManualOpen(false); resumeScanning(); }} style={styles.cancelButton}>
                <Text style={styles.cancelText}>Vazgeç</Text>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={searching} accessibilityState={{ disabled: searching }} onPress={() => { void findAndOpenProduct(manualBarcode); }} style={styles.searchButton}>
                <Text style={styles.searchText}>{searching ? 'Aranıyor...' : 'Ürünü Bul'}</Text>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F7F9FC', paddingHorizontal: 23, paddingBottom: 18 },
  header: { height: 76, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerButton: { width: 42, height: 48, justifyContent: 'center' },
  title: { color: '#080C18', fontSize: 21, fontWeight: '800' },
  flashButton: { width: 45, height: 45, borderRadius: 23, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#263B5B', shadowOpacity: 0.1, shadowRadius: 8, elevation: 2 },
  instruction: { color: '#58657D', fontSize: 14, textAlign: 'center', marginBottom: 17 },
  cameraFrame: { flex: 1, minHeight: 0, borderRadius: 24, backgroundColor: '#222B38', overflow: 'hidden' },
  cameraFallback: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 25, gap: 18 },
  fallbackText: { color: '#FFFFFF', fontSize: 16, lineHeight: 23, textAlign: 'center' },
  permissionButton: { backgroundColor: BLUE, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 11 },
  permissionText: { color: '#FFFFFF', fontWeight: '700' },
  scanOutline: { position: 'absolute', top: '19%', bottom: '19%', left: '15%', right: '15%' },
  corner: { position: 'absolute', width: 55, height: 55, borderColor: '#FFFFFF', borderWidth: 0 },
  topLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 23 },
  topRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 23 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 23 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 23 },
  message: { minHeight: 20, color: '#C53737', fontSize: 13, textAlign: 'center', marginTop: 8 },
  rescanButton: { alignSelf: 'center', paddingHorizontal: 12, paddingVertical: 4 },
  manualButton: { alignSelf: 'center', height: 40, paddingHorizontal: 25, borderRadius: 22, borderWidth: 1, borderColor: '#DDE7FA', backgroundColor: '#EFF4FF', flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  manualButtonText: { color: BLUE, fontSize: 14, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(13, 21, 39, 0.5)', justifyContent: 'center', paddingHorizontal: 22 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 22 },
  modalTitle: { color: '#080C18', fontSize: 20, fontWeight: '800' },
  modalInput: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: '#DDE3ED', paddingHorizontal: 14, color: '#080C18', fontSize: 16, marginTop: 18 },
  modalMessage: { minHeight: 22, color: '#C53737', fontSize: 13, marginTop: 8 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancelButton: { flex: 1, height: 44, borderRadius: 12, backgroundColor: '#F1F4F9', alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: '#303A4D', fontWeight: '700' },
  searchButton: { flex: 1, height: 44, borderRadius: 12, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' },
  searchText: { color: '#FFFFFF', fontWeight: '700' },
});
