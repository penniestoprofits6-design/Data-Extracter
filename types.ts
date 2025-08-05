
export enum AppState {
  LANDING = 'landing',
  UPLOAD = 'upload',
  PROCESSING = 'processing',
  PREVIEW = 'preview',
  EXPORTED = 'exported',
}

export type ExtractedRow = {
  [key: string]: string | number;
};

export type ExtractedData = ExtractedRow[];

export enum Theme {
  LIGHT = 'light',
  DARK = 'dark',
  SEPIA = 'sepia',
}

export type GoogleSheet = {
    id: string;
    name: string;
};
