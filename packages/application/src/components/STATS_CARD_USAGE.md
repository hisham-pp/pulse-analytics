# StatsCard Usage Across Pages

This document tracks where `StatsCard` with animated numbers (`NumberFlowValue`) and animated text (`AnimatedText`) components are used.

## Pages Updated

### 1. **Overview Page** ✅
**Location:** `src/app/(dashboard)/overview/page.tsx`

**Cards Updated:**
- Pageviews → `NumberFlowValue` (animated number counter)
- Unique Visitors → `NumberFlowValue`
- Sessions → `NumberFlowValue`
- Total Clicks → `NumberFlowValue`
- Goal Rate → `NumberFlowValue` (percentage)
- Avg. Dwell → `NumberFlowValue` (duration format)

**Features Used:**
- Size: `small` for compact KPI strip (6 cards)
- Animated counters for all metrics
- Descriptive subtitles for context
- Consistent icon coloring

---

### 2. **Users Page** ✅
**Location:** `src/app/(dashboard)/users/page.tsx`

**Cards Updated:**
- Total Visitors → `NumberFlowValue` (animated number counter)
- Identified Users → `NumberFlowValue`
- Returning Visitors → `NumberFlowValue`
- Top Country → `AnimatedText` (smooth text fade with rolling animation)

**Features Used:**
- Number animation: `1,234` → animated counter
- Text animation: "United States" → rolling character animation
- Localized formatting: `toLocaleString()` for numbers with commas

---

### 2. **Users Page** ✅
**Location:** `src/app/(dashboard)/users/page.tsx`

**Cards Updated:**
- Total Visitors → `NumberFlowValue` (animated number counter)
- Identified Users → `NumberFlowValue`
- Returning Visitors → `NumberFlowValue`
- Top Country → `AnimatedText` (smooth text fade with rolling animation)

**Features Used:**
- Number animation: `1,234` → animated counter
- Text animation: "United States" → rolling character animation
- Localized formatting: `toLocaleString()` for numbers with commas

---

### 3. **Special Events Page** ✅
**Location:** `src/app/(dashboard)/special-events/page.tsx`

**Cards Updated:**
- Configured Events → `NumberFlowValue`
- Special Triggers → `NumberFlowValue`
- Unique Visitors → `NumberFlowValue`
- Goal Conversion Rate → `NumberFlowValue` (with percentage suffix)

**Features Used:**
- Subtitle support: "5 marked as conversion goal"
- Percentage animations: `42.5%` → animated with suffix
- Complex numbers: `1,234` → extracted and animated

---

### 3. **Special Events Page** ✅
**Location:** `src/app/(dashboard)/special-events/page.tsx`

**Cards Updated:**
- Configured Events → `NumberFlowValue`
- Special Triggers → `NumberFlowValue`
- Unique Visitors → `NumberFlowValue`
- Goal Conversion Rate → `NumberFlowValue` (with percentage suffix)

**Features Used:**
- Subtitle support: "5 marked as conversion goal"
- Percentage animations: `42.5%` → animated with suffix
- Complex numbers: `1,234` → extracted and animated

---

### 4. **Performance Page (Core Web Vitals p75)** ✅
**Location:** `src/app/(dashboard)/performance/page.tsx`

**Cards Updated:**
- Vitals Passing "Good" → `NumberFlowValue`
- Active Engagement Avg → `NumberFlowValue` (formatted duration)
- Form Completion Rate → `NumberFlowValue` (percentage)
- Captured JS Errors → `NumberFlowValue`

**Features Used:**
- Size: `small` for compact cards (p-4 padding)
- Icon colors: Conditional coloring based on status
- Subtitles: Additional context below values

---

### 4. **Performance Page (Core Web Vitals p75)** ✅
**Location:** `src/app/(dashboard)/performance/page.tsx`

**Cards Updated:**
- Vitals Passing "Good" → `NumberFlowValue`
- Active Engagement Avg → `NumberFlowValue` (formatted duration)
- Form Completion Rate → `NumberFlowValue` (percentage)
- Captured JS Errors → `NumberFlowValue`

**Features Used:**
- Size: `small` for compact cards (p-4 padding)
- Icon colors: Conditional coloring based on status
- Subtitles: Additional context below values

---

### 5. **Behavior Tab (Behavior & Flows)** ✅
**Location:** `src/components/BehaviorTab.tsx`

**Cards Updated:**
- Bounce Rate → `NumberFlowValue` (percentage)
- Avg Session Depth → `NumberFlowValue` (decimal)
- Returning vs New → `NumberFlowValue` (percentage with complex subtitle)
- Stickiness & Active Time → `NumberFlowValue` (percentage with duration)

**Features Used:**
- Size: `small` for grid layout
- Decimal formatting: `2.15%`, `3.45` pages/session
- Dynamic subtitles: Combining multiple data points

