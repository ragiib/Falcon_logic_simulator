export interface ShortcutItem {
  keys: string;
  action: string;
}

export interface ShortcutGroup {
  title: string;
  items: ShortcutItem[];
}

export const shortcutGroups: ShortcutGroup[] = [
  {
    title: 'Editing',
    items: [
      { keys: 'Ctrl/Cmd + Z', action: 'Undo' },
      { keys: 'Ctrl/Cmd + Shift + Z or Ctrl/Cmd + Y', action: 'Redo' },
      { keys: 'Ctrl/Cmd + C', action: 'Copy' },
      { keys: 'Ctrl/Cmd + V', action: 'Paste' },
      { keys: 'Ctrl/Cmd + D', action: 'Duplicate' },
      { keys: 'Ctrl/Cmd + A', action: 'Select all' },
      { keys: 'Delete or Backspace', action: 'Delete selection' },
    ],
  },
  {
    title: 'File',
    items: [{ keys: 'Ctrl/Cmd + S', action: 'Save to browser library' }],
  },
  {
    title: 'Canvas',
    items: [
      { keys: 'Scroll', action: 'Zoom' },
      { keys: 'Middle or right mouse drag', action: 'Pan' },
      { keys: 'Left drag on empty space', action: 'Box select' },
      { keys: 'Shift + click', action: 'Add to selection' },
      { keys: 'Click a switch or clock', action: 'Toggle its value' },
    ],
  },
  {
    title: 'Help',
    items: [{ keys: '?', action: 'Open this help' }],
  },
];
