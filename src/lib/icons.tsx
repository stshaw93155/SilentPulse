/**
 * Centralized icon exports using iconoir-react.
 * All dashboard components import from '@/lib/icons' instead of 'lucide-react'.
 *
 * This shim wraps iconoir-react components to accept the lucide-style `size` prop
 * in addition to iconoir's native `width`/`height`, ensuring drop-in compatibility.
 *
 * ALL iconoir component names are verified against iconoir-react v7.
 */
import React from 'react'
import type { SVGProps } from 'react'

// ── Icon type including both styles ──────────────────────────────
type IconProps = SVGProps<SVGSVGElement> & {
    size?: number | string
    color?: string
}

type IconoirComponent = React.ComponentType<SVGProps<SVGSVGElement>>

/**
 * Wraps an iconoir component so it accepts the lucide-style `size` prop.
 * size={N} maps to width={N} height={N}
 */
function wrap(Icon: IconoirComponent): React.FC<IconProps> {
    const Wrapped: React.FC<IconProps> = ({ size, width, height, color, style, ...rest }) => {
        const resolvedSize = size ?? width ?? height ?? 24
        return (
            <Icon
                width={resolvedSize}
                height={resolvedSize}
                color={color}
                style={style}
                {...rest}
            />
        )
    }
    Wrapped.displayName = (Icon as React.FC).displayName || 'Icon'
    return Wrapped
}

// ── Import all iconoir components we need ────────────────────────
import {
    // Navigation
    ArrowLeft as _ArrowLeft,
    ArrowRight as _ArrowRight,
    ArrowUpRight as _ArrowUpRight,
    NavArrowLeft as _NavArrowLeft,
    NavArrowDown as _NavArrowDown,
    NavArrowRight as _NavArrowRight,

    // Status / alerts
    WarningTriangle as _WarningTriangle,
    WarningCircle as _WarningCircle,
    CheckCircle as _CheckCircle,
    XmarkCircle as _XmarkCircle,
    BellNotification as _BellNotification,
    ShieldCheck as _ShieldCheck,
    Shield as _Shield,
    HelpCircle as _HelpCircle,
    InfoCircle as _InfoCircle,

    // Actions
    Plus as _Plus,
    Xmark as _Xmark,
    Trash as _Trash,
    Refresh as _Refresh,
    SendDiagonal as _SendDiagonal,
    Play as _Play,
    SwitchOn as _SwitchOn,
    Copy as _Copy,

    // Web / links
    Internet as _Internet,
    Globe as _Globe,
    Link as _Link,
    OpenInWindow as _OpenInWindow,
    ShareAndroid as _ShareAndroid,
    GitBranch as _GitBranch,

    // Monitoring / analytics
    Activity as _Activity,
    StatsUpSquare as _StatsUpSquare,
    StatsDownSquare as _StatsDownSquare,
    StatsReport as _StatsReport,
    Minus as _Minus,
    Wifi as _Wifi,
    Server as _Server,
    MoreVert as _MoreVert,
    MoreHoriz as _MoreHoriz,
    Network as _Network,
    DashboardSpeed as _DashboardSpeed,

    // Time
    Clock as _Clock,
    Calendar as _Calendar,

    // Communication
    Mail as _Mail,
    ChatBubble as _ChatBubble,
    Phone as _Phone,
    ElectronicsChip as _ElectronicsChip,

    // User / account
    User as _User,
    Lock as _Lock,
    CreditCard as _CreditCard,
    LogOut as _LogOut,

    // Data / content
    Page as _Page,
    Code as _Code,
    Laptop as _Laptop,
    Community as _Community,
    Database as _Database,
    Search as _Search,
    Map as _Map,
    MediaImage as _MediaImage,
    Dashboard as _Dashboard,
    Label as _Label,

    // Site profiles
    CartAlt as _CartAlt,
    Building as _Building,
    Palette as _Palette,

    // States / misc
    ShieldLoading as _ShieldLoading,
    Sparks as _Sparks,
    Crown as _Crown,
    DollarCircle as _DollarCircle,

    // Settings
    Settings as _Settings,

} from 'iconoir-react'

