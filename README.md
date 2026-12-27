# Gaye Oyuncak - Barkod ve Stok Yönetim Sistemi (Mobil Uygulama)

Bu repository, Dokuz Eylül Üniversitesi Yönetim Bilişim Sistemleri Bölümü **Bilişim Sistemleri Analizi ve Tasarımı** dersi kapsamında (Danışman: Prof. Dr. Yılmaz Gökşen), Denizli'de faaliyet gösteren **Gaye Oyuncak** işletmesi için geliştirilen **Barkod ve Stok Yönetim Sistemi** projesinin mobil uygulama sürümünü içermektedir.

## Problem

Gaye Oyuncak, oyuncak, cüzdan ve kemer gibi ürünlerin perakende satışını yapan bir işletmedir. Projede ele alınan temel sorun, ürünlerin üzerindeki fiyat etiketlerinin zaman içinde eski kalması ve enflasyon nedeniyle güncelliğini yitirmesidir. Bu durum, satış sırasında güncel olmayan fiyatların kullanılmasına ve işletmenin zararına satış yapmasına yol açabilmektedir.

## Önerilen Çözüm

Bu sorunu çözmek amacıyla ürünlerin üzerine fiyat etiketi yerine **barkod** yapıştırılması ve gerektiğinde barkod okutularak güncel fiyata anında erişilmesi hedeflenmiştir. Bu yaklaşım, birbiriyle senkronize çalışan üç temel bileşen üzerine kurulmuştur:

- **Web Tabanlı Yönetim Paneli:** Stok takibi, ürün ekleme, fiyat güncelleme, azalan/tükenen stok göstergeleri, satış geçmişi ve gelir-gider kayıtları üzerinden grafik analizleri.
- **Mobil Uygulama (Bu Repo):** Sahada kolay kullanım için tasarlanmış barkod okuyucu, güncel fiyat görüntüleme, satış kaydı ve salt okunur özet ekranları.
- **Bulut Veritabanı (Supabase):** Web ve mobil uygulamaların gerçek zamanlı ve senkronize çalışmasını sağlayan ortak veri katmanı. Ürün isimleri, barkodlar, alış/satış fiyatları ve stok adetleri gibi ham veriler doğrudan işletme sahibinden temin edilmiştir; satış ID'si ve satış tarihi gibi türetilmiş veriler sistem tarafından üretilmektedir.

## Mobil Uygulamanın Kapsamı

Mobil uygulama, yönetim paneline kıyasla daha sade ve hızlı kullanım odağıyla geliştirilmiştir:

- **Barkod Okutma ve Satış:** Kameradan barkod okutarak (EAN-13, EAN-8, UPC-A, CODE-128) veya gerektiğinde manuel girişle ürünün güncel fiyatına ulaşma ve satış kaydı oluşturma. Yapılan her satış veritabanına iletilerek stok miktarına ve ciroya anında yansır.
- **Ana Sayfa:** Günlük ciro özeti ve son satışların takibi.
- **Stok Listesi:** Ürün adı, stok kodu veya barkodla arama; stokta, azalan ve tükenen ürün filtreleri ile ürün detay görüntüleme.
- **Ciro Ekranı:** Günlük, haftalık ve aylık dönemlerde satış grafiği görüntüleme.
- **İşlem Geçmişi:** Tarih aralığı ve işlem türüne göre filtrelenebilir satış geçmişi.
- **Kimlik Doğrulama:** Supabase Auth ile güvenli oturum açma ve kapatma.

## Kullanılan Teknolojiler

- React Native & Expo (`expo-router`, `expo-camera`, `expo-symbols`, `react-native-reanimated`)
- TypeScript
- Supabase (PostgreSQL, Auth, Row Level Security, RPC)
- AsyncStorage
- EAS Build (Android)

## Proje Ekibi ve İş Bölümü

Ekip içinde her alan birbiriyle bağlantılı olduğu için şeffaflık ve düzenli iletişim esas alınmış; geliştirme sürecinde karşılaşılan problemlere ortak kararlarla çözüm üretilen çevik bir çalışma yöntemi benimsenmiştir.

- **Uygar Gökay Selçuk:** Mobil uygulama geliştirme
- **Mustafa Tuna Özen:** Web uygulaması geliştirme ([Gaye Oyuncak Web Uygulaması](https://github.com/mustafatunaa/gaye-oyuncak))
- **Özberk Öz:** Veritabanı tasarımı ve yönetimi
- **Ömer Eskin:** İşletme ile iletişim ve ekip içi koordinasyon

Geliştirme, kod inceleme ve dokümantasyon süreçlerinde destek araçları olarak **ChatGPT (GPT)** ve **Gemini** kullanılmıştır.

## Lisans

Tüm Hakları Saklıdır (All Rights Reserved) - `Copyright (c) 2026 Uygar (ugii73)`.

Bu repository yalnızca portföy ve kod inceleme amacıyla public olarak paylaşılmaktadır. Yazarın önceden yazılı izni olmadan kopyalanamaz, değiştirilemez, dağıtılamaz veya ticari/ticari olmayan amaçlarla kullanılamaz. Detaylar için [LICENSE](LICENSE) dosyasına bakabilirsiniz.
