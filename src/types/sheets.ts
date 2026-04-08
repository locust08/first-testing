export type GoogleSheetsTabName = `leads_${string}`;

export type GoogleSheetsSyncAction =
  | "created_tab"
  | "created_headers"
  | "updated_headers"
  | "appended_row"
  | "updated_row"
  | "unchanged";

export interface GoogleSheetsSyncResult {
  readonly ok: boolean;
  readonly action: GoogleSheetsSyncAction;
  readonly spreadsheetId: string;
  readonly tabName: GoogleSheetsTabName;
  readonly rowNumber: number | null;
  readonly warnings: readonly string[];
  readonly errors: readonly string[];
}
