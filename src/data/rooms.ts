import type { I18nKey } from '../i18n';

export const ROOM_AREAS_TR: Record<string, string> = {
  Mutfak: '12,00',
  'Yatak Odası': '12,30',
  Salon: '21,30',
  Antre: '8,30',
  'Oturma Odası': '11,50',
  Banyo: '4,50',
  'Ebeveyn Banyosu': '3,65',
};

export const ROOM_I18N: Record<string, I18nKey> = {
  Mutfak: 'room.mutfak',
  'Yatak Odası': 'room.yatak',
  Salon: 'room.salon',
  Antre: 'room.antre',
  'Oturma Odası': 'room.oturma',
  Banyo: 'room.banyo',
  'Ebeveyn Banyosu': 'room.ebanyo',
};

export const ROOM_TABLE: { key: I18nKey; m2: string }[] = [
  { key: 'room.antre', m2: '8,30' },
  { key: 'room.salon', m2: '21,30' },
  { key: 'room.mutfak', m2: '12,00' },
  { key: 'room.oturma', m2: '11,50' },
  { key: 'room.yatak', m2: '12,30' },
  { key: 'room.banyo', m2: '4,50' },
  { key: 'room.ebanyo', m2: '3,65' },
  { key: 'room.balkon', m2: '4,80' },
];

export const MAP_CENTER: [number, number] = [38.7872, 30.54514];
export const MAP_POLY_LONLAT: [number, number][] = [
  [30.54498, 38.78695],
  [30.54515, 38.78693],
  [30.54525, 38.78691],
  [30.54538, 38.78743],
  [30.54516, 38.78747],
  [30.54509, 38.78748],
  [30.54498, 38.78695],
];
