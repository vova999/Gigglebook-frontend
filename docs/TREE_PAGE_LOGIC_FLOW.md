# Tree Page Logic Flow - Detailed Analysis

## Overview
The `/tree` page (`app/(main)/tree/page.tsx`) is a comprehensive family tree visualization system that supports multiple tree view types (ancestor, descendant, relationship, hourglass, fan) with interactive navigation, history management, and customizable settings.

---

## 1. Page Initialization & State Management

### Entry Point: `TreePage` Component
**Location:** `app/(main)/tree/page.tsx`

### Initial State Setup
```typescript
const [activeView, setActiveView] = useState<TreeView>('ancestor')
const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null)
const [navigationHistory, setNavigationHistory] = useState<string[]>([])
const [historyIndex, setHistoryIndex] = useState(-1)
const [settingsOpen, setSettingsOpen] = useState(false)
```

**State Variables:**
- `activeView`: Current tree visualization type (ancestor, descendant, hourglass, relationship, fan)
- `selectedPersonId`: Gramps ID of the currently displayed person
- `navigationHistory`: Array of person IDs visited (max 100 items)
- `historyIndex`: Current position in navigation history
- `settingsOpen`: Controls visibility of settings dialog

---

## 2. Initial Person Selection Logic

### URL Parameter & Home Person Resolution
**Location:** `app/(main)/tree/page.tsx` (lines 24-45)

**Flow:**
1. **Read URL Parameters:**
   - `?person=<grampsId>` - Specific person to display
   - `?view=<viewType>` - Tree view type

2. **Priority Order:**
   ```
   URL person param → Home person from settings → null (show empty state)
   ```

3. **Home Person Retrieval:**
   - Calls `getHomePerson()` from `lib/auth/tokens.ts`
   - Reads from `localStorage` tree settings: `settings_tree[treeId].homePerson`
   - Falls back to API if not in localStorage

4. **History Initialization:**
   - If person found, initializes `navigationHistory` with that person
   - Sets `historyIndex` to 0

**Code Flow:**
```typescript
useEffect(() => {
  const personId = searchParams.get('person')
  const view = searchParams.get('view') as TreeView
  
  // Set view if valid
  if (view && ['ancestor', 'descendant', ...].includes(view)) {
    setActiveView(view)
  }
  
  if (personId) {
    // Use URL person
    setSelectedPersonId(personId)
    setNavigationHistory([personId])
    setHistoryIndex(0)
  } else {
    // Fall back to home person
    const homePerson = getHomePerson()
    if (homePerson) {
      setSelectedPersonId(homePerson)
      setNavigationHistory([homePerson])
      setHistoryIndex(0)
    }
  }
}, [searchParams])
```

---

## 3. Person Selection & Navigation

### Person Selection Handler
**Location:** `app/(main)/tree/page.tsx` (lines 47-66)

**Flow:**
1. **Add to History:**
   - Truncates history at current index (removes forward history)
   - Adds new person ID
   - Limits to 100 items (removes oldest if exceeded)

2. **Update State:**
   - Sets `selectedPersonId`
   - Updates `historyIndex` to new position

3. **URL Synchronization:**
   - Updates browser URL with `?person=<id>&view=<view>`
   - Uses `window.history.pushState()` (no page reload)

**Code:**
```typescript
const handlePersonSelect = (personId: string) => {
  const newHistory = navigationHistory.slice(0, historyIndex + 1)
  newHistory.push(personId)
  
  if (newHistory.length > 100) {
    newHistory.shift()
  }
  
  setNavigationHistory(newHistory)
  setHistoryIndex(newHistory.length - 1)
  setSelectedPersonId(personId)
  
  // Update URL
  const params = new URLSearchParams(window.location.search)
  params.set('person', personId)
  params.set('view', activeView)
  window.history.pushState(null, '', `?${params.toString()}`)
}
```

### Navigation Controls
**Location:** `app/(main)/tree/page.tsx` (lines 68-89)

**Back Navigation:**
- Decrements `historyIndex`
- Sets `selectedPersonId` from history at new index
- Only works if `historyIndex > 0`

**Forward Navigation:**
- Increments `historyIndex`
- Sets `selectedPersonId` from history at new index
- Only works if `historyIndex < navigationHistory.length - 1`

**Home Navigation:**
- Retrieves home person from settings
- Calls `handlePersonSelect()` if different from current

---

## 4. Tree View Rendering

### View Router
**Location:** `app/(main)/tree/page.tsx` (lines 91-131)

**Flow:**
1. **Empty State Check:**
   - If no `selectedPersonId`, shows "Please select a person" message

2. **View Type Switch:**
   - `ancestor` → `<AncestorTree />`
   - `descendant` → `<DescendantTree />`
   - `relationship` → `<RelationshipGraph />`
   - `hourglass` / `fan` → "Coming soon" placeholder

