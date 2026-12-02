/* Daire Seçici — ayarlar. Canlı siteye taşırken yalnızca burası değişir. */
window.ECE_CONFIG = {
  // "Sanal Turu Gez" düğmesi (iç tur). Canlı sitede kökten çalışır; yerelde 404 verebilir.
  tourUrl: "/pano-salon.html?point=A03",
  // Dış cephe turu sayfası (Cursor FJ-1 çıktısı); ?unit= ile daire kimliği eklenir.
  exteriorTourUrl: "/exterior-tour.html",
  facadeImage: "img/facade_F01.jpg",
  facadeImageSmall: "img/facade_F01_m.jpg",
  storageKey: "ece_daire_secici_v1",
  // Cephe görseli üzerindeki daire bölgeleri (görsel 1024x821 koordinat sisteminde).
  // DOĞRULANMADI: konumlar F01 render'ına gözle yerleştirildi; kalibrasyon için burayı düzenleyin.
  facadeViewBox: [1024, 821],
  faces: [
    { name: "Batı uç", units: [3],
      quad: { TL: [197,128], TR: [330,92], BL: [197,533], BR: [330,538] }, splits: [] },
    { name: "Üst YOL (ön)", units: [2,1],
      quad: { TL: [330,92], TR: [902,232], BL: [330,538], BR: [895,524] }, splits: [0.63] }
  ],
  parapet: 0.057,     // çatı parapeti oranı (kat bantları bunun altından başlar)
  shopsBand: { quad: { TL: [200,540], TR: [895,528], BL: [205,625], BR: [893,574] },
               order: ["D37","D38","D39","D40"] }
};
