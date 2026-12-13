import React, { useState, useEffect, useCallback } from 'react';
import { Puzzle, Plus, Search, ExternalLink, Zap, Code, Shield, Settings, RefreshCw, X, Check } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../utils/adminApi';
import './Plugins.css';

const FALLBACK_PLUGINS = [
  { id: '1', name: 'Google Search', description: 'Allow AI to search the web for real-time info', is_enabled: true, category: 'Tool' },
  { id: '2', name: 'Code Interpreter', description: 'Sandboxed Python environment for data analysis', is_enabled: true, category: 'Agent' },
  { id: '3', name: 'Wolfram Alpha', description: 'Computational knowledge engine for math & facts', is_enabled: false, category: 'Tool' },
  { id: '4', name: 'File Browser', description: 'Enable RAG on user uploaded documents', is_enabled: true, category: 'Storage' },
];

const Plugins = () => {
  const { token } = useAuth();
  const [plugins, setPlugins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPlugin, setNewPlugin] = useState({ name: '', description: '', category: 'Tool', config: '{}' });

  const fetchPlugins = useCallback(async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);

      const data = await adminApi('/admin/plugins', token).catch(() => ({ plugins: FALLBACK_PLUGINS }));
      setPlugins(data.plugins && data.plugins.length > 0 ? data.plugins : FALLBACK_PLUGINS);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to load plugins');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) fetchPlugins();
  }, [token, fetchPlugins]);

  const togglePluginStatus = async (plugin: any) => {
    try {
      const updatedStatus = !plugin.is_enabled;
      setPlugins(prev => prev.map(p => p.id === plugin.id ? { ...p, is_enabled: updatedStatus } : p));

      await adminApi(`/admin/plugins/${plugin.id}`, token, {
        method: 'PUT',
        body: JSON.stringify({
          is_enabled: updatedStatus,
          config: plugin.config || '{}'
        })
      });
      toast.success(`Plugin "${plugin.name}" ${updatedStatus ? 'enabled' : 'disabled'}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to update plugin status');
      fetchPlugins(true);
    }
  };

  const handleAddPlugin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newPlugin.name || !newPlugin.description) {
      toast.error('Please enter name and description');
      return;
    }
    try {
      await adminApi('/admin/plugins', token, {
        method: 'POST',
        body: JSON.stringify(newPlugin)
      });
      toast.success('New plugin registered');
      setShowAddModal(false);
      setNewPlugin({ name: '', description: '', category: 'Tool', config: '{}' });
      fetchPlugins(true);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to add plugin');
    }
  };

  if (loading) {
    return (
      <div className="plugins-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: '10px' }}>
        <RefreshCw className="animate-spin" size={24} color="#3b82f6" />
        <span style={{ fontSize: '1.1rem', color: '#64748b' }}>Loading active AI plugins & tools...</span>
      </div>
    );
  }

  return (
    <div className="plugins-page">
      <div className="page-header">
        <div className="header-info">
          <h1 className="page-title">Plugins & Agent Tools</h1>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            <Plus size={16} /> Add Plugin
          </button>
        </div>
      </div>

      {showAddModal && (
        <div className="modal-backdrop" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="card" style={{ width: '450px', padding: '2rem', background: '#fff', borderRadius: '12px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ margin: 0 }}>Register New Plugin</h3>
              <button onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <form onSubmit={handleAddPlugin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.875rem', fontWeight: 600 }}>Plugin Name</label>
                <input type="text" className="search-input" style={{ width: '100%', padding: '8px 12px' }} value={newPlugin.name} onChange={e => setNewPlugin({...newPlugin, name: e.target.value})} placeholder="e.g. Web Scraper" required />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.875rem', fontWeight: 600 }}>Category</label>
                <select className="filter-select" style={{ width: '100%', padding: '8px 12px' }} value={newPlugin.category} onChange={e => setNewPlugin({...newPlugin, category: e.target.value})}>
                  <option value="Tool">Tool</option>
                  <option value="Agent">Agent</option>
                  <option value="Storage">Storage</option>
                  <option value="API">API</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.875rem', fontWeight: 600 }}>Description</label>
                <textarea className="search-input" style={{ width: '100%', padding: '8px 12px', height: '80px', resize: 'vertical' }} value={newPlugin.description} onChange={e => setNewPlugin({...newPlugin, description: e.target.value})} placeholder="Explain what this tool does..." required />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '1rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Plugin</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="plugins-grid">
        {plugins.map((plugin, i) => (
          <div className="plugin-card" key={plugin.id || i}>
            <div className="plugin-icon">
              {plugin.category === 'Tool' && <Search size={24} />}
              {plugin.category === 'Agent' && <Code size={24} />}
              {plugin.category === 'Storage' && <Shield size={24} />}
              {(!['Tool', 'Agent', 'Storage'].includes(plugin.category)) && <Puzzle size={24} />}
            </div>
            <div className="plugin-body">
              <div className="plugin-header">
                <h3>{plugin.name}</h3>
                <span className="plugin-category">{plugin.category || 'Tool'}</span>
              </div>
              <p>{plugin.description || plugin.desc || 'No description provided.'}</p>
              <div className="plugin-footer">
                <button 
                  className={`status-pill ${plugin.is_enabled ? 'active' : 'inactive'}`}
                  onClick={() => togglePluginStatus(plugin)}
                  style={{ cursor: 'pointer', border: 'none' }}
                >
                  {plugin.is_enabled ? 'Enabled' : 'Disabled'}
                </button>
                <button className="icon-btn" onClick={() => toast.info(`Viewing documentation for ${plugin.name}`)}><ExternalLink size={16} /></button>
                <button className="icon-btn" onClick={() => toast.info(`Configuring ${plugin.name}`)}><Settings size={16} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="workflow-builder card mt-24">
        <div className="card-header">
          <h3>Workflow Builder (Beta)</h3>
        </div>
        <div className="workflow-placeholder">
          <Zap size={48} color="var(--border-light)" />
          <p>Drag and drop dynamic tools and plugins to assemble autonomous AI workflows</p>
          <button className="btn btn-secondary" onClick={() => toast.info('Workflow canvas initialized')}>Launch Builder</button>
        </div>
      </div>
    </div>
  );
};

export default Plugins;
