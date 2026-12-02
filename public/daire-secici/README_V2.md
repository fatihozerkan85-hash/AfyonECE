# Daire Seçici v2 — sinematik sürüm

v1 üzerine yeni katman: `js/fx.js` (Canvas2D efekt motoru), `css/fx.css` (intro, geçişler, panel animasyonları). `app.js` yamalandı (patchView, switchView, detay reveal/count-up, intro). Bağımlılık yok.

- Açılış: karadan fade, "ECE PRESTIGE" harf aralığı reveal'i, cephe Ken Burns geri çekilme, ışık süpürmesi (26 sn'de bir çok hafif tekrar). Atlamak: dokun/tuş, `?intro=0`.
- Hover/seçim: altın–gümüş nokta ağı dalgası + dalgalı genişleyen nokta halkaları + yumuşak bloom; seçili bölge "nefes alan" parıltılı kontur ve yerleşik titreşen noktalar.
- Seçim: yaylı kamera push-in (+ bölgeler arası kayma), vinyet, letterbox çubukları + alt altyazı, "← Tüm cephe"; detay paneli kademeli (stagger) metin açılışı, fiyat sayaç animasyonu.
- Filtre: bölgeler DOM yeniden kurulmadan crossfade, kademeli gecikme + eşleşen bölgelerde kademeli mini ripple. Görünüm geçişi: blur/slide çıkış–giriş + kademeli giriş.
- Ortam: yüzen toz/ışık noktaları, bokeh, film greni (yalnız masaüstü).
- `prefers-reduced-motion`: intro, canvas, kamera, grain, tüm animasyonlar kapalı; yalnız statik seçili kontur.
- Performans: DPR sınırı, mobilde daha az parçacık, ~27 ms ortalama kare süresinde otomatik kalite düşürme (`ECEFX.level`).
Çalıştırma: `cd demo_v2 && python3 -m http.server 8766`.
