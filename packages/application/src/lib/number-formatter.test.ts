/**
 * Example tests and use cases for number-formatter utility
 * This demonstrates how the number extraction works
 */

import { extractNumber, formatNumberForFlow, isValidNumber } from "./number-formatter";

// Test cases - these show what the utility can handle
const testCases = [
  // Valid numbers with suffix symbols
  { input: "42%", expectedNumber: 42, expectedPrefix: "", expectedSuffix: "%" },
  { input: "1,234.56", expectedNumber: 1234.56, expectedPrefix: "", expectedSuffix: "" },
  { input: "5 sessions", expectedNumber: 5, expectedPrefix: "", expectedSuffix: "sessions" },
  { input: "42.5%", expectedNumber: 42.5, expectedPrefix: "", expectedSuffix: "%" },
  { input: "-15.5", expectedNumber: -15.5, expectedPrefix: "", expectedSuffix: "" },

  // Valid numbers with prefix symbols
  { input: "$1,000", expectedNumber: 1000, expectedPrefix: "$", expectedSuffix: "" },
  { input: "£500.50", expectedNumber: 500.5, expectedPrefix: "£", expectedSuffix: "" },
  { input: "€250", expectedNumber: 250, expectedPrefix: "€", expectedSuffix: "" },

  // Both prefix and suffix
  { input: "$1,234.56 USD", expectedNumber: 1234.56, expectedPrefix: "$", expectedSuffix: "USD" },
  { input: "£500 per month", expectedNumber: 500, expectedPrefix: "£", expectedSuffix: "per month" },

  // Complex suffixes
  { input: "100 marked as conversion goal", expectedNumber: 100, expectedPrefix: "", expectedSuffix: "marked as conversion goal" },

  // Plain numbers
  { input: 42, expectedNumber: 42, expectedPrefix: "", expectedSuffix: "" },
  { input: 1234.56, expectedNumber: 1234.56, expectedPrefix: "", expectedSuffix: "" },

  // Invalid - should return null
  { input: "no numbers here", expectedNumber: null },
  { input: "abc%", expectedNumber: null },
  { input: "", expectedNumber: null },
];

// Example usage in components:
/*

// Simple number display
<NumberFlowValue value={42} />  // Shows: 42 (animated)

// Number with suffix
<NumberFlowValue value="42%" />  // Shows: 42% (animated)

// Number with prefix
<NumberFlowValue value="$1,234.56" />  // Shows: $1,234.56 (animated)

// Both prefix and suffix
<NumberFlowValue value="$1,234.56 USD" />  // Shows: $1,234.56 USD (animated)

// With fallback
<NumberFlowValue value="invalid" fallback="—" />  // Shows: —

// Disable NumberFlow if needed (renders static)
<StatsCard 
  value="42%" 
  enableNumberFlow={false}  // Falls back to plain text
/>

// In StatsCard
<StatsCard
  label="Conversion Rate"
  value="42.5%"  // Automatically uses NumberFlow
  icon={<Target className="h-4 w-4" />}
/>

*/

// Utility functions for testing/validation
export function runTests() {
  console.log("Running number-formatter tests...\n");

  for (const test of testCases) {
    const extracted = extractNumber(test.input);
    const formatted = formatNumberForFlow(test.input);

    console.log(`Input: ${JSON.stringify(test.input)}`);
    console.log(
      `  Extracted: ${extracted} (expected: ${test.expectedNumber})`,
    );

    if (formatted) {
      console.log(
        `  Prefix: "${formatted.prefix}" (expected: "${test.expectedPrefix}")`,
      );
      console.log(
        `  Suffix: "${formatted.suffix}" (expected: "${test.expectedSuffix}")`,
      );
    } else {
      console.log(`  Result: null (expected number was: ${test.expectedNumber})`);
    }

    const passed =
      extracted === test.expectedNumber &&
      (formatted?.prefix === test.expectedPrefix &&
        formatted?.suffix === test.expectedSuffix ||
        (!formatted && test.expectedNumber === null));

    console.log(`  Result: ${passed ? "✓ PASS" : "✗ FAIL"}\n`);
  }
}
