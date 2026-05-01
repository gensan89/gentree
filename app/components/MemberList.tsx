'use client';
import { useState, useMemo } from 'react';
import { useStore } from '../lib/store';

export default function MemberList() {
  const {
    getActiveTree, showMemberList, setShowMemberList,
    setEditingPerson, setShowPersonModal, setSelectedPerson, selectedPersonId,
  } = useStore();
  const tree = getActiveTree();
  const [search, setSearch] = useState('');

  const members = useMemo(() => {
    if (!tree) return [];
    let list = Object.values(tree.members);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(m =>
        m.fullName.toLowerCase().includes(q) ||
        m.alias.toLowerCase().includes(q) ||
        m.occupation.toLowerCase().includes(q)
      );
    }
    return list.sort((a, b) => a.generation - b.generation || a.fullName.localeCompare(b.fullName));
  }, [tree, search]);

  // Group by generation
  const grouped = useMemo(() => {
    const groups: Record<number, typeof members> = {};
    members.forEach(m => {
      if (!groups[m.generation]) groups[m.generation] = [];
      groups[m.generation].push(m);
    });
    return groups;
  }, [members]);

  if (!showMemberList || !tree) return null;

  return (
    <div className="animate-slide-right" style={{
      width: 300, borderLeft: '1px solid var(--border)', background: 'var(--surface)',
      display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden',
    }}>
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>Danh sách thành viên</span>
          <button className="btn btn-icon btn-sm" onClick={() => setShowMemberList(false)}>✕</button>
        </div>
        <input className="input" placeholder="Tìm theo tên, bí danh, nghề nghiệp..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <div style={{ display: 'flex', gap: 8, marginTop: 8, fontSize: 11, color: 'var(--text-tertiary)' }}>
          <span>Tổng: {Object.keys(tree.members).length}</span>
          <span>·</span>
          <span>Sống: {Object.values(tree.members).filter(m => m.isAlive).length}</span>
          <span>·</span>
          <span>Mất: {Object.values(tree.members).filter(m => !m.isAlive).length}</span>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: 8 }}>
        {Object.keys(grouped).length === 0 && (
          <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-tertiary)', fontSize: 13 }}>
            {search ? 'Không tìm thấy' : 'Chưa có thành viên'}
          </div>
        )}

        {Object.entries(grouped).sort(([a], [b]) => Number(a) - Number(b)).map(([gen, people]) => (
          <div key={gen} style={{ marginBottom: 12 }}>
            <div style={{
              fontSize: 11, fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase',
              letterSpacing: '0.5px', padding: '4px 8px', marginBottom: 4,
            }}>
              Đời thứ {gen} ({people.length})
            </div>
            {people.map(person => {
              const isSelected = selectedPersonId === person.id;
              const isSpouseEntry = !!person.spouseOfId;
              return (
                <div
                  key={person.id}
                  onClick={() => setSelectedPerson(person.id)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '8px 10px', borderRadius: 6, cursor: 'pointer', marginBottom: 2,
                    background: isSelected ? 'var(--accent-subtle)' : 'transparent',
                    border: isSelected ? '1px solid rgba(139,92,246,0.2)' : '1px solid transparent',
                    transition: 'all 0.12s',
                    paddingLeft: isSpouseEntry ? 24 : 10,
                  }}
                  onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.background = 'var(--surface-2)'; }}
                  onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
                >
                  {isSpouseEntry && (
                    <span style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>💍</span>
                  )}
                  <span className={`badge ${person.gender === 'female' ? 'badge-female' : 'badge-male'}`} style={{ fontSize: 10, padding: '1px 5px' }}>
                    {person.gender === 'female' ? '♀' : '♂'}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {person.fullName || 'Chưa đặt tên'}
                    </div>
                    {person.alias && (
                      <div style={{ fontSize: 11, color: 'var(--text-tertiary)', fontStyle: 'italic' }}>{person.alias}</div>
                    )}
                  </div>
                  {!person.isAlive && (
                    <span style={{ fontSize: 9, color: 'var(--text-tertiary)' }}>✝</span>
                  )}
                  <button className="btn btn-icon btn-sm" style={{ width: 24, height: 24, opacity: 0.5 }}
                    onClick={(e) => { e.stopPropagation(); setEditingPerson(person.id); setShowPersonModal(true); }}>
                    ✏️
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
