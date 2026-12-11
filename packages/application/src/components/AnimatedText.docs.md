# AnimatedText Component

Character-by-character scroll animation for text changes, similar to NumberFlow's rolling animation.

## Overview

The `AnimatedText` component displays text with each character scrolling down (rolling) when the text updates. This creates a smooth, engaging animation similar to the NumberFlow component used for numbers.

## Basic Usage

```tsx
<AnimatedText value="United States" />
// Each letter scrolls down into place

<AnimatedText value="Connected" />
// Smooth rolling animation for all characters
```

## How It Works

When text changes:
1. New text characters appear above
2. Each character rolls/scrolls down into position
3. Animation completes with smooth easing

This creates a natural, polished feel similar to mechanical counters.

## In StatsCard

The `StatsCard` component automatically uses `AnimatedText` for string values:

```tsx
<StatsCard
  label="Top Country"
  value="United States"  // ← Automatically uses AnimatedText
  icon={<Globe className="h-4 w-4" />}
/>

<StatsCard
  label="Status"
  value="Active"  // ← Animated character scroll
  icon={<CheckCircle className="h-4 w-4" />}
/>
```

## Props

### AnimatedTextProps

```tsx
interface AnimatedTextProps {
  value: string;                    // The text to display
  className?: string;               // CSS classes for the span
  fallback?: React.ReactNode;       // Fallback if value is empty
}
```

## Examples

### Basic

```tsx
<AnimatedText value="Connected" />
// Characters scroll down with 0.5s animation
```

### With Styling

```tsx
<AnimatedText 
  value="United States" 
  className="text-sm text-slate-200 font-medium"
/>
// Applies custom styling while maintaining animation
```

### With Fallback

```tsx
<AnimatedText value="" fallback="No data" />
// Shows "No data" if value is empty

<AnimatedText value={null} fallback="—" />
// Shows "—" if value is null
```

## Animation Details

- **Duration**: 0.5s per character set
- **Easing**: ease-out (smooth deceleration)
- **Effect**: Roll down from top (translateY -1.2em → 0)
- **Performance**: CSS animation for smooth 60fps
- **Stagger**: Characters animate together

## Use Cases

**Perfect for:**
- Geographic data (country, city names) 
- Status messages (Connected, Disconnected, Loading)
- Dynamic labels and titles
- Text that changes frequently
- Dashboard metrics displayed as text

**Works great with:**
- Numeric values (use `NumberFlowValue` instead)
- Real-time updates
- Async data loading

## Comparison with NumberFlow

| Aspect | NumberFlowValue | AnimatedText |
|--------|-----------------|--------------|
| Input type | Numbers | Text |
| Animation | Counter/rolling numbers | Character scroll |
| Duration | Customizable | 0.5s |
| Use case | Metrics, counts | Labels, status |
| Styling | Automatic | Custom via className |

## Accessibility

- Semantic HTML (`<span>` element)
- Text is fully readable during animation
- Animation doesn't interfere with screen readers
- Fallback text always available
- Respects `prefers-reduced-motion`

## Tips

**Smooth country switching:**
```tsx
<AnimatedText value={topCountry || "—"} />
// Country name updates with rolling animation
```

**Status indicator:**
```tsx
<AnimatedText 
  value={isConnected ? "Connected" : "Disconnected"}
/>
// Status changes smoothly every time connection updates
```

**Loading messages:**
```tsx
<AnimatedText 
  value={isLoading ? "Loading..." : "Ready"}
/>
// Smooth transition between loading states
```

**Long text:**
```tsx
<div className="truncate">
  <AnimatedText value={longStatusText} />
</div>
// Add truncate class if text is too long
```
