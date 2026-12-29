// The icon package ships one module per icon without per-file types;
// declare exactly the icons this app imports.
declare module '@phosphor-icons/react/dist/csr/*' {
  import type { ComponentType, SVGProps } from 'react'
  export type IconWeight = 'thin' | 'light' | 'regular' | 'bold' | 'fill' | 'duotone'
  export type IconProps = Omit<SVGProps<SVGSVGElement>, 'ref'> & {
    size?: number | string
    weight?: IconWeight
    color?: string
    mirrored?: boolean
  }
  export const ArrowCounterClockwise: ComponentType<IconProps>
  export const ArrowDownLeft: ComponentType<IconProps>
  export const ArrowLeft: ComponentType<IconProps>
  export const ArrowRight: ComponentType<IconProps>
  export const ArrowUpRight: ComponentType<IconProps>
  export const Backspace: ComponentType<IconProps>
  export const CalendarBlank: ComponentType<IconProps>
  export const CaretLeft: ComponentType<IconProps>
  export const CaretRight: ComponentType<IconProps>
  export const Check: ComponentType<IconProps>
  export const CheckCircle: ComponentType<IconProps>
  export const DotsThree: ComponentType<IconProps>
  export const Download: ComponentType<IconProps>
  export const Gear: ComponentType<IconProps>
  export const Lightning: ComponentType<IconProps>
  export const ListChecks: ComponentType<IconProps>
  export const MagnifyingGlass: ComponentType<IconProps>
  export const Pause: ComponentType<IconProps>
  export const Play: ComponentType<IconProps>
  export const Plus: ComponentType<IconProps>
  export const Trash: ComponentType<IconProps>
  export const Upload: ComponentType<IconProps>
  export const Wallet: ComponentType<IconProps>
  export const X: ComponentType<IconProps>
}
