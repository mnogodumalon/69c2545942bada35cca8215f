// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Artikelerfassung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    artikel_name?: string;
    menge?: number;
    einheit?: LookupValue;
    kategorie?: LookupValue;
    bereits_gekauft?: boolean;
  };
}

export const APP_IDS = {
  ARTIKELERFASSUNG: '69c25446b648ed09ade7c81b',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  artikelerfassung: {
    einheit: [{ key: "stueck", label: "Stück" }, { key: "kg", label: "kg" }, { key: "g", label: "g" }, { key: "liter", label: "Liter" }, { key: "ml", label: "ml" }, { key: "packung", label: "Packung" }, { key: "flasche", label: "Flasche" }, { key: "dose", label: "Dose" }, { key: "bund", label: "Bund" }, { key: "paar", label: "Paar" }],
    kategorie: [{ key: "obst", label: "Obst" }, { key: "gemuese", label: "Gemüse" }, { key: "getraenke", label: "Getränke" }, { key: "haushalt", label: "Haushalt" }, { key: "milchprodukte", label: "Milchprodukte" }, { key: "fleisch_fisch", label: "Fleisch & Fisch" }, { key: "backwaren", label: "Backwaren" }, { key: "tiefkuehlprodukte", label: "Tiefkühlprodukte" }, { key: "hygiene_pflege", label: "Hygiene & Pflege" }, { key: "sonstiges", label: "Sonstiges" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'artikelerfassung': {
    'artikel_name': 'string/text',
    'menge': 'number',
    'einheit': 'lookup/select',
    'kategorie': 'lookup/select',
    'bereits_gekauft': 'bool',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateArtikelerfassung = StripLookup<Artikelerfassung['fields']>;