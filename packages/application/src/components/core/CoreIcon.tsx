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
import BarChartIcon from "@mui/icons-material/BarChart";
import BoltIcon from "@mui/icons-material/Bolt";
import BugReportIcon from "@mui/icons-material/BugReport";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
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
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ErrorOutlineOutlinedIcon from "@mui/icons-material/ErrorOutlineOutlined";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import FilterAltIcon from "@mui/icons-material/FilterAlt";
import FilterListIcon from "@mui/icons-material/FilterList";
import GridOnIcon from "@mui/icons-material/GridOn";
import GroupAddOutlinedIcon from "@mui/icons-material/GroupAddOutlined";
import GroupIcon from "@mui/icons-material/Group";
import HeightIcon from "@mui/icons-material/Height";
import HistoryIcon from "@mui/icons-material/History";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import InsightsIcon from "@mui/icons-material/Insights";
import LabelOutlinedIcon from "@mui/icons-material/LabelOutlined";
import LanguageIcon from "@mui/icons-material/Language";
import LaptopIcon from "@mui/icons-material/Laptop";
import LayersIcon from "@mui/icons-material/Layers";
import ListAltIcon from "@mui/icons-material/ListAlt";
import LocalFireDepartmentOutlinedIcon from "@mui/icons-material/LocalFireDepartmentOutlined";
import LogoutIcon from "@mui/icons-material/Logout";
import MemoryIcon from "@mui/icons-material/Memory";
import MenuIcon from "@mui/icons-material/Menu";
import MenuOpenIcon from "@mui/icons-material/MenuOpen";
import MouseIcon from "@mui/icons-material/Mouse";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import PersonIcon from "@mui/icons-material/Person";
import PieChartOutlineIcon from "@mui/icons-material/PieChartOutlineOutlined";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import PublicIcon from "@mui/icons-material/Public";
import RefreshIcon from "@mui/icons-material/Refresh";
import RepeatIcon from "@mui/icons-material/Repeat";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import RouteIcon from "@mui/icons-material/Route";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import ScheduleIcon from "@mui/icons-material/Schedule";
import SearchIcon from "@mui/icons-material/Search";
import SettingsIcon from "@mui/icons-material/Settings";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import ShowChartIcon from "@mui/icons-material/ShowChart";
import SmartphoneIcon from "@mui/icons-material/Smartphone";
import SpeedIcon from "@mui/icons-material/Speed";
import SyncIcon from "@mui/icons-material/Sync";
import TabletAndroidIcon from "@mui/icons-material/TabletAndroid";
import TimelineIcon from "@mui/icons-material/Timeline";
import TouchAppIcon from "@mui/icons-material/TouchApp";
import TrackChangesIcon from "@mui/icons-material/TrackChanges";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TuneOutlinedIcon from "@mui/icons-material/TuneOutlined";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import WhatshotIcon from "@mui/icons-material/Whatshot";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import type { SvgIconProps } from "@mui/material/SvgIcon";

const ICON_MAP = {
  accountTree: AccountTreeOutlinedIcon,
  activity: ShowChartIcon,
  altRoute: AltRouteOutlinedIcon,
  analytics: AnalyticsIcon,
  arrowDown: ArrowDownwardIcon,
  arrowForward: ArrowForwardIcon,
  arrowUp: ArrowUpwardIcon,
  autoAwesome: BoltIcon,
  barChart: BarChartIcon,
  behavior: TimelineIcon,
  bolt: BoltIcon,
  bug: BugReportIcon,
  check: CheckIcon,
  checkCircle: CheckCircleOutlineIcon,
  chevronLeft: ChevronLeftIcon,
  chevronRight: ChevronRightIcon,
  clear: ClearIcon,
  click: TouchAppIcon,
  clock: ScheduleIcon,
  close: CloseIcon,
  code: CodeIcon,
  copy: ContentCopyIcon,
  crown: WorkspacePremiumOutlinedIcon,
  devices: DevicesIcon,
  dns: DnsOutlinedIcon,
  download: DownloadIcon,
  edit: EditOutlinedIcon,
  error: ErrorOutlineOutlinedIcon,
  events: ListAltIcon,
  expand: OpenInFullIcon,
  expandLess: ExpandLessIcon,
  expandMore: ExpandMoreIcon,
  eye: VisibilityIcon,
  eyeOff: VisibilityOffIcon,
  filter: FilterListIcon,
  flame: LocalFireDepartmentOutlinedIcon,
  form: AssignmentTurnedInIcon,
  funnel: FilterAltIcon,
  globe: PublicIcon,
  grid: GridOnIcon,
  groupAdd: GroupAddOutlinedIcon,
  heatmap: WhatshotIcon,
  history: HistoryIcon,
  info: InfoOutlinedIcon,
  insights: InsightsIcon,
  label: LabelOutlinedIcon,
  language: LanguageIcon,
  laptop: LaptopIcon,
  layers: LayersIcon,
  logout: LogoutIcon,
  memory: MemoryIcon,
  menu: MenuIcon,
  menuOpen: MenuOpenIcon,
  mouse: MouseIcon,
  outbound: OpenInNewIcon,
  overview: AssessmentIcon,
  pieChart: PieChartOutlineIcon,
  play: PlayArrowIcon,
  plus: AddIcon,
  refresh: RefreshIcon,
  repeat: RepeatIcon,
  restart: RestartAltIcon,
  route: RouteIcon,
  save: SaveOutlinedIcon,
  scroll: HeightIcon,
  search: SearchIcon,
  settings: SettingsIcon,
  shield: ShieldOutlinedIcon,
  smartphone: SmartphoneIcon,
  speed: SpeedIcon,
  sync: SyncIcon,
  tablet: TabletAndroidIcon,
  target: TrackChangesIcon,
  trash: DeleteOutlinedIcon,
  trendingDown: TrendingDownIcon,
  trendingUp: TrendingUpIcon,
  tune: TuneOutlinedIcon,
  user: PersonIcon,
  users: GroupIcon,
  verified: VerifiedUserOutlinedIcon,
  warning: WarningAmberIcon,
} as const;

export type CoreIconName = keyof typeof ICON_MAP;

export interface CoreIconProps extends Omit<SvgIconProps, "fontSize"> {
  name: CoreIconName;
  size?: "inherit" | "small" | "medium" | "large" | number;
  spin?: boolean;
}

export function CoreIcon({
  name,
  size = "small",
  color = "inherit",
  spin = false,
  sx,
  ...rest
}: CoreIconProps) {
  const IconComp = ICON_MAP[name];
  const fontSize = typeof size === "number" ? undefined : size;
  const mergedSx = [
    typeof size === "number" ? { "&&": { fontSize: size } } : {},
    spin
      ? {
          animation: "pulseSpin 0.9s linear infinite",
          "@keyframes pulseSpin": {
            from: { transform: "rotate(0deg)" },
            to: { transform: "rotate(360deg)" },
          },
        }
      : {},
    ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
  ];

  return (
    <IconComp
      fontSize={fontSize}
      color={color}
      sx={mergedSx}
      aria-hidden="true"
      {...rest}
    />
  );
}
