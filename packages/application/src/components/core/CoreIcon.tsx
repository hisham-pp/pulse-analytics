"use client";

import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import AddIcon from "@mui/icons-material/Add";
import AltRouteOutlinedIcon from "@mui/icons-material/AltRouteOutlined";
import AnalyticsIcon from "@mui/icons-material/Analytics";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import AssessmentIcon from "@mui/icons-material/Assessment";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
import BoltIcon from "@mui/icons-material/Bolt";
import BugReportIcon from "@mui/icons-material/BugReport";
import CheckIcon from "@mui/icons-material/Check";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import ClearIcon from "@mui/icons-material/Clear";
import CloseIcon from "@mui/icons-material/Close";
import CodeIcon from "@mui/icons-material/Code";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import DevicesIcon from "@mui/icons-material/Devices";
import DnsOutlinedIcon from "@mui/icons-material/DnsOutlined";
import DownloadIcon from "@mui/icons-material/Download";
import ErrorOutlineOutlinedIcon from "@mui/icons-material/ErrorOutlineOutlined";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import FilterListIcon from "@mui/icons-material/FilterList";
import GroupIcon from "@mui/icons-material/Group";
import HeightIcon from "@mui/icons-material/Height";
import HistoryIcon from "@mui/icons-material/History";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import InsightsIcon from "@mui/icons-material/Insights";
import LanguageIcon from "@mui/icons-material/Language";
import LaptopIcon from "@mui/icons-material/Laptop";
import LayersIcon from "@mui/icons-material/Layers";
import ListAltIcon from "@mui/icons-material/ListAlt";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import MenuOpenIcon from "@mui/icons-material/MenuOpen";
import MouseIcon from "@mui/icons-material/Mouse";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import PersonIcon from "@mui/icons-material/Person";
import PublicIcon from "@mui/icons-material/Public";
import RefreshIcon from "@mui/icons-material/Refresh";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import RouteIcon from "@mui/icons-material/Route";
import ScheduleIcon from "@mui/icons-material/Schedule";
import SearchIcon from "@mui/icons-material/Search";
import SettingsIcon from "@mui/icons-material/Settings";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import SmartphoneIcon from "@mui/icons-material/Smartphone";
import SpeedIcon from "@mui/icons-material/Speed";
import SyncIcon from "@mui/icons-material/Sync";
import TabletAndroidIcon from "@mui/icons-material/TabletAndroid";
import TimelineIcon from "@mui/icons-material/Timeline";
import TouchAppIcon from "@mui/icons-material/TouchApp";
import TuneOutlinedIcon from "@mui/icons-material/TuneOutlined";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import WhatshotIcon from "@mui/icons-material/Whatshot";
import type { SvgIconProps } from "@mui/material/SvgIcon";

const ICON_MAP = {
  accountTree: AccountTreeOutlinedIcon,
  activity: ShowChartIcon,
  altRoute: AltRouteOutlinedIcon,
  analytics: AnalyticsIcon,
  arrowDown: ArrowDownwardIcon,
  arrowForward: ArrowForwardIcon,
  arrowUp: ArrowUpwardIcon,
  behavior: TimelineIcon,
  bolt: BoltIcon,
  bug: BugReportIcon,
  check: CheckIcon,
  chevronLeft: ChevronLeftIcon,
  chevronRight: ChevronRightIcon,
  clear: ClearIcon,
  click: TouchAppIcon,
  clock: ScheduleIcon,
  close: CloseIcon,
  code: CodeIcon,
  copy: ContentCopyIcon,
  devices: DevicesIcon,
  dns: DnsOutlinedIcon,
  download: DownloadIcon,
  error: ErrorOutlineOutlinedIcon,
  events: ListAltIcon,
  expandLess: ExpandLessIcon,
  expandMore: ExpandMoreIcon,
  eye: VisibilityIcon,
  eyeOff: VisibilityOffIcon,
  filter: FilterListIcon,
  form: AssignmentTurnedInIcon,
  funnel: FilterAltIcon,
  globe: PublicIcon,
  heatmap: WhatshotIcon,
  history: HistoryIcon,
  info: InfoOutlinedIcon,
  insights: InsightsIcon,
  language: LanguageIcon,
  laptop: LaptopIcon,
  layers: LayersIcon,
  logout: LogoutIcon,
  menu: MenuIcon,
  menuOpen: MenuOpenIcon,
  mouse: MouseIcon,
  outbound: OpenInNewIcon,
  overview: AssessmentIcon,
  plus: AddIcon,
  refresh: RefreshIcon,
  restart: RestartAltIcon,
  route: RouteIcon,
  scroll: HeightIcon,
  search: SearchIcon,
  settings: SettingsIcon,
  smartphone: SmartphoneIcon,
  speed: SpeedIcon,
  sync: SyncIcon,
  tablet: TabletAndroidIcon,
  trash: DeleteOutlinedIcon,
  tune: TuneOutlinedIcon,
  user: PersonIcon,
  users: GroupIcon,
  warning: WarningAmberIcon,
} as const;

export type CoreIconName = keyof typeof ICON_MAP;

export interface CoreIconProps {
  name: CoreIconName;
  size?: "small" | "medium" | "large" | number;
  color?: SvgIconProps["color"];
  spin?: boolean;
}

export function CoreIcon({
  name,
  size = "small",
  color = "inherit",
  spin = false,
}: CoreIconProps) {
  const IconComp = ICON_MAP[name];
  const fontSize = typeof size === "number" ? undefined : size;
  const sx = {
    ...(typeof size === "number" ? { fontSize: size } : {}),
    ...(spin
      ? {
          animation: "pulseSpin 0.9s linear infinite",
          "@keyframes pulseSpin": {
            from: { transform: "rotate(0deg)" },
            to: { transform: "rotate(360deg)" },
          },
        }
      : {}),
  };

  return <IconComp fontSize={fontSize} color={color} sx={sx} aria-hidden="true" />;
}
