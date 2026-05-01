'use client';
import Sidebar from './components/Sidebar';
import Toolbar from './components/Toolbar';
import Canvas from './components/Canvas';
import PersonModal from './components/PersonModal';
import PersonDetail from './components/PersonDetail';
import MetadataModal from './components/MetadataModal';
import MemberList from './components/MemberList';
import TemplateManager from './components/TemplateManager';
import { useStore } from './lib/store';
import { useState, useEffect } from 'react';

export default function Home() {
  const { getActiveTree } = useStore();
  const [mounted, setMounted] = useState(false);

  // Prevent hydration mismatch with localStorage
  useEffect(() => {
    setMounted(true);

    // Auto-inject sample tree
    const state = useStore.getState();
    const SAMPLE_ID = '8d421927-b330-4540-b94c-9997cde23378';
    const hasSample = state.trees.some(t => t.id === SAMPLE_ID || t.name === 'Gia phả Nguyễn Văn Đại');
    
    if (!hasSample) {
      fetch('/sample_export.json').then(r => r.json()).then(tree => {
        useStore.setState(s => {
          if (s.trees.some(t => t.id === tree.id || t.name === 'Gia phả Nguyễn Văn Đại')) return s;
          tree.name = 'Gia phả Nguyễn Văn Đại'; // Fix name if needed
          return {
            trees: [...s.trees, tree],
            activeTreeId: tree.id,
          };
        });
      }).catch(console.error);
    } else {
      // Cleanup duplicate IDs if they exist
      useStore.setState(s => {
        const uniqueTrees = s.trees.filter((t, index, self) => 
          index === self.findIndex((inner) => inner.id === t.id)
        );
        if (uniqueTrees.length !== s.trees.length) {
          return { trees: uniqueTrees };
        }
        return s;
      });
    }
  }, []);
  if (!mounted) {
    return (
      <div style={{
        height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--background)',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🌳</div>
          <div style={{ fontSize: 14, color: 'var(--text-tertiary)' }}>Đang tải GenTree...</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Toolbar />
        <div style={{ flex: 1, display: 'flex', position: 'relative', overflow: 'hidden' }}>
          <Canvas />
          <MemberList />
          <PersonDetail />
        </div>
      </div>

      {/* Modals */}
      <PersonModal />
      <MetadataModal />
      <TemplateManager />
    </div>
  );
}
