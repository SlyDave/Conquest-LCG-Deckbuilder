/**
 * Nuxt UI theme: semantic colours mapped to our palette (scales in assets/css/theme.css;
 * the colour themes in themes.css swap the ultramarine, gilt and plasma scales),
 * Font Awesome Pro icons for built-in components, and overrides that turn buttons, inputs,
 * cards, modals, tables and badges into bevelled plates with gilt edges.
 */
export default defineAppConfig({
  ui: {
    colors: {
      primary: 'ultramarine',
      secondary: 'gilt',
      success: 'cogitator',
      info: 'plasma',
      warning: 'amber',
      error: 'crimson',
      neutral: 'gunmetal',
    },
    icons: {
      arrowDown: 'i-fas-arrow-down',
      arrowLeft: 'i-fas-arrow-left',
      arrowRight: 'i-fas-arrow-right',
      arrowUp: 'i-fas-arrow-up',
      caution: 'i-fas-circle-exclamation',
      check: 'i-fas-check',
      chevronDoubleLeft: 'i-fas-chevrons-left',
      chevronDoubleRight: 'i-fas-chevrons-right',
      chevronDown: 'i-fas-chevron-down',
      chevronLeft: 'i-fas-chevron-left',
      chevronRight: 'i-fas-chevron-right',
      chevronUp: 'i-fas-chevron-up',
      close: 'i-fas-xmark',
      copy: 'i-far-copy',
      copyCheck: 'i-fas-check',
      dark: 'i-fas-moon',
      drag: 'i-fas-grip-vertical',
      edit: 'i-fas-pencil',
      ellipsis: 'i-fas-ellipsis',
      error: 'i-fas-circle-xmark',
      external: 'i-fas-arrow-up-right-from-square',
      eye: 'i-fas-eye',
      eyeOff: 'i-fas-eye-slash',
      file: 'i-fas-file',
      folder: 'i-fas-folder',
      folderOpen: 'i-fas-folder-open',
      hash: 'i-fas-hashtag',
      info: 'i-fas-circle-info',
      light: 'i-fas-sun',
      loading: 'i-fas-spinner-third',
      menu: 'i-fas-bars',
      minus: 'i-fas-minus',
      panelClose: 'i-fas-sidebar',
      panelOpen: 'i-fas-sidebar-flip',
      plus: 'i-fas-plus',
      reload: 'i-fas-rotate-left',
      search: 'i-fas-magnifying-glass',
      stop: 'i-fas-square',
      star: 'i-fas-star',
      success: 'i-fas-circle-check',
      system: 'i-fas-desktop',
      tip: 'i-fas-lightbulb',
      trash: 'i-fas-trash',
      upload: 'i-fas-upload',
      warning: 'i-fas-triangle-exclamation',
    },
    button: {
      slots: {
        // skin-btn: hook for faction skins (assets/css/skins/*.css); no styles of its own.
        base: 'skin-btn font-semibold uppercase tracking-[0.08em] transition-[color,background-color,box-shadow]',
      },
      compoundVariants: [
        {
          color: 'primary',
          variant: 'solid',
          class:
            'bevel text-(--accent-ink) bg-(--accent-fill) ring ring-inset ring-ultramarine-400/40 hover:bg-(--accent-fill-hover) active:bg-(--accent-fill-active) disabled:bg-(--accent-fill) aria-disabled:bg-(--accent-fill) focus-visible:outline-plasma-300/70',
        },
        {
          color: 'secondary',
          variant: 'solid',
          class:
            'bevel text-gunmetal-950 bg-gilt-400 ring ring-inset ring-gilt-200/40 hover:bg-gilt-300 active:bg-gilt-500',
        },
        {
          color: 'error',
          variant: 'solid',
          class:
            'bevel text-white bg-crimson-700 ring ring-inset ring-crimson-400/40 hover:bg-crimson-600 active:bg-crimson-800 disabled:bg-crimson-700 aria-disabled:bg-crimson-700',
        },
        {
          color: 'neutral',
          variant: 'solid',
          class:
            'bevel metal-texture text-highlighted ring ring-inset ring-(--plate-edge) hover:brightness-110 active:brightness-95',
        },
        {
          color: 'neutral',
          variant: 'outline',
          class: 'ring-(--plate-edge) bg-(--plate-bg)/40 hover:bg-(--plate-bg) bevel',
        },
        { color: 'success', variant: 'solid', class: 'bevel' },
        { color: 'info', variant: 'solid', class: 'bevel' },
        { color: 'warning', variant: 'solid', class: 'bevel' },
      ],
    },
    input: {
      slots: { base: 'bevel-inset' },
      variants: {
        variant: {
          outline: 'bg-muted ring-(--plate-edge)/70',
          subtle: 'bg-muted',
        },
      },
      compoundVariants: [
        {
          color: 'primary',
          variant: ['outline', 'subtle'],
          class: 'focus-visible:ring-2 focus-visible:ring-plasma-300/80',
        },
      ],
    },
    textarea: {
      slots: { base: 'bevel-inset' },
      variants: { variant: { outline: 'bg-muted ring-(--plate-edge)/70' } },
    },
    select: {
      slots: { base: 'bevel-inset' },
      variants: { variant: { outline: 'bg-muted ring-(--plate-edge)/70' } },
    },
    selectMenu: {
      slots: { base: 'bevel-inset' },
      variants: { variant: { outline: 'bg-muted ring-(--plate-edge)/70' } },
    },
    card: {
      slots: {
        root: 'plate metal-texture rounded-(--ui-radius) overflow-hidden',
        header: 'border-b border-(--rule-soft)',
        title: 'stencil text-lg',
        footer: 'border-t border-(--rule-soft)',
      },
      variants: {
        variant: {
          outline: { root: 'ring-0 divide-y-0' },
          subtle: { root: 'ring-0 divide-y-0' },
          soft: { root: 'divide-y-0' },
        },
      },
    },
    modal: {
      slots: {
        overlay: 'bg-gunmetal-950/80 backdrop-blur-[2px]',
        content: 'plate metal-texture divide-(--rule-soft) ring-0',
        title: 'stencil text-lg',
      },
    },
    slideover: {
      slots: {
        overlay: 'bg-gunmetal-950/80',
        content: 'metal-texture divide-(--rule-soft) ring-(--plate-edge)',
      },
    },
    popover: { slots: { content: 'plate ring-0' } },
    dropdownMenu: { slots: { content: 'plate ring-0', separator: 'bg-(--rule-soft)' } },
    tooltip: { slots: { content: 'plate ring-0 text-highlighted' } },
    table: {
      slots: {
        root: 'plate',
        base: 'font-sans',
        thead: 'metal-texture',
        th: 'font-display font-normal uppercase tracking-wider text-xs text-toned border-b border-(--rule)',
        td: 'text-default',
        tr: 'hover:bg-elevated/60',
        separator: 'bg-(--rule)',
      },
    },
    badge: {
      slots: { base: 'font-semibold uppercase tracking-wider rounded-(--ui-radius)' },
      compoundVariants: [
        { variant: 'solid', class: 'bevel' },
        { color: 'primary', variant: 'solid', class: 'bg-(--accent-fill) text-(--accent-ink)' },
        { color: 'error', variant: 'solid', class: 'bg-crimson-700 text-white' },
        { color: 'neutral', variant: 'outline', class: 'ring-(--plate-edge)' },
      ],
    },
    alert: {
      slots: {
        root: 'bevel rounded-(--ui-radius)',
        title: 'font-display tracking-wider uppercase',
      },
    },
    tabs: {
      slots: { list: 'bevel-inset bg-muted rounded-(--ui-radius)', indicator: 'bevel' },
    },
    separator: { slots: { border: 'border-(--rule-soft)' } },
    navigationMenu: {
      slots: { link: 'font-semibold uppercase tracking-[0.12em] text-[0.8rem]' },
    },
  },
})