---

### 5. **Behavior Tab (Behavior & Flows)** ✅
**Location:** `src/components/BehaviorTab.tsx`

**Cards Updated:**
- Bounce Rate → `NumberFlowValue` (percentage)
- Avg Session Depth → `NumberFlowValue` (decimal)
- Returning vs New → `NumberFlowValue` (percentage with complex subtitle)
- Stickiness & Active Time → `NumberFlowValue` (percentage with duration)

**Features Used:**
- Size: `small` for grid layout
- Decimal formatting: `2.15%`, `3.45` pages/session
- Dynamic subtitles: Combining multiple data points

---

### 6. **Friction Page (Friction Signals)** ✅
**Location:** `src/app/(dashboard)/friction/page.tsx`

**Cards Updated:**
- Total Friction Signals → `NumberFlowValue`
- Rage Clicks → `NumberFlowValue`
- Dead Clicks → `NumberFlowValue`
- Runtime Errors → `NumberFlowValue`

**Features Used:**
- Localized formatting: `.toLocaleString()` for large numbers
- Icon colors: Different colors for different signal types
- Descriptive subtitles: "Across 42 UI targets"

## Component Features Summary

### StatsCard Props Used

```tsx
// Always used:
label: string              // Card title
value: ReactNode          // Main value (auto-animated)
icon?: ReactNode          // Lucide icon element

// Commonly used:
subtitle?: ReactNode      // Supporting text below value
size?: "small" | "medium" // "small" = p-4, "medium" = p-5
iconColor?: string        // Color from MUTED_ICON_COLORS
variant?: "default" | "truncate"  // Text size/truncation

// Advanced:
enableNumberFlow?: boolean // Auto-detected, but can disable
```

### Animation Types

| Input Type | Component Used | Animation | Example |
|-----------|---|---|---|
| Number | `NumberFlowValue` | Rolling counter | `42` → `1234` |
| Percentage | `NumberFlowValue` | Counter + suffix animation | `"42%"` → `"85.2%"` |
| Currency | `NumberFlowValue` | Prefix + counter + suffix | `"$1,234.56"` → `"$5,678.90"` |
| Duration | `NumberFlowValue` | Counter (plain or formatted) | `"2m 15s"` → `"3m 45s"` |
| Text/Name | `AnimatedText` | Character-by-character roll | `"USA"` → `"France"` |

---

## Color System

All pages use `MUTED_ICON_COLORS` for consistent theming:

```tsx
import { MUTED_ICON_COLORS } from "@/components/theme/mutedColors";

// Available colors:
MUTED_ICON_COLORS.indigo        // Primary/default
MUTED_ICON_COLORS.secondary     // Secondary/info
MUTED_ICON_COLORS.success       // Green (good/positive)
MUTED_ICON_COLORS.warning       // Amber (caution)
MUTED_ICON_COLORS.error         // Red (errors/urgent)
```

---

## Best Practices

1. **Number Formatting:**
   - Use `.toLocaleString()` for large numbers → auto-extracted and animated
   - Use `.toFixed(n)` for decimals → animated with precision
   - Use percentage formatting → animated with `%` suffix

2. **Text Animation:**
   - Country names → `AnimatedText` automatically applied
   - Status messages → automatic detection
   - Disable with `enableNumberFlow={false}` if needed

3. **Card Layout:**
   - `size="small"` for dashboard KPI strips (usually 3-4 columns)
   - `size="medium"` for standalone cards
   - Use `subtitle` for additional context

4. **Icons:**
   - Import from `lucide-react`
   - Size: `h-4 w-4` for consistency
   - Apply color via `iconColor` prop
   - Use `aria-hidden="true"` (auto-applied)

---

## Migration Examples

### Before (MUI CoreStatCard)
```tsx
<CoreStatCard
  label="Total Visitors"
  value={1234}
  subtitle="Unique visitors"
  icon="users"
  iconColor={theme.palette.secondary.main}
/>
```

### After (StatsCard with animations)
```tsx
<StatsCard
  label="Total Visitors"
  value={1234}  // Auto-animated with NumberFlowValue
  subtitle="Unique visitors"
  icon={<Users className="h-4 w-4" />}
  iconColor={MUTED_ICON_COLORS.secondary}
  size="small"
/>
```

---

## Pages Not Yet Updated

- **Overview Page** - ✅ NOW UPDATED
- **Funnel Page** - Custom implementation
- **Heatmap Page** - Custom implementation
- **Clicks Page** - Custom implementation
- **Events Page** - Custom implementation
- **Team Page** - Settings/admin page
- **Settings Page** - Settings/admin page
- **Setup Page** - Onboarding page

These can be migrated when needed following the same pattern.
