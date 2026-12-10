export type CheckResult = 'pass' | 'fail' | 'na' | '';

export interface LimitRange {
  min?: number;
  max?: number;
}

export interface CheckDefinition {
  id: 'rod' | 'coll' | 'buz' | 'gal' | 'pow' | 'ret' | 'cln';
  title: string;
  arabicHint?: string;
  unit?: string;
  limit?: LimitRange;
  isThreePhase?: boolean;
}

export interface AntennaEntry {
  sc: string;
  t: string;
  h: string;
  z: string;
  m: string;
  b: string;
  s: 'yes' | 'no' | '';
}

export interface CastEntry {
  l: string;
  d: string;
}

export interface SiteFields {
  site: string;
  pk: string;
  type: string;
  shared: boolean;
  date: string;
  ev: string;
  con: string;
  ph: string;
  lat: string;
  lng: string;
  tt: string;
  th: string;
  tm: string;
  lay: string;
  pt: string;
  po: string;
  vc: boolean;
  vk: boolean;
  rod: string;
  coll: string;
  buz: CheckResult;
  gal: CheckResult;
  pow1: string;
  pow2: string;
  pow3: string;
  pow4: string;
  pow5: string;
  pow6: string;
  ret: string;
  cln: CheckResult;
  [key: string]: string | boolean;
}

export interface SiteSnapshot {
  f: SiteFields;
  a: AntennaEntry[];
  c: CastEntry[];
  sm: string[];
  sc: string[];
}

export interface AcceptanceDB {
  cur: string;
  ids: string[];
  s: Record<string, SiteSnapshot | null>;
}

export type MediaMap = Record<string, File[]>;

export type SectionId =
  | 'site'
  | 'tower'
  | 'layout'
  | 'antennas'
  | 'power'
  | 'checks'
  | 'shortcomings'
  | 'casting'
  | 'visits';
