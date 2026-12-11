import type { ComponentProps } from 'react'

type IconProps = Omit<ComponentProps<'svg'>, 'children'> & { size?: number }

function lineIcon(...paths: string[]) {
  return function Icon({ size = 24, ...props }: IconProps) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      {paths.map((path) => <path d={path} key={path} />)}
    </svg>
  }
}

export const Activity = lineIcon('M2 12h4l3-7 5 14 3-7h5')
export const ArrowDownLeft = lineIcon('M17 7 7 17', 'M7 8v9h9')
export const ArrowLeft = lineIcon('m11 5-7 7 7 7', 'M4 12h16')
export const ArrowRight = lineIcon('m13 5 7 7-7 7', 'M20 12H4')
export const ArrowUpRight = lineIcon('M6 18 18 6', 'M8 6h10v10')
export const Box = lineIcon('m12 3 9 5-9 5-9-5 9-5Z', 'M3 8v8l9 5 9-5V8', 'M12 13v8')
export const Check = lineIcon('m5 12 4 4L19 6')
export const CircleDollarSign = lineIcon('M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z', 'M12 6v12', 'M16 8.5h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8')
export const Copy = lineIcon('M8 8h12v12H8z', 'M16 4H4v12')
export const Gem = lineIcon('M3 9 7 4h10l4 5-9 11L3 9Z', 'M3 9h18', 'm9 4-1 5 4 11 4-11-1-5')
export const LayoutDashboard = lineIcon('M3 3h8v11H3z', 'M15 3h6v6h-6z', 'M15 13h6v8h-6z', 'M3 18h8v3H3z')
export const Link2 = lineIcon('M9 15 15 9', 'M7 17l-1 1a3.5 3.5 0 0 1-5-5l5-5a3.5 3.5 0 0 1 5 0', 'm17 7 1-1a3.5 3.5 0 0 1 5 5l-5 5a3.5 3.5 0 0 1-5 0')
export const LogOut = lineIcon('M10 4H4v16h6', 'm16 7 5 5-5 5', 'M8 12h13')
export const MousePointer2 = lineIcon('m5 3 14 10-7 1-3 7L5 3Z')
export const Plus = lineIcon('M12 4v16', 'M4 12h16')
export const RefreshCw = lineIcon('M20 8a8 8 0 0 0-13-3L4 8', 'M4 4v4h4', 'M4 16a8 8 0 0 0 13 3l3-3', 'M20 20v-4h-4')
export const Settings = lineIcon('M4 7h16', 'M4 17h16', 'M8 4v6', 'M16 14v6')
export const ShoppingBag = lineIcon('M5 8h14l1 13H4L5 8Z', 'M9 10V6a3 3 0 0 1 6 0v4')
export const Wallet = lineIcon('M4 6h15v13H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z', 'M19 10h3v5h-6v-5h3')
export const ImagePlus = lineIcon('M14 20H4V5h10', 'm4 16 4-4 6 6', 'M16 8h6', 'M19 5v6')
export const Save = lineIcon('M4 4h13l3 3v13H4V4Z', 'M8 4v6h8V4', 'M8 20v-6h8v6')

