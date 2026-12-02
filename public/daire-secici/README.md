# ECE Prestige Konutları — Daire Seçici (demo)

Bağımlılıksız statik sayfa (HTML + CSS + vanilla JS). Derleme gerekmez.

## Çalıştırma
    cd daire-secici && python3 -m http.server 8765      # sonra http://127.0.0.1:8765/
(`file://` ile de açılır; veri `js/data.js` içine gömülüdür.)
Yönetici modu: `?admin=1` veya sağ üstteki "Yönetici" düğmesi. Doğrudan birim: `#u=3-2`. Başlangıç görünümü: `?view=grid|plan|list`.

## Siteye alma (ŞİMDİ YAPILMADI)
Klasörü `C:\ece-prestige-site\public\daire-secici\` olarak kopyalayın (yalnızca yeni dosyalar) → `/daire-secici/`.
Tur bağlantıları `js/config.js` içinde: `tourUrl` (`/pano-salon.html?point=A03`) ve `exteriorTourUrl` (`/exterior-tour.html?unit=<id>`).

## Dosyalar
- `index.html`, `css/app.css`, `css/fonts.css`, `js/app.js`, `js/config.js`, `js/data.js`
- `data/building.json`, `data/facade_orient.json` — kaynak kopyaları (salt okunur alındı)
- `img/facade_F01.jpg` (+ `_m`) — ECE_v6_8r5_day_CAM_F01 renderından; `plan_2d_8165-m.jpg`, `logo-ece.png`, `favicon.png` — site varlıkları
- `fonts/` — Cormorant Garamond + Jost (sitedeki @fontsource ile aynı)

## Veri
Alanlar, tip planı, yön: building.json / facade_orient.json (gerçek).
**Fiyat ve durumlar örnek veridir** (fiyatlar building.json'daki örnek fiyatlar; durum dağılımı demo için yeniden atandı) ve arayüzde "Örnek veri" olarak etiketlidir.
`js/data.js` `_tools/build_data.py` ile üretildi. Yönetici değişiklikleri yalnızca tarayıcı localStorage'ında tutulur (anahtar `ece_daire_secici_v1`).

## Bilinen sınırlar
- Cephe üzerindeki bölge konumları render'a gözle yerleştirildi (DOĞRULANMADI); `config.js` içindeki `faces` ile ayarlanır.
- Bu açıdan yalnız Daire 1, 2, 3 ve dükkanlar görünür; 4, 5, 6 için "Kat Planı" şeması vardır.
