export type FileMenuItemId = 'new' | 'save' | 'load' | 'import' | 'export' | 'examples' | 'chip';

export interface FileMenuItem {
  id: FileMenuItemId;
  label: string;
  title: string;
}

export const fileMenuItems: readonly FileMenuItem[] = [
  { id: 'new', label: 'New', title: 'New circuit' },
  { id: 'save', label: 'Save', title: 'Save to browser library (Ctrl+S)' },
  { id: 'load', label: 'Load', title: 'Open saved circuits' },
  { id: 'import', label: 'Import', title: 'Import circuit from JSON file' },
  { id: 'export', label: 'Export', title: 'Export circuit to JSON file' },
  { id: 'examples', label: 'Examples', title: 'Open a ready-made example circuit' },
  { id: 'chip', label: 'Save as chip', title: 'Package this circuit as a reusable chip' },
];