3. **Component Props:**
   - `personId`: Current person's Gramps ID
   - `onPersonSelect`: Callback for person clicks

**Code:**
```typescript
const renderTreeView = () => {
  if (!selectedPersonId) {
    return <div>Please select a person...</div>
  }
  
  switch (activeView) {
    case 'ancestor':
      return <AncestorTree personId={selectedPersonId} onPersonSelect={handlePersonSelect} />
    case 'descendant':
      return <DescendantTree personId={selectedPersonId} onPersonSelect={handlePersonSelect} />
    case 'relationship':
      return <RelationshipGraph personId={selectedPersonId} onPersonSelect={handlePersonSelect} />
    // ...
  }
}
```

---

## 5. Ancestor Tree Component Flow

### Component: `AncestorTree`
**Location:** `components/charts/ancestor/AncestorTree.tsx`

### Data Loading Phase
**Lines 18-74**

**Flow:**
1. **Settings Retrieval:**
   - Calls `getTreeSettings()` from `TreeSettings.tsx`
   - Merges with component-level `settings` prop
   - Gets `maxAncestorGenerations` (default: 3)

2. **API Call:**
   - Calls `getTreePeople()` from `lib/api/tree.ts`
   - Parameters:
     - `personId`: Root person Gramps ID
     - `maxAncestors`: From settings
     - `maxDescendants`: 1 (to include root person)
     - `locale`: 'en'

3. **API Request Details:**
   - **Endpoint:** `/api/people/?rules=<encoded>&locale=en&profile=self&extend=event_ref_list,primary_parent_family,family_list`
   - **Filter Rules:**
     ```json
     {
       "function": "or",
       "rules": [
         {
           "name": "IsLessThanNthGenerationAncestorOf",
           "values": [grampsId, maxAncestors + 1]
         },
         {
           "name": "IsLessThanNthGenerationDescendantOf",
           "values": [grampsId, 2]
         }
       ]
     }
     ```
   - **Response:** Array of `PersonNode` objects with extended family data

4. **Data Processing:**
   - Finds root person by Gramps ID
   - Calls `buildAncestorTree()` to construct tree structure

### Tree Building Phase
**Location:** `components/charts/utils/tree-builder.ts` (lines 81-175)

**Recursive Algorithm:**
```typescript
buildAncestorTree(people, handle, depth, maxDepth, visited, baseUrl)
```

**Steps:**
1. **Base Cases:**
   - If `depth > maxDepth` → return `null`
   - If `handle` already visited → return `null` (prevents cycles)

2. **Person Lookup:**
   - Finds person by handle in `people` array
   - If not found → return `null`

3. **Node Creation:**
   - Extracts name, birth date, death date, gender
   - Creates `TreeNode` object

4. **Parent Resolution:**
   - Checks `person.extended.primary_parent_family`
   - Handles multiple field name variations:
     - `father` / `father_handle` / `father_id`
     - `mother` / `mother_handle` / `mother_id`

5. **Recursive Calls:**
   - For each parent found, recursively calls `buildAncestorTree()`
   - Increments depth
   - Adds to `visited` set
   - Adds parent nodes to `node.children`

**Data Structure:**
```typescript
TreeNode {
  data: PersonNode,      // Full person data
  handle: string,         // Internal handle
  gramps_id: string,      // Gramps ID
  name: string,           // Display name
  birth?: string,         // Birth date
  death?: string,         // Death date
  gender?: number,       // 0=female, 1=male
  imageUrl?: string,      // Profile image URL
  children?: TreeNode[]   // Parent nodes (ancestors)
}
```

### D3 Rendering Phase
**Location:** `components/charts/ancestor/AncestorTree.tsx` (lines 77-170)

**Flow:**
1. **SVG Setup:**
   - Clears previous content
   - Creates main `<g>` group for transformations
   - Sets up D3 zoom behavior (scale: 0.1-4x)

2. **Hierarchy Creation:**
   - `d3.hierarchy(treeData)` - Converts tree to D3 hierarchy
   - `d3.tree()` - Calculates layout positions
   - Adjusts coordinates for left-to-right layout (swaps x/y)

3. **Link Rendering:**
   - Creates SVG paths for parent-child connections
   - Uses `d3.linkHorizontal()` for curved paths
   - Styling: muted color, 40% opacity

4. **Node Rendering:**
   - Creates `<g>` group for each person
   - Calls `renderPersonBox()` for each node
   - Positions using `transform="translate(x, y)"`

5. **Auto-Centering:**
   - Calculates bounding box of entire tree
   - Computes scale to fit viewport
   - Applies initial zoom transform

### Person Box Rendering
**Location:** `components/charts/ancestor/AncestorTree.tsx` (lines 173-286)

