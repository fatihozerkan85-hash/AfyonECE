import { useMemo, useState } from 'react';
import labelsJson from '../data/plan_labels.json';
import { ROOM_AREAS_TR, ROOM_I18N } from '../data/rooms';
import { useLang } from '../i18n/LanguageContext';
import type { LbItem } from './Lightbox';

type PlanMode = 0 | 1 | 2;
type RoomLabel = {
  label_center_pct: number[];
  mode: string;
  anchor_pct?: number[];
};
type PlanLabelSet = { size: number[]; rooms: Record<string, RoomLabel> };
type LabelsFile = Record<string, PlanLabelSet>;

const PLAN_KEYS = ['plan3d_iso_dark', 'plan3d_top_dark'] as const;
const labels = labelsJson as unknown as LabelsFile;

export function PlanStage({
  onZoom,
}: {
  onZoom: (items: LbItem[], index: number) => void;
}) {
  const { t, area, lang } = useLang();
  const [planI, setPlanI] = useState<PlanMode>(0);

  const plans = useMemo(
    () => [
      {
        key: 'iso' as const,
        src: '/assets/plan_extra/plan3d_iso_dark-m.jpg',
        srcset:
          '/assets/plan_extra/plan3d_iso_dark-s.jpg 640w, /assets/plan_extra/plan3d_iso_dark-m.jpg 1200w, /assets/plan_extra/plan3d_iso_dark-l.jpg 1920w',
        alt: t('img.planIso'),
        labelKey: PLAN_KEYS[0],
      },
      {
        key: 'top' as const,
        src: '/assets/plan_extra/plan3d_top_dark-m.jpg',
        srcset:
          '/assets/plan_extra/plan3d_top_dark-s.jpg 640w, /assets/plan_extra/plan3d_top_dark-m.jpg 1200w, /assets/plan_extra/plan3d_top_dark-l.jpg 1600w',
        alt: t('img.planTop'),
        labelKey: PLAN_KEYS[1],
      },
      {
        key: '2d' as const,
        src: '/assets/img/plan_2d_8165-m.jpg',
        srcset: '/assets/img/plan_2d_8165-m.jpg 1200w, /assets/img/plan_2d_8165-l.jpg 1920w',
        alt: t('img.plan2d'),
        labelKey: null,
        note: lang === 'en' ? 'NOT_VERIFIED_2D_EN' : undefined,
      },
    ],
    [t, lang],
  );

  const tabs: { i: PlanMode; key: 'plan.iso' | 'plan.top' | 'plan.2d' }[] = [
    { i: 0, key: 'plan.iso' },
    { i: 1, key: 'plan.top' },
    { i: 2, key: 'plan.2d' },
  ];

  return (
    <div className="plan reveal">
      <div className="plan__tabs" role="tablist">
        {tabs.map((tb) => (
          <button
            key={tb.key}
            role="tab"
            type="button"
            className={`ux-underline${planI === tb.i ? ' is-active' : ''}`}
            aria-selected={planI === tb.i}
            onClick={() => setPlanI(tb.i)}
          >
            {t(tb.key)}
          </button>
        ))}
      </div>
      <div className="plan__stage">
        {plans.map((p, i) => (
          <div
            key={p.key}
            className={`plan__pane${planI === i ? ' is-active' : ''}${p.key === '2d' ? ' plan__2d' : ''}`}
          >
            <img
              src={p.src}
              srcSet={p.srcset}
              sizes="(max-width:820px) 100vw, 60vw"
              alt={p.alt}
              loading="lazy"
              data-plan-2d={p.key === '2d' ? '1' : undefined}
              data-en-gap={p.note}
            />
            {p.labelKey && planI === i && (
              <PlanLabels
                data={labels[p.labelKey]}
                area={area}
                name={(trName) => t(ROOM_I18N[trName])}
              />
            )}
          </div>
        ))}
        <button
          className="plan__zoom"
          type="button"
          aria-label={t('plan.zoom')}
          onClick={() =>
            onZoom(
              plans.map((p, i) => ({
                src: p.srcset.split(', ').at(-1)!.split(' ')[0],
                srcM: p.src,
                cap: t(tabs[i].key),
              })),
              planI,
            )
          }
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}

function PlanLabels({
  data,
  area,
  name,
}: {
  data: PlanLabelSet;
  area: (v: string) => string;
  name: (tr: string) => string;
}) {
  return (
    <div className="plan__labels" aria-hidden="false">
      {Object.entries(data.rooms).map(([trName, room]) => {
        const m2 = ROOM_AREAS_TR[trName];
        const label = `${name(trName)} · ${area(m2)} m²`;
        const [lx, ly] = room.label_center_pct;
        const isCallout = room.mode === 'callout' && 'anchor_pct' in room && room.anchor_pct;
        return (
          <div key={trName} className={`plan-label${isCallout ? ' is-callout' : ''}`}>
            {isCallout && room.anchor_pct && (
              <svg className="plan-label__line" aria-hidden="true">
                <line
                  x1={`${room.anchor_pct[0]}%`}
                  y1={`${room.anchor_pct[1]}%`}
                  x2={`${lx}%`}
                  y2={`${ly}%`}
                  stroke="rgba(176,141,87,.85)"
                  strokeWidth="1"
                />
              </svg>
            )}
            <span
              className="plan-label__txt"
              style={{ left: `${lx}%`, top: `${ly}%` }}
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
