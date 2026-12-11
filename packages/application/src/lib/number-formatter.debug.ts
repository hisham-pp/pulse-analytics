/**
 * Debug utility to test number extraction
 * Run this in browser console to verify extraction works
 */

import { formatNumberForFlow, extractNumber } from "./number-formatter";

export function debugNumberExtraction() {
  const testCases = [
    "5",
    "0",
    "1,234",
    "1,234.56",
    "42%",
    "$1,234.56",
    "5 sessions",
    "$1,234.56 USD",
  ];

  console.log("=== NUMBER EXTRACTION DEBUG ===\n");

  for (const testCase of testCases) {
    const extracted = extractNumber(testCase);
    const formatted = formatNumberForFlow(testCase);

    console.log(`Input: "${testCase}"`);
    console.log(`  extractNumber: ${extracted}`);
    if (formatted) {
      console.log(`  formatNumberForFlow: {`);
      console.log(`    value: ${formatted.value}`);
      console.log(`    prefix: "${formatted.prefix}"`);
      console.log(`    suffix: "${formatted.suffix}"`);
      console.log(`  }`);
    } else {
      console.log(`  formatNumberForFlow: null`);
    }
    console.log("");
  }
}

// Call this in your component or page to debug:
// import { debugNumberExtraction } from "@/lib/number-formatter.debug";
// useEffect(() => { debugNumberExtraction(); }, []);