**Visual Elements:**
1. **Gender Border:**
   - Left edge rectangle (24px wide)
   - Color: Blue (male), Pink (female), Gray (unknown)

2. **Main Box:**
   - White rectangle with border
   - Clickable (calls `onPersonSelect`)

3. **Text Content:**
   - **Name:** Surname, Given (or Given Surname based on settings)
   - **Birth:** `* <date>` (if available)
   - **Death:** `† <date>` (if available)

4. **Name Format:**
   - Respects `settings.nameDisplayFormat`
   - `surname-first`: "Smith, John"
   - `given-first`: "John Smith"

---

## 6. Descendant Tree Component Flow

### Component: `DescendantTree`
**Location:** `components/charts/descendant/DescendantTree.tsx`

**Differences from Ancestor Tree:**
1. **API Call:**
   - `maxAncestors: 1` (to include root)
   - `maxDescendants: <from settings>` (default: 1)

2. **Tree Building:**
   - Uses `buildDescendantTree()` function
   - Traverses `person.extended.families[]` instead of `primary_parent_family`
   - Looks for `children` / `child_ref_list` / `child_handles` in family objects

3. **Layout:**
   - Right-to-left (RTL) direction
   - Uses `DESCENDANT_DIMENSIONS` (wider gaps: `gapX: 60`)

4. **Coordinate Adjustment:**
   - Negates x-coordinate: `d.x = -d.y` (for RTL)

**Tree Building Logic:**
```typescript
buildDescendantTree(people, handle, depth, maxDepth, visited, baseUrl)
```

**Steps:**
1. Gets person's families from `extended.families`
2. For each family, gets children array
3. Recursively builds descendant tree for each child
4. Adds child nodes to `node.children`

---

## 7. Relationship Graph Component Flow

### Component: `RelationshipGraph`
**Location:** `components/charts/relationship/RelationshipGraph.tsx`

### Data Loading
**Lines 33-192**

**API Call:**
- Uses `getRelationshipPeople()` from `lib/api/tree.ts`
- Filter: `DegreesOfSeparation` rule
- Fetches all people within N degrees of separation

**Graph Construction:**
1. **Node Creation:**
   - Creates `RelationshipNode` for each person
   - Initial position: (0, 0) - will be calculated by Graphviz

2. **Edge Creation:**
   - **Parent-Child Edges:**
     - From `person.extended.primary_parent_family`
     - Creates edges: `father → person`, `mother → person`
   - **Marriage Edges:**
     - Between father and mother (if both exist)
     - Deduplicated using `processedFamilies` set

3. **Graphviz Layout:**
   - Generates DOT notation
   - Uses `@hpcc-js/wasm` Graphviz library
   - Layout algorithm: `dot` (hierarchical)
   - Parses SVG output to extract node positions

**DOT Graph Structure:**
```dot
digraph G {
  rankdir=TB;
  node [shape=box];
  
  // Nodes
  "node_<handle1>" [label="Name\nGrampsID"];
  
  // Parent-child edges (define hierarchy)
  "node_father" -> "node_child";
  
  // Marriage edges (no hierarchy constraint)
  "node_father" -> "node_mother" [dir=none, style=bold, color=red, constraint=false];
}
```

### D3 Rendering
**Lines 245-334**

**Flow:**
1. **Edge Rendering:**
   - Draws lines between nodes
   - Marriage edges: Red, bold, 3px
   - Parent-child edges: Gray, 2px

2. **Marriage Indicators:**
   - Red circle at midpoint of marriage edges

3. **Node Rendering:**
   - Similar to ancestor/descendant trees
   - Highlights center person (blue background)

4. **Auto-Centering:**
   - Calculates bounds of all nodes
   - Scales and translates to fit viewport

---

## 8. Settings Management

### Settings Dialog
**Location:** `app/(main)/tree/components/TreeSettings.tsx`

### Settings Structure
```typescript
interface TreeSettings {
  maxAncestorGenerations: number      // Default: 3
  maxDescendantGenerations: number   // Default: 1
  maxDegreeOfSeparation: number      // Default: 2
  maxImagesDisplayed: number         // Default: 50
  nameDisplayFormat: 'surname-first' | 'given-first'
  fanChartColorScheme: 'events' | 'notes' | 'birth' | ...
}
```

### Persistence
- **Storage:** `localStorage.getItem('treeSettings')`
- **Save:** `localStorage.setItem('treeSettings', JSON.stringify(settings))`
- **Load:** On component mount, reads from localStorage
- **Reset:** Restores default values

### Settings Access
- **Getter:** `getTreeSettings()` function (lines 258-277)
- **Usage:** Called by tree components to get current settings
- **Merging:** Component-level `settings` prop overrides localStorage settings

---

## 9. Controls Component

### TreeControls
**Location:** `app/(main)/tree/components/TreeControls.tsx`

