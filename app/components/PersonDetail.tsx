'use client';
import { useStore } from '../lib/store';

export default function PersonDetail() {
  const {
    selectedPersonId, setSelectedPerson, getPerson, getSpouses, getChildren,
    setEditingPerson, setShowPersonModal,
  } = useStore();

  if (!selectedPersonId) return null;
  const person = getPerson(selectedPersonId);
  if (!person) return null;

  const parent = person.parentId ? getPerson(person.parentId) : null;
  const spouses = getSpouses(person.id);
  const children = getChildren(person.id);
  const genderColor = person.gender === 'female' ? 'var(--female)' : 'var(--male)';

  const handleJump = (id: string) => setSelectedPerson(id);

  return (
    <div className="animate-slide-up" style={{
      position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)',
      background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12,
      padding: 20, width: 380, maxHeight: '50vh', overflow: 'auto', zIndex: 50,
      boxShadow: '0 8px 32px rgba(0,0,0,0.4)', backdropFilter: 'blur(8px)',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: genderColor }} />
            <h3 style={{ fontSize: 15, fontWeight: 600, margin: 0 }}>{person.fullName}</h3>
          </div>
          {person.alias && <div style={{ fontSize: 12, color: 'var(--text-tertiary)', fontStyle: 'italic', marginLeft: 14 }}>{person.alias}</div>}
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <button className="btn btn-icon btn-sm" onClick={() => { setEditingPerson(person.id); setShowPersonModal(true); }}>✏️</button>
          <button className="btn btn-icon btn-sm" onClick={() => setSelectedPerson(null)}>✕</button>
        </div>
      </div>

      {/* Info badges */}
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 12 }}>
        <span className={`badge ${person.gender === 'female' ? 'badge-female' : 'badge-male'}`}>
          {person.gender === 'female' ? 'Nữ' : person.gender === 'male' ? 'Nam' : 'Không rõ'}
        </span>
        <span className={`badge ${person.isAlive ? 'badge-alive' : 'badge-deceased'}`}>
          {person.isAlive ? 'Còn sống' : 'Đã mất'}
        </span>
        <span className="badge" style={{ background: 'var(--surface-2)', color: 'var(--text-secondary)' }}>
          Đời {person.generation}
        </span>
        {person.occupation && (
          <span className="badge" style={{ background: 'var(--surface-2)', color: 'var(--text-secondary)' }}>
            {person.occupation}
          </span>
        )}
      </div>

      {/* Relationships */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
        {parent && (
          <div className="card" style={{ padding: 10 }}>
            <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 4 }}>👆 Cha/Mẹ</div>
            <span style={{ cursor: 'pointer', color: 'var(--accent)' }} onClick={() => handleJump(parent.id)}>
              {parent.fullName}
            </span>
          </div>
        )}
        {spouses.length > 0 && (
          <div className="card" style={{ padding: 10 }}>
            <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 4 }}>💍 Vợ/Chồng</div>
            {spouses.map(s => (
              <div key={s.id}>
                <span style={{ cursor: 'pointer', color: 'var(--accent)' }} onClick={() => handleJump(s.id)}>
                  {s.fullName}
                </span>
              </div>
            ))}
          </div>
        )}
        {children.length > 0 && (
          <div className="card" style={{ padding: 10 }}>
            <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 4 }}>👶 Con cái ({children.length})</div>
            {children.map(c => (
              <div key={c.id} style={{ marginBottom: 2 }}>
                <span style={{ cursor: 'pointer', color: 'var(--accent)' }} onClick={() => handleJump(c.id)}>
                  {c.fullName}
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-tertiary)', marginLeft: 6 }}>
                  {c.gender === 'female' ? '♀' : '♂'} Đời {c.generation}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
