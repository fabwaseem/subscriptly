import { HugeiconsIcon, type HugeiconsIconProps, type IconSvgElement } from "@hugeicons/react";
import {
  Alert02Icon,
  AlertCircleIcon,
  Archive01Icon,
  ArchiveRestoreIcon,
  ArrowDown01Icon,
  ArrowDown02Icon,
  ArrowDownRight01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ArrowUp01Icon,
  ArrowUp02Icon,
  ArrowUpDownIcon,
  ArrowUpRight01Icon,
  BanIcon,
  BarChartIcon,
  BellOffIcon,
  BotIcon,
  Calendar03Icon,
  CalendarClockIcon,
  CalendarPlus01Icon,
  Cancel01Icon,
  ChartLineIcon,
  CheckmarkCircle01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  CloudIcon,
  CodeIcon,
  Copy01Icon,
  CreditCardIcon,
  Delete02Icon,
  Download01Icon,
  ExternalLinkIcon,
  FileBracesIcon,
  FileSpreadsheetIcon,
  Gamepad01Icon,
  GlobeIcon,
  GridViewIcon,
  HeartPulseIcon,
  Home01Icon,
  IdentityCardIcon,
  InformationCircleIcon,
  Key01Icon,
  LandmarkIcon,
  Layers01Icon,
  LayoutListIcon,
  Loading03Icon,
  Logout01Icon,
  MailCheckIcon,
  MinusSignIcon,
  Moon02Icon,
  MoreHorizontalIcon,
  MusicNote01Icon,
  Notification03Icon,
  OctagonXIcon as OctagonXDataIcon,
  PauseIcon,
  PencilEdit02Icon,
  PieChart01Icon,
  PiggyBankIcon,
  PlayIcon,
  Plug01Icon,
  PlusSignIcon,
  ReceiptDollarIcon,
  ReceiptTextIcon,
  RepeatIcon,
  Search01Icon,
  Settings01Icon,
  ShapesIcon,
  ShieldCheckIcon,
  SidebarLeftIcon,
  SparklesIcon,
  Sun03Icon,
  Tag01Icon,
  TestTube01Icon,
  Tick01Icon,
  TickDoubleIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  Upload01Icon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons";

/**
 * Icon system — Hugeicons (standard outline style) behind the component
 * names the codebase already uses, so call sites keep their `size-*`
 * classes and prop shapes. Sizes stay surface-appropriate; the point of
 * the library is its drawn style, not scale.
 */

export type IconProps = Omit<HugeiconsIconProps, "icon">;
export type AppIcon = (props: IconProps) => React.ReactNode;

function makeIcon(icon: IconSvgElement): AppIcon {
  function Icon({ strokeWidth = 1.5, ...props }: IconProps) {
    return <HugeiconsIcon icon={icon} strokeWidth={strokeWidth} {...props} />;
  }
  return Icon;
}

export const AlertCircle = makeIcon(AlertCircleIcon);
export const Archive = makeIcon(Archive01Icon);
export const ArchiveRestore = makeIcon(ArchiveRestoreIcon);
export const ArrowDown = makeIcon(ArrowDown02Icon);
export const ArrowDownRight = makeIcon(ArrowDownRight01Icon);
export const ArrowLeft = makeIcon(ArrowLeft01Icon);
export const ArrowRight = makeIcon(ArrowRight01Icon);
export const ArrowUp = makeIcon(ArrowUp02Icon);
export const ArrowUpDown = makeIcon(ArrowUpDownIcon);
export const ArrowUpRight = makeIcon(ArrowUpRight01Icon);
export const Ban = makeIcon(BanIcon);
export const BarChart3 = makeIcon(BarChartIcon);
export const Bell = makeIcon(Notification03Icon);
export const BellOff = makeIcon(BellOffIcon);
export const Bot = makeIcon(BotIcon);
export const CalendarClock = makeIcon(CalendarClockIcon);
export const CalendarDays = makeIcon(Calendar03Icon);
export const CalendarPlus = makeIcon(CalendarPlus01Icon);
export const ChartLine = makeIcon(ChartLineIcon);
export const ChartPie = makeIcon(PieChart01Icon);
export const Check = makeIcon(Tick01Icon);
export const CheckCheck = makeIcon(TickDoubleIcon);
export const CheckCircle = makeIcon(CheckmarkCircle01Icon);
export const CheckCircle2 = makeIcon(CheckmarkCircle02Icon);
export const CheckIcon = makeIcon(Tick01Icon);
export const ChevronDown = makeIcon(ArrowDown01Icon);
export const ChevronDownIcon = makeIcon(ArrowDown01Icon);
export const ChevronLeft = makeIcon(ArrowLeft01Icon);
export const ChevronLeftIcon = makeIcon(ArrowLeft01Icon);
export const ChevronRight = makeIcon(ArrowRight01Icon);
export const ChevronRightIcon = makeIcon(ArrowRight01Icon);
export const ChevronUpIcon = makeIcon(ArrowUp01Icon);
export const CircleAlert = makeIcon(AlertCircleIcon);
export const CircleCheckIcon = makeIcon(CheckmarkCircle02Icon);
export const Clock = makeIcon(Clock01Icon);
export const Cloud = makeIcon(CloudIcon);
export const Code = makeIcon(CodeIcon);
export const Copy = makeIcon(Copy01Icon);
export const CreditCard = makeIcon(CreditCardIcon);
export const Download = makeIcon(Download01Icon);
export const ExternalLink = makeIcon(ExternalLinkIcon);
export const FileJson = makeIcon(FileBracesIcon);
export const FileSpreadsheet = makeIcon(FileSpreadsheetIcon);
export const FlaskConical = makeIcon(TestTube01Icon);
export const Gamepad = makeIcon(Gamepad01Icon);
export const Globe = makeIcon(GlobeIcon);
export const HeartPulse = makeIcon(HeartPulseIcon);
export const Home = makeIcon(Home01Icon);
export const IdCard = makeIcon(IdentityCardIcon);
export const InfoIcon = makeIcon(InformationCircleIcon);
export const Key = makeIcon(Key01Icon);
export const Landmark = makeIcon(LandmarkIcon);
export const Layers = makeIcon(Layers01Icon);
export const LayoutGrid = makeIcon(GridViewIcon);
export const List = makeIcon(LayoutListIcon);
export const Loader2Icon = makeIcon(Loading03Icon);
export const LogOut = makeIcon(Logout01Icon);
export const MailCheck = makeIcon(MailCheckIcon);
export const Minus = makeIcon(MinusSignIcon);
export const Moon = makeIcon(Moon02Icon);
export const MoreHorizontal = makeIcon(MoreHorizontalIcon);
export const Music = makeIcon(MusicNote01Icon);
export const OctagonXIcon = makeIcon(OctagonXDataIcon);
export const PanelLeftIcon = makeIcon(SidebarLeftIcon);
export const Pause = makeIcon(PauseIcon);
export const Pencil = makeIcon(PencilEdit02Icon);
export const PiggyBank = makeIcon(PiggyBankIcon);
export const Play = makeIcon(PlayIcon);
export const Plug = makeIcon(Plug01Icon);
export const Plus = makeIcon(PlusSignIcon);
export const Receipt = makeIcon(ReceiptDollarIcon);
export const ReceiptText = makeIcon(ReceiptTextIcon);
export const Repeat = makeIcon(RepeatIcon);
export const Search = makeIcon(Search01Icon);
export const SearchIcon = makeIcon(Search01Icon);
export const Settings = makeIcon(Settings01Icon);
export const Shapes = makeIcon(ShapesIcon);
export const ShieldCheck = makeIcon(ShieldCheckIcon);
export const Sparkles = makeIcon(SparklesIcon);
export const Sun = makeIcon(Sun03Icon);
export const Tag = makeIcon(Tag01Icon);
export const Tags = makeIcon(Tag01Icon);
export const Trash2 = makeIcon(Delete02Icon);
export const TrendingDown = makeIcon(TrendingDownIcon);
export const TrendingUp = makeIcon(TrendingUpIcon);
export const TriangleAlert = makeIcon(Alert02Icon);
export const TriangleAlertIcon = makeIcon(Alert02Icon);
export const Upload = makeIcon(Upload01Icon);
export const Wallet = makeIcon(Wallet01Icon);
export const XIcon = makeIcon(Cancel01Icon);
