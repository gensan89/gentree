// ============================================================================
// GenTree - Type Definitions
// ============================================================================

export interface Person {
  id: string;
  // Tab 1: Basic
  fullName: string;
  alias: string;
  gender: 'male' | 'female' | 'unknown';
  isAlive: boolean;
  generation: number;
  branch: string;

  // Tab 2: Details
  birthDate: string;
  birthPlace: string;
  occupation: string;
  education: string;
  religion: string;
  deathDate: string;
  burialPlace: string;
  posthumousName: string; // Tên thụy / Pháp danh

  // Tab 3: Relationships
  parentId: string | null;       // Father/Mother who owns this child
  spouseIds: string[];           // Multiple spouse support
  childrenIds: string[];         // Direct children

  // Tab 4: Notes
  notes: string;

  // Spouse metadata
  spouseType?: 'primary' | 'secondary' | 'divorced';
  spouseOfId?: string; // If this person is a spouse entry, who are they married to
}

export interface SpouseRelation {
  personId: string;
  spouseId: string;
  type: 'primary' | 'secondary' | 'divorced';
  childrenIds: string[];
}

export interface FamilyTree {
  id: string;
  name: string;
  subtitle: string;
  origin: string;
  author: string;
  description: string;
  members: Record<string, Person>;
  spouseRelations: SpouseRelation[];
  rootId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TreeTemplate {
  id: string;
  name: string;
  svgContent: string;
  thumbnail: string;
  isBuiltIn: boolean;
  bounds: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
}

export type WorkspaceMode = 'manage' | 'design';

// ──── Element Library with Categories ────
export type ElementCategoryType = 'textbox' | 'arrow' | 'couplet' | 'decoration' | 'other';

export interface ElementCategory {
  id: string;
  name: string;                 // Display name, e.g. "Khung tên đời 1"
  type: ElementCategoryType;    // Grouping type
  description: string;
}

export interface ElementItem {
  id: string;
  categoryId: string;           // Belongs to which category
  name: string;
  svgContent: string;           // Raw SVG markup
  width: number;                // Natural width
  height: number;               // Natural height
  // For textbox type: where to place text inside the SVG
  textAnchor?: { x: number; y: number }; // % from top-left
  textStyle?: {
    fontSize: number;
    fontFamily: string;
    color: string;
    fontWeight: string;
    textAnchor: 'start' | 'middle' | 'end';
  };
}

// Which element item is active for each category type in the design
export type ActiveElements = Record<string, string | null>; // categoryId -> itemId

// Connector style between generations
export interface ConnectorStyle {
  type: 'straight' | 'elbow' | 'curved';
  color: string;
  width: number;
  dashArray: string;
  arrowEnd: boolean;
}

export interface ViewState {
  zoom: number;
  panX: number;
  panY: number;
}

export interface LayoutNode {
  personId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  generation: number;
  spouseNodes: LayoutNode[];
  childNodes: LayoutNode[];
}

export interface AppState {
  // Trees
  trees: FamilyTree[];
  activeTreeId: string | null;
  
  // UI State
  selectedPersonId: string | null;
  editingPersonId: string | null;
  showPersonModal: boolean;
  showMetadataModal: boolean;
  showTemplateManager: boolean;
  showMemberList: boolean;
  sidebarCollapsed: boolean;
  
  // Workspace
  workspaceMode: WorkspaceMode;
  elementCategories: ElementCategory[];    // category groups
  elementItems: ElementItem[];             // all imported SVG elements
  activeElements: ActiveElements;          // which item is active per category
  connectorStyle: ConnectorStyle;          // connector line style

  // View
  viewState: ViewState;
  activeTemplate: string | null;
  templates: TreeTemplate[];

  // Actions - Tree management
  createTree: (name: string) => void;
  deleteTree: (id: string) => void;
  setActiveTree: (id: string) => void;
  updateTreeMetadata: (data: Partial<FamilyTree>) => void;

  // Actions - Person management
  addPerson: (person: Partial<Person>, parentId?: string | null) => string;
  updatePerson: (id: string, data: Partial<Person>) => void;
  deletePerson: (id: string) => void;
  addSpouse: (personId: string, spouse: Partial<Person>, type?: SpouseRelation['type']) => string;
  addChild: (parentId: string, spouseId: string | null, child: Partial<Person>) => string;

  // Actions - UI
  setSelectedPerson: (id: string | null) => void;
  setEditingPerson: (id: string | null) => void;
  setShowPersonModal: (show: boolean) => void;
  setShowMetadataModal: (show: boolean) => void;
  setShowTemplateManager: (show: boolean) => void;
  setShowMemberList: (show: boolean) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setWorkspaceMode: (mode: WorkspaceMode) => void;
  addElementCategory: (cat: ElementCategory) => void;
  updateElementCategory: (id: string, data: Partial<ElementCategory>) => void;
  deleteElementCategory: (id: string) => void;
  addElementItem: (item: ElementItem) => void;
  deleteElementItem: (id: string) => void;
  setActiveElement: (categoryId: string, itemId: string | null) => void;
  setConnectorStyle: (style: Partial<ConnectorStyle>) => void;

  // Actions - View
  setViewState: (state: Partial<ViewState>) => void;
  resetView: () => void;
  setActiveTemplate: (id: string | null) => void;
  addTemplate: (template: TreeTemplate) => void;
  updateTemplate: (id: string, data: Partial<TreeTemplate>) => void;
  deleteTemplate: (id: string) => void;

  // Actions - Import/Export
  exportTreeJSON: () => string;
  importTreeJSON: (json: string) => void;
  resetTree: () => void;

  // Helper
  getActiveTree: () => FamilyTree | null;
  getPerson: (id: string) => Person | undefined;
  getChildren: (parentId: string) => Person[];
  getSpouses: (personId: string) => Person[];
  getSpouseRelations: (personId: string) => SpouseRelation[];
}
