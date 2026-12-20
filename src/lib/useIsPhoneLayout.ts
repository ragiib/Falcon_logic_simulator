import { PHONE_LAYOUT_QUERY } from '@/lib/layout';
import { useMediaQuery } from '@/lib/useMediaQuery';

export function useIsPhoneLayout(): boolean {
  return useMediaQuery(PHONE_LAYOUT_QUERY);
}
