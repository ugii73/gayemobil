import type { Product } from './products';

// Temporary display data, kept separate from future inventory sources.
export const sampleProducts: readonly Product[] = [
  { id: '1', name: 'Oyuncak Araba', barcode: '8691234567890', salePrice: 299, purchasePrice: 220, stockQuantity: 12, criticalStock: 5 },
  { id: '2', name: 'Deri Cüzdan', barcode: '8699876543210', salePrice: 450, purchasePrice: 310, stockQuantity: 3, criticalStock: 5 },
  { id: '3', name: 'Spor Topu', barcode: '8691122334455', salePrice: 199, purchasePrice: 135, stockQuantity: 0, criticalStock: 5 },
  { id: '4', name: 'Çocuk Saati', barcode: '8695566778899', salePrice: 349, purchasePrice: 260, stockQuantity: 7, criticalStock: 5 },
  { id: '5', name: 'Termos', barcode: '8691000000005', salePrice: 259, purchasePrice: 170, stockQuantity: 2, criticalStock: 5 },
  { id: '6', name: 'Defter', barcode: '8691000000006', salePrice: 89, purchasePrice: 48, stockQuantity: 4, criticalStock: 5 },
  { id: '7', name: 'Kulaklık', barcode: '8691000000007', salePrice: 599, purchasePrice: 410, stockQuantity: 1, criticalStock: 3 },
  { id: '8', name: 'Masa Lambası', barcode: '8691000000008', salePrice: 399, purchasePrice: 280, stockQuantity: 0, criticalStock: 4 },
  ...[
    'Kalem Seti', 'Çelik Matara', 'Telefon Kılıfı', 'Şarj Kablosu', 'Bluetooth Hoparlör',
    'Sırt Çantası', 'Ajanda', 'Masa Saati', 'Puzzle', 'Boyama Kitabı', 'Oyuncak Tren',
    'Peluş Ayı', 'Mutfak Önlüğü', 'Kahve Fincanı', 'Cam Sürahi', 'Saklama Kabı',
    'Yoga Matı', 'Pilates Bandı', 'Atlama İpi', 'Spor Çantası', 'Şapka', 'Güneş Gözlüğü',
    'Anahtarlık', 'Cüzdan Kartlığı', 'El Feneri', 'Çerçeve', 'Mum', 'Sabunluk',
    'Havlu Seti', 'Bardak Altlığı', 'Çay Süzgeci', 'Makas', 'Yapıştırıcı', 'Dosya',
    'Not Kağıdı', 'Kitap Ayracı', 'Mouse Pad', 'USB Bellek', 'Powerbank', 'Priz Çoklayıcı',
    'Kablo Düzenleyici', 'Ekran Temizleyici',
  ].map((name, index): Product => ({
    id: String(index + 9),
    name,
    barcode: `869100000${String(index + 9).padStart(4, '0')}`,
    salePrice: 99 + index * 10,
    purchasePrice: 65 + index * 7,
    stockQuantity: 8 + (index % 15),
    criticalStock: 5,
  })),
];
