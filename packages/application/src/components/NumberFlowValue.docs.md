# NumberFlowValue Component

Animated number display with automatic symbol extraction using [@number-flow/react](https://www.npmjs.com/package/@number-flow/react).

## Overview

The `NumberFlowValue` component displays numbers with smooth counting animations. It automatically extracts numeric values from strings containing symbols, percentages, and formatting, while preserving the suffix for display.

## Basic Usage

### Simple Numbers

```tsx
<NumberFlowValue value={42} />
// Renders: 42 (animated)

<NumberFlowValue value={1234.56} />
// Renders: 1234.56 (animated)
```

### Numbers with Symbols

```tsx
<NumberFlowValue value="42%" />
// Renders: 42% (animated)

<NumberFlowValue value="$1,234.56" />
// Renders: $1,234.56 (animated)

<NumberFlowValue value="5 sessions" />
// Renders: 5 sessions (animated)

<NumberFlowValue value="$1,234.56 USD" />
// Renders: $1,234.56 USD (animated, with both prefix and suffix)

<NumberFlowValue value="£500 per month" />
// Renders: £500 per month (animated)
```

### With Fallback

If no valid number is found, the fallback is displayed:

```tsx
<NumberFlowValue value="invalid" fallback="—" />
// Renders: —

<NumberFlowValue value="N/A" fallback="No data" />
// Renders: No data
```

## In StatsCard

The `StatsCard` component automatically uses `NumberFlowValue` for string/number values:

```tsx
<StatsCard
  label="Conversion Rate"
  value="42.5%"
  icon={<Target className="h-4 w-4" />}
  iconColor={MUTED_ICON_COLORS.success}
/>
```

Disable it if needed:

```tsx
<StatsCard
  label="Status"
  value="Active"
  enableNumberFlow={false}  // Renders as plain text
/>
```

## Supported Formats

The number formatter recognizes:

| Input | Extracted Number | Prefix | Suffix |
|-------|------------------|--------|--------|
| `"42%"` | `42` | (empty) | `%` |
| `"$1,234"` | `1234` | `$` | (empty) |
| `"$1,234.56 USD"` | `1234.56` | `$` | `USD` |
| `"£500"` | `500` | `£` | (empty) |
| `"€250 per month"` | `250` | `€` | `per month` |
| `"-15.5"` | `-15.5` | (empty) | (empty) |
| `"5 sessions"` | `5` | (empty) | `sessions` |
| `"42"` | `42` | (empty) | (empty) |
| `42` | `42` | (empty) | (empty) |

## Props

### NumberFlowValueProps

```tsx
interface NumberFlowValueProps {
  value: string | number;
  className?: string;           // CSS classes for the span
  fallback?: React.ReactNode;   // Fallback if no number found (default: "—")
  format?: "default" | "compact";
}
```

### Examples

```tsx
// Custom styling
<NumberFlowValue
  value="42%"
  className="text-3xl font-bold text-blue-500"
/>

// Compact notation (1.2k instead of 1200)
<NumberFlowValue
  value={1200}
  format="compact"
/>

// Custom fallback
<NumberFlowValue
  value="unknown"
  fallback="N/A"
/>
```

## Utility Functions

### extractNumber

Extracts numeric value from a string:

```tsx
import { extractNumber } from "@/lib/number-formatter";

extractNumber("42%");        // 42
extractNumber("$1,234.56");  // 1234.56
extractNumber("invalid");    // null
```

### formatNumberForFlow

Returns object with value, prefix, suffix, and original:

```tsx
import { formatNumberForFlow } from "@/lib/number-formatter";

formatNumberForFlow("42%");
// { value: 42, prefix: "", suffix: "%", original: "42%" }

formatNumberForFlow("$1,234.56");
// { value: 1234.56, prefix: "$", suffix: "", original: "$1,234.56" }

formatNumberForFlow("$1,234.56 USD");
// { value: 1234.56, prefix: "$", suffix: "USD", original: "$1,234.56 USD" }

formatNumberForFlow("5 sessions");
// { value: 5, prefix: "", suffix: "sessions", original: "5 sessions" }

formatNumberForFlow("invalid");
// null
```

### isValidNumber

Check if a value contains a valid number:

```tsx
import { isValidNumber } from "@/lib/number-formatter";

isValidNumber("42%");     // true
isValidNumber("invalid"); // false
```

## Hook

### useIsValidNumber

React hook to check validity in components:

```tsx
import { useIsValidNumber } from "@/components/NumberFlowValue";

export function MyComponent({ value }) {
  const isValid = useIsValidNumber(value);
  
  return isValid ? (
    <NumberFlowValue value={value} />
  ) : (
    <span>Invalid number</span>
  );
}
```

## Edge Cases

### Invalid Inputs

```tsx
<NumberFlowValue value="no numbers" fallback="—" />
// Renders: —

<NumberFlowValue value="" fallback="Empty" />
// Renders: Empty
```

### Complex Suffixes

```tsx
<NumberFlowValue value="100 marked as conversion goal" />
// Renders: 100 marked as conversion goal (animated)
// Extracts: 100, suffix: "marked as conversion goal"
```

### European Format

```tsx
<NumberFlowValue value="1.234,56" />
// Correctly parses as 1234.56
```

## Performance

- Uses `useMemo` to cache formatted values
- `willChange` prop on NumberFlow for optimized animations
- No re-extractions on render if value hasn't changed

## Accessibility

- Semantic HTML (`<span>` elements)
- Numbers are properly announced by screen readers
- Fallback text is always readable
