# Dashboard Week Filter Bug - Complete Analysis

## Problem Statement
When filtering by week on the Netlify dashboard (https://dbilpd.netlify.app), follower counts always show Week 45 data regardless of which week is selected. Database queries return correct data, so the issue is in the React frontend.

## Root Cause
Two components ignore the `selectedWeeks` prop when displaying follower counts:

### 1. ManagerCard.tsx (Lines 70-99)
```typescript
const sortedData = useMemo(() => {
  const weekMap = new Map();
  // BUG: Uses ALL manager.data, doesn't filter by selectedWeeks
  [...manager.data].sort(/* ... */).forEach(item => {
    weekMap.set(normalizedWeek, item);
  });
  return Array.from(weekMap.values()).sort(/* ... */);
}, [manager.data]); // BUG: Missing selectedWeeks dependency

// Always shows LAST week's followers (KW 45)
const latestFollowers = sortedData[sortedData.length - 1]?.followers || 0;
```

### 2. KPITable.tsx (Lines 109-156)
```typescript
const getProcessedWeeks = (manager: Manager) => {
  const weekMap = new Map<string, LinkedInData>();
  // BUG: Uses ALL manager.data, doesn't filter by selectedWeeks
  manager.data.forEach(entry => {
    weekMap.set(week, {...entry});
  });
  return Array.from(weekMap.values()).sort(/* ... */);
};

const getLatestFollowers = (manager: Manager) => {
  const processedWeeks = getProcessedWeeks(manager); // Uses unfiltered data
  return processedWeeks[processedWeeks.length - 1].followers;
};
```

**Contrast:** Other metrics (posts, likes, comments, shares) correctly filter by `selectedWeeks`:
```typescript
// Line 176-177 - CORRECT
const aPosts = a.data.filter(d =>
  (selectedWeeks.length === 0 || selectedWeeks.includes(d.week))
  && d.postTopic && d.postLink
).length;
```

## Expected Behavior

### Database State (CORRECT)
- KW 42: Rasmus has 7578 followers
- KW 43: Rasmus has 7601 followers
- KW 45: Rasmus has 7655 followers

### Dashboard Display (CURRENT - BROKEN)
- Filter: KW 42 → Shows: 7655 (WRONG - should be 7578)
- Filter: KW 43 → Shows: 7655 (WRONG - should be 7601)
- Filter: KW 45 → Shows: 7655 (CORRECT)
- No filter → Shows: 7655 (CORRECT)

### Dashboard Display (AFTER FIX)
- Filter: KW 42 → Shows: 7578 ✓
- Filter: KW 43 → Shows: 7601 ✓
- Filter: KW 45 → Shows: 7655 ✓
- No filter → Shows: 7655 (latest week) ✓

## Follower Change Logic

When filtering by week, "Weekly Change" should show growth FROM the previous week:

**Examples:**
1. **No filter:** Show latest week (KW 45: 7655), change from KW 43 (7601) = **+54**
2. **KW 43 only:** Show KW 43 (7601), change from KW 42 (7578) = **+23**
3. **KW 42 only:** Show KW 42 (7578), change from previous week in full dataset = **+23** (from KW 41)
4. **KW 42 + KW 43:** Show latest selected (KW 43: 7601), change from KW 42 (7578) = **+23**

**Implementation:**
- Display: Show followers from filtered weeks (latest selected)
- Change: Compare to previous week in FULL dataset (not filtered)

This way, the "change" always represents growth during the displayed week.

## Solution Implementation

### File 1: ManagerCard.tsx
```typescript
// BEFORE (lines 70-93)
const sortedData = useMemo(() => {
  const weekMap = new Map();
  [...manager.data].sort(/* ... */).forEach(item => {
    const normalizedWeek = normalizeWeekFormat(item.week);
    weekMap.set(normalizedWeek, item);
  });
  return Array.from(weekMap.values()).sort(/* ... */);
}, [manager.data]);

// AFTER
const sortedData = useMemo(() => {
  // Filter by selectedWeeks first
  let dataToProcess = manager.data;
  if (selectedWeeks.length > 0) {
    dataToProcess = manager.data.filter(d => selectedWeeks.includes(d.week));
  }

  // Then deduplicate and sort
  const weekMap = new Map();
  [...dataToProcess].sort(/* ... */).forEach(item => {
    const normalizedWeek = normalizeWeekFormat(item.week);
    weekMap.set(normalizedWeek, item);
  });
  return Array.from(weekMap.values()).sort(/* ... */);
}, [manager.data, selectedWeeks]); // Add selectedWeeks to dependencies
```

### File 2: KPITable.tsx
```typescript
// BEFORE (lines 109-130)
const getProcessedWeeks = (manager: Manager) => {
  const weekMap = new Map<string, LinkedInData>();
  manager.data.forEach(entry => {
    // ...
  });
  return Array.from(weekMap.values()).sort(/* ... */);
};

// AFTER
const getProcessedWeeks = (manager: Manager, weeksFilter: string[] = []) => {
  const weekMap = new Map<string, LinkedInData>();

  // Filter data first
  const dataToProcess = weeksFilter.length > 0
    ? manager.data.filter(entry => weeksFilter.includes(entry.week))
    : manager.data;

  dataToProcess.forEach(entry => {
    // ... rest of logic
  });
  return Array.from(weekMap.values()).sort(/* ... */);
};

// Update all calls:
getProcessedWeeks(manager, selectedWeeks)
```

## Testing Plan

1. **Local build:** `cd dashboard-source && npm run build`
2. **Test scenarios:**
   - No filter: Should show KW 45 data (7655 followers for Rasmus)
   - Filter KW 43: Should show KW 43 data (7601 followers for Rasmus)
   - Filter KW 42: Should show KW 42 data (7578 followers for Rasmus)
   - Filter KW 42 + KW 43: Should show KW 43 data (latest selected)
3. **Deploy to Netlify:** Git push triggers automatic deployment
4. **Verify production:** Test same scenarios on https://dbilpd.netlify.app

## Files Modified
1. `dashboard-source/src/components/ManagerCard.tsx`
2. `dashboard-source/src/components/KPITable.tsx`

## Deployment
```bash
cd dashboard-source
npm run build
git add .
git commit -m "Fix: Respect week filter for follower counts display"
git push origin main
```

Netlify will auto-deploy within 2-3 minutes.
