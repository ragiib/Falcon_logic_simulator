export interface HelpKeyLike {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
}

export function matchHelpShortcut(e: HelpKeyLike): boolean {
  return e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey;
}
