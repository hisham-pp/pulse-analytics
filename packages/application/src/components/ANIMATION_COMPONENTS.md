# Animation Components Reference

## Overview

Three complementary animation components for displaying dynamic data:

```
┌─────────────────────────────────────────────────────────┐
│  StatsCard (Container)                                  │
│  ┌────────────────────────────────────────────────────┐ │
│  │ Label                               [Icon]         │ │
│  │ ┌──────────────────────────────────────────────┐   │ │
│  │ │ Value (auto-detected)                         │   │ │
│  │ │ - NumberFlowValue (numbers/percentages)      │   │ │
│  │ │ - AnimatedText (text values)                 │   │ │
│  │ └──────────────────────────────────────────────┘   │ │
│  │ Subtitle (optional)                                 │ │
│  └────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

---

## 1. NumberFlowValue Component

**Purpose:** Animate numbers with smooth rolling/scrolling effect

**Input Types Supported:**
- Plain numbers: `42`, `1234.56`, `-15`
- Percentages: `"42%"`, `"85.5%"`
- Currency: `"$1,234.56"`, `"£500"`
- Complex: `"$1,234.56 USD"`, `"5 sessions"`

**How It Works:**
1. Extracts numeric value from input
2. Separates prefix (before number) and suffix (after number)
3. Animates the number using `NumberFlow`
4. Displays prefix, animated number, then suffix

**Animation Effect:**
```
Value: 42 → 128

Frame 1:  [4]2
Frame 2:  [5]2
Frame 3:  [6]2
...
Frame n:  [1]28
```

**Example Usage:**
```tsx
// Number
<NumberFlowValue value={1234} />
// Output: 1234 (animated counter)

// Percentage
<NumberFlowValue value="85.2%" />
// Output: 85.2% (number + suffix animate)

// Currency
<NumberFlowValue value="$5,678.90" />
// Output: $5,678.90 (prefix + number + suffix animate)

// With fallback
<NumberFlowValue value="N/A" fallback="—" />
// Output: — (no valid number found)
```

---

## 2. AnimatedText Component

**Purpose:** Smooth character-by-character text transitions

**Input Types:**
- Text: `"United States"`, `"Connected"`, `"Loading..."`
- Any string value that changes

**How It Works:**
1. Splits text into individual characters
2. Each character rolls down into position
3. Animation: translateY(-1.2em → 0) over 0.5s
4. Uses CSS `@keyframes roll` with ease-out timing

**Animation Effect:**
```
"USA" → "Canada"

Before:  U S A
During:  (rolling down from top)
After:   C a n a d a
```

**Example Usage:**
```tsx
// Country name
<AnimatedText value="France" />
// Output: France (each letter rolls down)

// Status
<AnimatedText value="Connected" />
// Output: Connected (smooth transition)

// With fallback
<AnimatedText value="" fallback="—" />
// Output: — (empty value)
```

---

## 3. StatsCard Component

**Purpose:** Unified container that auto-detects and applies correct animation

**Smart Detection:**
```
Input: value

Is it a number?
├─ YES: Use NumberFlowValue
│       1234 → rolling counter animation
│       "42%" → counter with suffix animation
│       "$5,678" → prefix + counter animation
│
└─ NO: Is it a string?
   ├─ YES: Use AnimatedText
   │       "United States" → character roll animation
   │       "Connected" → smooth text transition
   │
   └─ NO: Render as-is
           null, undefined, JSX elements
```

**All Props:**
```tsx
interface StatsCardProps {
  label: string;                    // Required: Card title
  value: ReactNode;                 // Required: Main value (auto-animated)
  icon?: ReactNode;                 // Icon element
  subtitle?: ReactNode;             // Supporting text
  size?: "small" | "medium";        // "small": p-4, "medium": p-5
  iconColor?: string;               // Color value
  variant?: "default" | "truncate"; // "truncate": text-lg truncate
  enableNumberFlow?: boolean;       // Auto-detect (default: true)
}
```

**Usage:**
```tsx
// Auto-detects number, animates as counter
<StatsCard
  label="Visitors"
  value={1234}
  icon={<Users className="h-4 w-4" />}