// ── Wrapped exports (lucide-compatible names) ─────────────────────
export const ArrowLeft = wrap(_ArrowLeft)
export const ArrowRight = wrap(_ArrowRight)
export const ArrowUpRight = wrap(_ArrowUpRight)
export const ChevronLeft = wrap(_NavArrowLeft)
export const ChevronDown = wrap(_NavArrowDown)
export const ChevronRight = wrap(_NavArrowRight)
export const ChevronUp = wrap(_ArrowUpRight)

export const AlertTriangle = wrap(_WarningTriangle)
export const AlertCircle = wrap(_WarningCircle)
export const CheckCircle = wrap(_CheckCircle)
export const CheckCircle2 = wrap(_CheckCircle)
export const Check = wrap(_CheckCircle)
export const XCircle = wrap(_XmarkCircle)
export const Bell = wrap(_BellNotification)
export const Shield = wrap(_Shield)
export const ShieldCheck = wrap(_ShieldCheck)
export const HelpCircle = wrap(_HelpCircle)
export const InfoCircle = wrap(_InfoCircle)

export const Plus = wrap(_Plus)
export const X = wrap(_Xmark)
export const Trash2 = wrap(_Trash)
export const RefreshCw = wrap(_Refresh)
export const Send = wrap(_SendDiagonal)
export const Play = wrap(_Play)
export const Power = wrap(_SwitchOn)
export const Copy = wrap(_Copy)

export const Globe = wrap(_Globe)
export const Globe2 = wrap(_Internet)
export const Link2 = wrap(_Link)
export const ExternalLink = wrap(_OpenInWindow)
export const Share2 = wrap(_ShareAndroid)
export const GitBranch = wrap(_GitBranch)
export const Anchor = wrap(_Link)

export const Activity = wrap(_Activity)
export const TrendingUp = wrap(_StatsUpSquare)
export const TrendingDown = wrap(_StatsDownSquare)
export const BarChart2 = wrap(_StatsReport)
export const Minus = wrap(_Minus)
export const Zap = wrap(_Sparks)
export const Wifi = wrap(_Wifi)
export const Server = wrap(_Server)
export const MoreVertical = wrap(_MoreVert)
export const MoreHorizontal = wrap(_MoreHoriz)
export const Network = wrap(_Network)
export const Gauge = wrap(_DashboardSpeed)

export const Clock = wrap(_Clock)
export const Calendar = wrap(_Calendar)

export const Mail = wrap(_Mail)
export const MessageSquare = wrap(_ChatBubble)
export const Phone = wrap(_Phone)
export const Smartphone = wrap(_Phone)
export const Webhook = wrap(_ElectronicsChip)

export const User = wrap(_User)
export const Lock = wrap(_Lock)
export const CreditCard = wrap(_CreditCard)
export const LogOut = wrap(_LogOut)

export const FileText = wrap(_Page)
export const Code = wrap(_Code)
export const Code2 = wrap(_Code)
export const Monitor = wrap(_Laptop)
export const Users = wrap(_Community)
export const Database = wrap(_Database)
export const Search = wrap(_Search)
export const Map = wrap(_Map)
export const Image = wrap(_MediaImage)
export const LayoutDashboard = wrap(_Dashboard)
export const Tag = wrap(_Label)

// Site profile icons (also used directly)
export const CartAlt = wrap(_CartAlt)
export const Building = wrap(_Building)
export const Building2 = wrap(_Building)
export const Palette = wrap(_Palette)

export const Loader2 = wrap(_ShieldLoading)
export const Sparkles = wrap(_Sparks)
export const Crown = wrap(_Crown)
export const DollarSign = wrap(_DollarCircle)
export const DollarCircle = wrap(_DollarCircle)

export const Settings = wrap(_Settings)
