const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const samplePath = 'd:\\Web\\gentree\\attach\\sample';
const rawData = JSON.parse(fs.readFileSync(samplePath, 'utf8'));

const members = {};
const spouseRelations = [];
let rootId = null;

function createPerson(name, generation, overrides = {}) {
  const id = uuidv4();
  members[id] = {
    id,
    fullName: name,
    alias: '',
    gender: 'male',
    isAlive: true,
    generation,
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
    ...overrides
  };
  return id;
}

function processNode(nodeData, generation, parentId) {
  const id = createPerson(nodeData.name, generation, { parentId });
  
  if (!rootId) rootId = id;
  
  let mainSpouseId = null;
  if (nodeData.spouse) {
    mainSpouseId = createPerson(nodeData.spouse, generation, { gender: 'female' });
    members[id].spouseIds.push(mainSpouseId);
    members[mainSpouseId].spouseOfId = id;
    members[mainSpouseId].spouseType = 'primary';
    
    spouseRelations.push({
      personId: id,
      spouseId: mainSpouseId,
      type: 'primary',
      childrenIds: []
    });
  }

  if (nodeData.children && nodeData.children.length > 0) {
    const childIds = [];
    for (const childData of nodeData.children) {
      const childId = processNode(childData, generation + 1, id);
      childIds.push(childId);
    }
    
    members[id].childrenIds = childIds;
    if (mainSpouseId) {
      const relation = spouseRelations.find(r => r.personId === id && r.spouseId === mainSpouseId);
      if (relation) {
        relation.childrenIds = childIds;
      }
    }
  }

  return id;
}

const rootData = rawData.gia_pha.level_01;
processNode(rootData, 1, null);

const tree = {
  id: uuidv4(),
  name: "Gia phả mẫu (Nguyễn Văn Đại)",
  subtitle: "Mẫu test từ file sample",
  origin: "",
  author: "Admin",
  description: "",
  members,
  spouseRelations,
  rootId,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

fs.writeFileSync('d:\\Web\\gentree\\attach\\sample_converted.json', JSON.stringify(tree, null, 2));
console.log('Done! Generated sample_converted.json');