/>

// Auto-detects percentage, animates with suffix
<StatsCard
  label="Conversion Rate"
  value="42.5%"
  subtitle="85 of 200 sessions"
  icon={<Target className="h-4 w-4" />}
/>

// Auto-detects text, animates characters
<StatsCard
  label="Top Country"
  value="United States"
  icon={<Globe className="h-4 w-4" />}
/>

// Disable animations if needed
<StatsCard
  label="Status"
  value="Active"
  enableNumberFlow={false}
/>
```

---

## Animation Performance

### NumberFlowValue
- **Library:** @number-flow/react
- **Performance:** 60fps smooth animations
- **Duration:** Auto-calculated based on value change
- **Property:** CSS transforms (GPU accelerated)

### AnimatedText
- **Method:** CSS @keyframes animation
- **Duration:** 0.5s per character set
- **Timing:** ease-out (smooth deceleration)
- **Performance:** Native CSS animations (60fps)

---

## Visual Examples

### NumberFlowValue Animation
```
Current: 1,234 visitors
Updated to: 5,678 visitors

Display:
1234 → 1234 → 1234 → 2234 → 3234 → 4234 → 5234 → 5634 → 5678
      ↓     ↓     ↓     ↓     ↓     ↓     ↓     ↓
      (smooth rolling animation over ~400ms)
```

### AnimatedText Animation
```
Current: "France"
Updated to: "Canada"

Display:
Frame 0: 🡓🡓🡓🡓🡓🡓  (C a n a d a above, fading in)
Frame 1: 🡒🡒🡒🡒🡒🡒  (Halfway down)
Frame 2: Canada   (Complete, fully visible)

Duration: 0.5s, ease-out timing
```

---

## Edge Cases & Fallbacks

### NumberFlowValue
```tsx
// Invalid inputs return fallback
<NumberFlowValue value="no numbers" fallback="—" />
// Output: —

// Empty string returns fallback
<NumberFlowValue value="" fallback="N/A" />
// Output: N/A

// Partial numbers extracted
<NumberFlowValue value="From 42 to 85" />
// Output: 42 (extracts first number only)

// European format supported
<NumberFlowValue value="1.234,56" />
// Output: 1234.56 (comma treated as decimal)
```

### AnimatedText
```tsx
// Empty returns fallback
<AnimatedText value="" fallback="—" />
// Output: —

// Null returns fallback
<AnimatedText value={null} fallback="N/A" />
// Output: N/A

// Special characters animate fine
<AnimatedText value="USA & Canada" />
// Output: USA & Canada (all chars including &)

// Numbers as text animate
<AnimatedText value="2024" />
// Output: 2024 (rolling animation for each digit)
```

---

## Best Practices

### ✅ DO
- Use `NumberFlowValue` for metrics: `1,234`, `42%`, `$5,678.90`
- Use `AnimatedText` for labels: countries, status, names
- Use `StatsCard` for automatic detection
- Apply `MUTED_ICON_COLORS` for consistent theming
- Use `size="small"` for dashboard KPI strips
- Format numbers with `.toLocaleString()` for large numbers

### ❌ DON'T
- Don't manually choose between NumberFlowValue and AnimatedText (let StatsCard auto-detect)
- Don't apply className styling to NumberFlowValue (wrap in container)
- Don't pass very long text to AnimatedText (use truncate class on container)
- Don't mix animation and non-animation inconsistently
- Don't forget subtitle for context (helps UX)

---

## Migration Path

### From CoreStatCard (MUI)
```tsx
// Before
<CoreStatCard
  label="Visitors"
  value={1234}
  subtitle="Total unique"
  icon="users"
  iconColor={theme.palette.secondary.main}
/>

// After
<StatsCard
  label="Visitors"
  value={1234}
  subtitle="Total unique"
  icon={<Users className="h-4 w-4" />}
  iconColor={MUTED_ICON_COLORS.secondary}
/>
```

The migration is drop-in with animations automatically applied!