**Buttons:**
1. **Home:** Navigate to home person
2. **Back:** Navigate backward in history
3. **Forward:** Navigate forward in history
4. **Person Details:** Link to `/people/<id>` page
5. **Settings:** Opens settings dialog

**Positioning:**
- Absolute positioned at `top-4 left-4`
- `z-index: 20` (above tree content)

---

## 10. API Integration Details

### API Client
**Location:** `lib/api/client.ts` (referenced, not shown)

### Tree API Functions
**Location:** `lib/api/tree.ts`

#### `getTreePeople(grampsId, maxAncestors, maxDescendants, locale)`
- **Purpose:** Fetch people for ancestor/descendant trees
- **Filter Rules:**
  - `IsLessThanNthGenerationAncestorOf`: Gets ancestors
  - `IsLessThanNthGenerationDescendantOf`: Gets descendants
- **Response Processing:**
  - Normalizes `extended` object structure
  - Handles multiple field name variations
  - Maps `family_list` → `families`

#### `getRelationshipPeople(grampsId, maxDegrees, locale)`
- **Purpose:** Fetch people for relationship graph
- **Filter Rule:**
  - `DegreesOfSeparation`: Gets all related people within N degrees
- **Response Processing:**
  - Similar normalization as `getTreePeople`

### Data Normalization
**Issue:** API response structure varies
**Solution:** Normalizes to consistent structure:
```typescript
extended: {
  primary_parent_family: person.primary_parent_family || person.extended?.primary_parent_family,
  families: person.family_list || person.extended?.family_list || person.extended?.families || [],
  event_ref_list: person.event_ref_list || person.extended?.event_ref_list || []
}
```

---

## 11. Complete Data Flow Diagram

```
User Action
    ↓
TreePage Component
    ↓
[URL Params / Home Person] → selectedPersonId
    ↓
Tree View Component (AncestorTree/DescendantTree/RelationshipGraph)
    ↓
getTreePeople() / getRelationshipPeople()
    ↓
API Request with Filter Rules
    ↓
Backend API (/api/people/?rules=...)
    ↓
Response: PersonNode[]
    ↓
buildAncestorTree() / buildDescendantTree() / Graph Construction
    ↓
TreeNode Structure
    ↓
D3 Hierarchy & Layout
    ↓
SVG Rendering (Links + Nodes)
    ↓
User Interaction (Click Person)
    ↓
handlePersonSelect()
    ↓
Update URL + History
    ↓
Re-render with New Person
```

---

## 12. Key Design Patterns

### 1. **History Management**
- Browser-like navigation (back/forward)
- Max 100 items to prevent memory issues
- Truncates forward history on new selection

### 2. **State Synchronization**
- URL params ↔ Component state
- localStorage ↔ Settings
- History ↔ Navigation buttons

### 3. **Recursive Tree Building**
- Depth-limited recursion
- Cycle prevention with `visited` set
- Flexible field name handling

### 4. **D3 Integration**
- Hierarchy → Tree layout → SVG rendering
- Zoom/pan for large trees
- Auto-centering on load

### 5. **Settings Layering**
- Defaults → localStorage → Component props
- View-specific settings (e.g., only show ancestor generations for ancestor view)

---

## 13. Error Handling

### Loading States
- `loading: true` during API calls
- Shows "Loading..." message

### Error States
- `error: string | null`
- Shows error message in red
- Logs to console for debugging

### Edge Cases
- No person selected → Empty state message
- Person not found → Error message
- No data returned → "No data found" message
- Cycle detection → `visited` set prevents infinite loops

---

## 14. Performance Considerations

### Optimizations
1. **History Limit:** Max 100 items
2. **Image Limit:** `maxImagesDisplayed` setting (default: 50)
3. **Depth Limits:** Configurable generation limits
4. **D3 Zoom:** Only renders visible area (with zoom)

### Potential Issues
1. **Large Trees:** Deep ancestor trees can be slow
2. **Many Images:** Loading many profile images
3. **Graphviz:** Relationship graph can be slow for large networks

---

## 15. Future Implementations

### Not Yet Implemented
- **Hourglass View:** Shows both ancestors and descendants
- **Fan Chart:** Radial tree visualization
- **Image Loading:** Currently placeholder (imageUrl set but not rendered)
- **Collapsible Nodes:** For large trees

---

## Summary

The `/tree` page is a sophisticated family tree visualization system with:
- **5 view types** (3 implemented, 2 planned)
- **Interactive navigation** with history
- **Persistent settings** via localStorage
- **D3.js rendering** for scalable tree layouts
- **Graphviz integration** for relationship graphs
- **Flexible API integration** with data normalization
- **Recursive tree building** with cycle prevention

The architecture is modular, with clear separation between:
- Page logic (state, navigation)
- Tree components (data loading, rendering)
- Utilities (tree building, name formatting)
- API layer (data fetching, normalization)




