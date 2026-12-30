import type { NavIconName } from '@/components/layout/nav-icon';
import type { TopNavItem } from '@/lib/parent/nav';

export interface TutorNavItem extends TopNavItem {
  readonly icon: NavIconName;
}

/** The six approved sections. Unbuilt sections remain visible but inert. */
export const TUTOR_NAV: readonly TutorNavItem[] = [
  { label: 'Home', href: '/tutor', icon: 'home', exact: true },
  { label: 'Calendar', href: '/tutor/calendar', icon: 'calendar' },
  { label: 'Students', href: '/tutor/students', icon: 'students', comingSoon: true },
  { label: 'Lessons', href: '/tutor/lessons', icon: 'lessons', comingSoon: true },
  { label: 'Earnings', href: '/tutor/earnings', icon: 'earnings', comingSoon: true },
  { label: 'Resources', href: '/tutor/resources', icon: 'resources', comingSoon: true },
];

/** Working tools that are not one of the six sections. */
export const TUTOR_TOOLS: readonly TutorNavItem[] = [
  { label: 'Booking requests', href: '/tutor/requests', icon: 'requests' },
  { label: 'Availability', href: '/tutor/availability', icon: 'availability' },
  { label: 'Services', href: '/tutor/services', icon: 'services' },
  { label: 'Getting paid', href: '/tutor/payments', icon: 'payments' },
];

const PRIMARY_ON_MOBILE = 4;

/** Phone and tablet: four destinations in the bar, everything else under More. */
export const TUTOR_BOTTOM_NAV = TUTOR_NAV.slice(0, PRIMARY_ON_MOBILE);

export const TUTOR_MORE: readonly TutorNavItem[] = [
  ...TUTOR_TOOLS,
  { label: 'My profile', href: '/tutor/profile', icon: 'profile' },
  ...TUTOR_NAV.slice(PRIMARY_ON_MOBILE),
];
