/** Primary site navigation, shared by the desktop header and the mobile menu. */
export interface NavItem {
  label: string
  to: string
  icon: string
  children?: NavItem[]
}

export const MAIN_NAV: NavItem[] = [
  { label: 'Cards', to: '/cards', icon: 'i-fas-layer-group' },
  { label: 'Decks', to: '/decks', icon: 'i-fas-book' },
  { label: 'Deck builder', to: '/builder', icon: 'i-fas-pen-to-square' },
  { label: 'Formats & ban lists', to: '/formats', icon: 'i-fas-scale-balanced' },
  { label: 'Rules FAQ', to: '/rules', icon: 'i-fas-gavel' },
  {
    label: 'More…',
    to: '/more',
    icon: 'i-fas-ellipsis',
    children: [
      { label: 'Planets', to: '/planets', icon: 'i-fas-earth-europe' },
      { label: 'Packs & cycles', to: '/packs', icon: 'i-fas-boxes-stacked' },
      { label: 'Card creator', to: '/card-creator', icon: 'i-fas-paintbrush' },
      { label: 'Print proxies', to: '/print', icon: 'i-fas-print' },
      { label: 'Recent comments', to: '/comments', icon: 'i-fas-comments' },
      { label: 'About this site', to: '/about', icon: 'i-fas-circle-info' },
      { label: 'Style guide', to: '/styleguide', icon: 'i-fas-gear' },
    ],
  },
]
