export type GalleryTab = 'daire' | 'ortak' | 'dis';
export type CapKey =
  | 'salon'
  | 'mutfak'
  | 'oturma'
  | 'yatak'
  | 'ebanyo'
  | 'banyo'
  | 'antre'
  | 'hol'
  | 'koridor'
  | 'facade';

export type GalleryItem = [string, CapKey, string];

export const GALLERY: Record<GalleryTab, GalleryItem[]> = {
  daire: [
    ['salon_03', 'salon', 'w8'],
    ['salon_04', 'salon', ''],
    ['salon_05', 'salon', ''],
    ['mutfak_01', 'mutfak', 'w8'],
    ['mutfak_02', 'mutfak', 't2'],
    ['oturma_01', 'oturma', ''],
    ['oturma_02', 'oturma', ''],
    ['yatak_02', 'yatak', 'w6'],
    ['yatak_01', 'yatak', 'w6'],
    ['ebeveyn_banyo_02', 'ebanyo', ''],
    ['ebeveyn_banyo_01', 'ebanyo', ''],
    ['banyo_01', 'banyo', ''],
    ['banyo_02', 'banyo', ''],
    ['banyo_03', 'banyo', ''],
    ['antre_01', 'antre', ''],
    ['antre_02', 'antre', ''],
  ],
  ortak: [
    ['other_hol_02', 'hol', 'w8'],
    ['other_hol_01', 'hol', 't2'],
    ['other_hol_04', 'hol', ''],
    ['other_hol_03', 'hol', ''],
    ['other_hol_05', 'hol', 'w6'],
    ['other_koridor_01', 'koridor', 'w6'],
  ],
  dis: [
    ['facade_03', 'facade', 't2'],
    ['facade_05', 'facade', 'w8'],
    ['facade_01', 'facade', ''],
    ['facade_04', 'facade', ''],
    ['facade_02', 'facade', 'w6'],
    ['facade_06', 'facade', 'w6'],
  ],
};

export const imgSet = (n: string) => ({
  s: `/assets/img/${n}-s.jpg`,
  m: `/assets/img/${n}-m.jpg`,
  l: `/assets/img/${n}-l.jpg`,
});
