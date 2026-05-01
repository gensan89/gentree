// ============================================================================
// GenTree - Zustand Store with localStorage persistence
// ============================================================================
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import type { AppState, FamilyTree, Person, SpouseRelation, ElementCategory, ElementItem } from './types';
import { saveTreeToFirebase, deleteTreeFromFirebase } from './firebase';

function createDefaultPerson(overrides: Partial<Person> = {}): Person {
  return {
    id: uuidv4(),
    fullName: '',
    alias: '',
    gender: 'male',
    isAlive: true,
    generation: 1,
    branch: '',
    birthDate: '',
    birthPlace: '',
    occupation: '',
    education: '',
    religion: '',
    deathDate: '',
    burialPlace: '',
    posthumousName: '',
    parentId: null,
    spouseIds: [],
    childrenIds: [],
    notes: '',
    ...overrides,
  };
}

function createDefaultTree(name: string): FamilyTree {
  return {
    id: uuidv4(),
    name,
    subtitle: '',
    origin: '',
    author: '',
    description: '',
    members: {},
    spouseRelations: [],
    rootId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// Debounced firebase sync
let syncTimeout: ReturnType<typeof setTimeout> | null = null;
function debouncedFirebaseSync(tree: FamilyTree) {
  if (syncTimeout) clearTimeout(syncTimeout);
  syncTimeout = setTimeout(() => {
    saveTreeToFirebase(tree.id, tree);
  }, 2000);
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      // ---- State ----
      trees: [],
      activeTreeId: null,
      selectedPersonId: null,
      editingPersonId: null,
      showPersonModal: false,
      showMetadataModal: false,
      showTemplateManager: false,
      showMemberList: true,
      sidebarCollapsed: false,
      viewState: { zoom: 1, panX: 0, panY: 0 },
      activeTemplate: null,
      templates: [],
      workspaceMode: 'manage',
      elementCategories: [],
      elementItems: [],
      activeElements: {},
      connectorStyle: { type: 'straight', color: '#71717a', width: 1.5, dashArray: '', arrowEnd: false },

      // ---- Tree Management ----
      createTree: (name: string) => {
        const tree = createDefaultTree(name);
        set((s) => ({
          trees: [...s.trees, tree],
          activeTreeId: tree.id,
        }));
        debouncedFirebaseSync(tree);
      },

      deleteTree: (id: string) => {
        set((s) => {
          const trees = s.trees.filter((t) => t.id !== id);
          return {
            trees,
            activeTreeId: s.activeTreeId === id ? (trees[0]?.id ?? null) : s.activeTreeId,
          };
        });
        deleteTreeFromFirebase(id);
      },

      setActiveTree: (id: string) => set({ activeTreeId: id, selectedPersonId: null }),

      updateTreeMetadata: (data: Partial<FamilyTree>) => {
        set((s) => {
          const trees = s.trees.map((t) =>
            t.id === s.activeTreeId
              ? { ...t, ...data, updatedAt: new Date().toISOString() }
              : t
          );
          const updated = trees.find((t) => t.id === s.activeTreeId);
          if (updated) debouncedFirebaseSync(updated);
          return { trees };
        });
      },

      // ---- Person Management ----
      addPerson: (personData: Partial<Person>, parentId?: string | null) => {
        const person = createDefaultPerson(personData);
        if (parentId) person.parentId = parentId;

        set((s) => {
          const tree = s.trees.find((t) => t.id === s.activeTreeId);
          if (!tree) return s;

          const members = { ...tree.members, [person.id]: person };
          
          // If parent exists, add child reference
          if (parentId && members[parentId]) {
            members[parentId] = {
              ...members[parentId],
              childrenIds: [...members[parentId].childrenIds, person.id],
            };
          }

          // If no root, set as root
          const rootId = tree.rootId || (parentId ? tree.rootId : person.id);

          const updated = { ...tree, members, rootId, updatedAt: new Date().toISOString() };
          const trees = s.trees.map((t) => (t.id === s.activeTreeId ? updated : t));
          debouncedFirebaseSync(updated);
          return { trees };
        });

        return person.id;
      },

      updatePerson: (id: string, data: Partial<Person>) => {
        set((s) => {
          const tree = s.trees.find((t) => t.id === s.activeTreeId);
          if (!tree || !tree.members[id]) return s;

          const members = {
            ...tree.members,
            [id]: { ...tree.members[id], ...data },
          };
          const updated = { ...tree, members, updatedAt: new Date().toISOString() };
          const trees = s.trees.map((t) => (t.id === s.activeTreeId ? updated : t));
          debouncedFirebaseSync(updated);
          return { trees };
        });
      },

      deletePerson: (id: string) => {
        set((s) => {
          const tree = s.trees.find((t) => t.id === s.activeTreeId);
          if (!tree) return s;

          const members = { ...tree.members };
          const person = members[id];
          if (!person) return s;

          // Remove from parent's children
          if (person.parentId && members[person.parentId]) {
            members[person.parentId] = {
              ...members[person.parentId],
              childrenIds: members[person.parentId].childrenIds.filter((c) => c !== id),
            };
          }

          // Remove from spouses
          person.spouseIds.forEach((sid) => {
            if (members[sid]) {
              members[sid] = {
                ...members[sid],
                spouseIds: members[sid].spouseIds.filter((s) => s !== id),
              };
            }
          });

          // Recursively delete children
          const deleteRecursive = (pid: string) => {
            const p = members[pid];
            if (!p) return;
            p.childrenIds.forEach(deleteRecursive);
            delete members[pid];
          };
          // Only delete the person, re-parent children to null
          person.childrenIds.forEach((cid) => {
            if (members[cid]) {
              members[cid] = { ...members[cid], parentId: null };
            }
          });
          delete members[id];

          // Remove spouse relations
          const spouseRelations = tree.spouseRelations.filter(
            (r) => r.personId !== id && r.spouseId !== id
          );

          const rootId = tree.rootId === id ? null : tree.rootId;
          const updated = { ...tree, members, spouseRelations, rootId, updatedAt: new Date().toISOString() };
          const trees = s.trees.map((t) => (t.id === s.activeTreeId ? updated : t));
          debouncedFirebaseSync(updated);
          return { trees, selectedPersonId: null };
        });
      },

      addSpouse: (personId: string, spouseData: Partial<Person>, type = 'primary') => {
        const spouse = createDefaultPerson({
          ...spouseData,
          spouseOfId: personId,
        });

        set((s) => {
          const tree = s.trees.find((t) => t.id === s.activeTreeId);
          if (!tree || !tree.members[personId]) return s;

          const person = tree.members[personId];
          const members = {
            ...tree.members,
            [personId]: {
              ...person,
              spouseIds: [...person.spouseIds, spouse.id],
            },
            [spouse.id]: {
              ...spouse,
              spouseIds: [personId],
              generation: person.generation,
            },
          };

          const spouseRelations: SpouseRelation[] = [
            ...tree.spouseRelations,
            { personId, spouseId: spouse.id, type, childrenIds: [] },
          ];

          const updated = { ...tree, members, spouseRelations, updatedAt: new Date().toISOString() };
          const trees = s.trees.map((t) => (t.id === s.activeTreeId ? updated : t));
          debouncedFirebaseSync(updated);
          return { trees };
        });

        return spouse.id;
      },

      addChild: (parentId: string, spouseId: string | null, childData: Partial<Person>) => {
        const tree = get().trees.find((t) => t.id === get().activeTreeId);
        const parentGen = tree?.members[parentId]?.generation ?? 0;

        const child = createDefaultPerson({
          ...childData,
          parentId,
          generation: parentGen + 1,
        });

        set((s) => {
          const tree = s.trees.find((t) => t.id === s.activeTreeId);
          if (!tree || !tree.members[parentId]) return s;

          const members = {
            ...tree.members,
            [parentId]: {
              ...tree.members[parentId],
              childrenIds: [...tree.members[parentId].childrenIds, child.id],
            },
            [child.id]: child,
          };

          // Update spouse relation
          let spouseRelations = [...tree.spouseRelations];
          if (spouseId) {
            const relIdx = spouseRelations.findIndex(
              (r) =>
                (r.personId === parentId && r.spouseId === spouseId) ||
                (r.personId === spouseId && r.spouseId === parentId)
            );
            if (relIdx >= 0) {
              spouseRelations[relIdx] = {
                ...spouseRelations[relIdx],
                childrenIds: [...spouseRelations[relIdx].childrenIds, child.id],
              };
            }
          }

          const updated = { ...tree, members, spouseRelations, updatedAt: new Date().toISOString() };
          const trees = s.trees.map((t) => (t.id === s.activeTreeId ? updated : t));
          debouncedFirebaseSync(updated);
          return { trees };
        });

        return child.id;
      },

      // ---- UI Actions ----
      setSelectedPerson: (id) => set({ selectedPersonId: id }),
      setEditingPerson: (id) => set({ editingPersonId: id, showPersonModal: id !== null }),
      setShowPersonModal: (show) => set({ showPersonModal: show, editingPersonId: show ? get().editingPersonId : null }),
      setShowMetadataModal: (show) => set({ showMetadataModal: show }),
      setShowTemplateManager: (show) => set({ showTemplateManager: show }),
      setShowMemberList: (show) => set({ showMemberList: show }),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      setWorkspaceMode: (mode) => set({ workspaceMode: mode }),
      addElementCategory: (cat) => set((s) => ({ elementCategories: [...s.elementCategories, cat] })),
      updateElementCategory: (id, data) => set((s) => ({
        elementCategories: s.elementCategories.map((c) => c.id === id ? { ...c, ...data } : c),
      })),
      deleteElementCategory: (id) => set((s) => {
        const activeElements = { ...s.activeElements };
        delete activeElements[id];
        return {
          elementCategories: s.elementCategories.filter((c) => c.id !== id),
          elementItems: s.elementItems.filter((i) => i.categoryId !== id),
          activeElements,
        };
      }),
      addElementItem: (item) => set((s) => ({ elementItems: [...s.elementItems, item] })),
      deleteElementItem: (id) => set((s) => {
        const item = s.elementItems.find((i) => i.id === id);
        const activeElements = { ...s.activeElements };
        if (item && activeElements[item.categoryId] === id) {
          activeElements[item.categoryId] = null;
        }
        return { elementItems: s.elementItems.filter((i) => i.id !== id), activeElements };
      }),
      setActiveElement: (categoryId, itemId) => set((s) => ({
        activeElements: { ...s.activeElements, [categoryId]: itemId },
      })),
      setConnectorStyle: (style) => set((s) => ({ connectorStyle: { ...s.connectorStyle, ...style } })),

      // ---- View Actions ----
      setViewState: (state) => set((s) => ({ viewState: { ...s.viewState, ...state } })),
      resetView: () => set({ viewState: { zoom: 1, panX: 0, panY: 0 } }),
      setActiveTemplate: (id) => set({ activeTemplate: id }),
      addTemplate: (template) => set((s) => ({ templates: [...s.templates, template] })),
      updateTemplate: (id, data) => set((s) => ({
        templates: s.templates.map((t) => t.id === id ? { ...t, ...data } : t),
      })),
      deleteTemplate: (id) => set((s) => ({ templates: s.templates.filter((t) => t.id !== id) })),

      // ---- Import/Export ----
      exportTreeJSON: () => {
        const tree = get().getActiveTree();
        if (!tree) return '{}';
        return JSON.stringify(tree, null, 2);
      },

      importTreeJSON: (json: string) => {
        try {
          const data = JSON.parse(json) as FamilyTree;
          if (!data.id || !data.members) throw new Error('Invalid format');
          
          // Generate new ID to avoid conflicts
          data.id = uuidv4();
          data.updatedAt = new Date().toISOString();

          set((s) => ({
            trees: [...s.trees, data],
            activeTreeId: data.id,
          }));
          debouncedFirebaseSync(data);
        } catch (e) {
          console.error('Import error:', e);
          alert('Tệp JSON không hợp lệ. Vui lòng kiểm tra lại.');
        }
      },

      resetTree: () => {
        set((s) => {
          const tree = s.trees.find((t) => t.id === s.activeTreeId);
          if (!tree) return s;
          const updated = {
            ...tree,
            members: {},
            spouseRelations: [],
            rootId: null,
            updatedAt: new Date().toISOString(),
          };
          const trees = s.trees.map((t) => (t.id === s.activeTreeId ? updated : t));
          debouncedFirebaseSync(updated);
          return { trees, selectedPersonId: null };
        });
      },

      // ---- Helpers ----
      getActiveTree: () => {
        const { trees, activeTreeId } = get();
        return trees.find((t) => t.id === activeTreeId) ?? null;
      },

      getPerson: (id: string) => {
        const tree = get().getActiveTree();
        return tree?.members[id];
      },

      getChildren: (parentId: string) => {
        const tree = get().getActiveTree();
        if (!tree) return [];
        return Object.values(tree.members).filter((m) => m.parentId === parentId);
      },

      getSpouses: (personId: string) => {
        const tree = get().getActiveTree();
        if (!tree) return [];
        const person = tree.members[personId];
        if (!person) return [];
        return person.spouseIds.map((id) => tree.members[id]).filter(Boolean);
      },

      getSpouseRelations: (personId: string) => {
        const tree = get().getActiveTree();
        if (!tree) return [];
        return tree.spouseRelations.filter(
          (r) => r.personId === personId || r.spouseId === personId
        );
      },
    }),
    {
      name: 'gentree-storage',
      version: 2,
      migrate: (persistedState: unknown, version: number) => {
        return persistedState as Partial<AppState>;
      },
      partialize: (state) => ({
        trees: state.trees,
        activeTreeId: state.activeTreeId,
        templates: state.templates,
        activeTemplate: state.activeTemplate,
        sidebarCollapsed: state.sidebarCollapsed,
        elementCategories: state.elementCategories,
        elementItems: state.elementItems,
        activeElements: state.activeElements,
        connectorStyle: state.connectorStyle,
      }),
    }
  )
);
