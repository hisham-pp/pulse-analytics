/**
 * NumberFlowValue Usage Examples
 * Shows all supported patterns for displaying animated numbers
 */

import { NumberFlowValue } from "./NumberFlowValue";
import { StatsCard } from "./StatsCard";

// ============================================================================
// BASIC USAGE
// ============================================================================

export function BasicNumberExamples() {
  return (
    <div className="space-y-4">
      {/* Plain numbers */}
      <div>
        <h3>Plain Numbers</h3>
        <NumberFlowValue value={42} />
        {/* Shows: 42 */}
      </div>

      {/* Decimal numbers */}
      <div>
        <h3>Decimals</h3>
        <NumberFlowValue value={1234.56} />
        {/* Shows: 1234.56 */}
      </div>

      {/* Negative numbers */}
      <div>
        <h3>Negative Numbers</h3>
        <NumberFlowValue value={-15.5} />
        {/* Shows: -15.5 */}
      </div>
    </div>
  );
}

// ============================================================================
// SUFFIX EXAMPLES (symbols AFTER the number)
// ============================================================================

export function SuffixExamples() {
  return (
    <div className="space-y-4">
      {/* Percentage */}
      <div>
        <h3>Percentage</h3>
        <NumberFlowValue value="42.5%" />
        {/* Shows: 42.5% (animated) */}
      </div>

      {/* Text suffix */}
      <div>
        <h3>Text Suffix</h3>
        <NumberFlowValue value="5 sessions" />
        {/* Shows: 5 sessions (animated) */}
      </div>

      {/* Complex suffix */}
      <div>
        <h3>Complex Suffix</h3>
        <NumberFlowValue value="100 marked as conversion goal" />
        {/* Shows: 100 marked as conversion goal (animated) */}
      </div>
    </div>
  );
}

// ============================================================================
// PREFIX EXAMPLES (symbols BEFORE the number)
// ============================================================================

export function PrefixExamples() {
  return (
    <div className="space-y-4">
      {/* Dollar sign */}
      <div>
        <h3>Currency (Dollar)</h3>
        <NumberFlowValue value="$1,234.56" />
        {/* Shows: $1,234.56 (animated) */}
      </div>

      {/* Pound sign */}
      <div>
        <h3>Currency (Pound)</h3>
        <NumberFlowValue value="£500.50" />
        {/* Shows: £500.50 (animated) */}
      </div>

      {/* Euro sign */}
      <div>
        <h3>Currency (Euro)</h3>
        <NumberFlowValue value="€250" />
        {/* Shows: €250 (animated) */}
      </div>
    </div>
  );
}

// ============================================================================
// PREFIX + SUFFIX EXAMPLES (symbols on BOTH sides)
// ============================================================================

export function PrefixAndSuffixExamples() {
  return (
    <div className="space-y-4">
      {/* Currency with unit */}
      <div>
        <h3>Currency with Unit</h3>
        <NumberFlowValue value="$1,234.56 USD" />
        {/* Shows: $1,234.56 USD (animated) */}
      </div>

      {/* Price per time period */}
      <div>
        <h3>Price Per Period</h3>
        <NumberFlowValue value="£500 per month" />
        {/* Shows: £500 per month (animated) */}
      </div>

      {/* Measurement */}
      <div>
        <h3>Measurement</h3>
        <NumberFlowValue value="~2.5 hours" />
        {/* Shows: ~2.5 hours (animated) */}
      </div>
    </div>
  );
}

// ============================================================================
// ERROR HANDLING & FALLBACKS
// ============================================================================

export function FallbackExamples() {
  return (
    <div className="space-y-4">
      {/* Invalid input with default fallback */}
      <div>
        <h3>Invalid (Default Fallback)</h3>
        <NumberFlowValue value="no numbers here" />
        {/* Shows: — */}
      </div>

      {/* Invalid input with custom fallback */}
      <div>
        <h3>Invalid (Custom Fallback)</h3>
        <NumberFlowValue value="invalid data" fallback="N/A" />
        {/* Shows: N/A */}
      </div>

      {/* Empty string */}
      <div>
        <h3>Empty String</h3>
        <NumberFlowValue value="" fallback="No data" />
        {/* Shows: No data */}
      </div>
    </div>
  );
}

// ============================================================================
// FORMATTING OPTIONS
// ============================================================================

export function FormattingExamples() {
  return (
    <div className="space-y-4">
      {/* Default formatting */}
      <div>
        <h3>Default Format</h3>
        <NumberFlowValue value={1234567} />
        {/* Shows: 1234567 (animated) */}
      </div>

      {/* Compact notation */}
      <div>
        <h3>Compact Format</h3>
        <NumberFlowValue value={1234567} format="compact" />
        {/* Shows: 1.2M (animated) */}
      </div>

      {/* Compact with custom styling */}
      <div>
        <h3>Styled Compact Number</h3>
        <div className="text-3xl font-bold text-blue-500">
          <NumberFlowValue value={1234567} format="compact" />
        </div>
        {/* Shows: 1.2M in blue, large text */}
      </div>
    </div>
  );
}

// ============================================================================
// INTEGRATION WITH STATSCARDS
// ============================================================================

export function StatsCardExamples() {
  return (
    <div className="grid grid-cols-2 gap-4">
      {/* Simple number card */}
      <StatsCard label="Visitors" value="1,234" />
      {/* NumberFlow enabled by default */}

      {/* Percentage card */}
      <StatsCard label="Conversion Rate" value="42.5%" size="small" />
      {/* Shows: 42.5% with animation */}

      {/* Currency card */}
      <StatsCard label="Revenue" value="$12,345.67" size="small" />
      {/* Shows: $12,345.67 with animation */}

      {/* With subtitle */}
      <StatsCard
        label="Completion Rate"
        value="85.2%"
        subtitle="2,340 of 2,750 users"
        size="small"
      />
      {/* Shows: 85.2% with animated transition, subtitle below */}

      {/* Disable NumberFlow for text values */}
      <StatsCard
        label="Status"
        value="Active"
        enableNumberFlow={false}
      />
      {/* Shows: Active (no animation, plain text) */}
    </div>
  );
}

// ============================================================================
// SUPPORTED FORMATS - QUICK REFERENCE
// ============================================================================

/*

SUFFIX (AFTER NUMBER):
  "42%"                                 → 42%
  "5 sessions"                          → 5 sessions
  "100 marked as conversion goal"       → 100 marked as conversion goal

PREFIX (BEFORE NUMBER):
  "$1,234.56"                           → $1,234.56
  "£500"                                → £500
  "€250"                                → €250

PREFIX + SUFFIX:
  "$1,234.56 USD"                       → $1,234.56 USD
  "£500 per month"                      → £500 per month
  "~2.5 hours"                          → ~2.5 hours

PLAIN NUMBERS:
  42                                    → 42
  1234.56                               → 1234.56
  -15.5                                 → -15.5

FORMATTING:
  format="compact"  → "1.2M" instead of "1200000"
  format="default"  → "1200000" (default)

STYLING:
  className="text-3xl font-bold text-white"  → Apply CSS classes

FALLBACK:
  fallback="—"      → Display when no number found
  fallback="N/A"    → Custom fallback text

*/
