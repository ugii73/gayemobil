STOKAPP — Project Overview
1. Proje Tanımı
STOKAPP, Pedro Porro ekibi tarafından geliştirilen, küçük işletmeler için mobil stok ve satış takip uygulamasıdır.
Amaç; ürünlerin barkod üzerinden yönetilmesini, stok hareketlerinin takip edilmesini, satışların kaydedilmesini ve ciro bilgilerinin görüntülenmesini sağlamaktır.
2. Teknoloji
- React Native + Expo
- TypeScript
- Expo Router
- Supabase (ilerleyen geliştirme aşamalarında)
- Android ve iOS desteği
Uygulama çevrimiçi çalışacaktır. İlk sürümde çevrimdışı kullanım ve senkronizasyon bulunmayacaktır.
3. Ana Navigasyon
Uygulamada beş temel sekme bulunacaktır:
1. Ana Sayfa
2. Stok
3. Barkod
4. Ciro
5. Ayarlar
Alt navigasyon tasarımı Baş Tasarımcı tarafından onaylanmıştır. Tasarım değiştirilmeden uygulanmalıdır.
4. Tasarım İlkeleri
- Profesyonel, sade ve modern arayüz
- Beyaz ağırlıklı tasarım
- Mavi vurgu renkleri
- Gereksiz animasyonlardan ve süslemelerden kaçınma
- Tutarlı boşluklar, tipografi ve ikonlar
- Mobil ekran boyutlarına uyum
Onaylanmış tasarımlar, uygulama geliştirme sürecinde referans alınacaktır.
5. İlk Sürüm Kapsamı
- Ürün listesi ve ürün detayları
- Barkod ile ürün arama
- Stok miktarı takibi
- Satış kaydı
- Ciro görüntüleme
- Temel uygulama ayarları
İlk veri setinde yaklaşık 50 barkodlu ürün bulunacaktır. Barkodsuz ürünler ilk sürüm kapsamı dışında tutulabilir.
6. Geliştirme Kuralları
- Önce altyapı, ardından ekranlar geliştirilir.
- Onaylanan tasarımlar izinsiz değiştirilmez.
- Kodlar TypeScript ile yazılır.
- Gereksiz bağımlılıklardan kaçınılır.
- Her geliştirme sonrasında uygulama test edilir.
- Veritabanı entegrasyonundan önce arayüzler örnek verilerle hazırlanabilir.
- Codex, yaptığı değişiklikleri ve test sonuçlarını raporlar.
7. Geliştirme Sırası
1. Expo projesinin kurulması
2. Alt navigasyonun uygulanması
3. Ana Sayfa tasarımının uygulanması
4. Stok yönetimi ekranları
5. Barkod sistemi
6. Satış ve ciro ekranları
7. Supabase entegrasyonu
8. Test ve iyileştirmeler
8. Proje Yönetimi
- Proje sahibi: Kullanıcı
- UI/UX: Baş Tasarımcı
- Teknik planlama ve kod inceleme: Engineer
- Kod geliştirme ve test: Codex
Önemli mimari veya tasarım değişiklikleri proje sahibinin onayı olmadan yapılmaz.
