import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Database, Plus, RefreshCw, CheckCircle2, AlertCircle,
  Table, Columns, Settings, Trash2, Edit, Eye
} from 'lucide-react';
import './SchemaManagement.css';

const SchemaManagement = () => {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);
  const [schemas, setSchemas] = useState<any[]>([]);
  const [tables, setTables] = useState<any[]>([]);
  const [selectedTable, setSelectedTable] = useState<any>(null);
  const [tableDetails, setTableDetails] = useState<any>(null);
  const [viewMode, setViewMode] = useState('list'); // 'list', 'details', 'edit'
  const [newColumn, setNewColumn] = useState<{ name: string; type: string; constraints: { notNull?: boolean; unique?: boolean } }>({ name: '', type: 'VARCHAR(255)', constraints: {} });

  const apiRequest = async (path: string, options: RequestInit = {}) => {
    const response = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || 'Request failed');
    }
    return data;
  };

  const fetchSchemas = async () => {
    try {
      const data = await apiRequest('/admin/schema');
      setSchemas(data.schemas || []);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to fetch schemas');
    }
  };

  const fetchTables = async () => {
    try {
      const data = await apiRequest('/admin/schema/tables');
      setTables(data.tables || []);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to fetch tables');
    }
  };

  const fetchTableDetails = async (tableName: string) => {
    try {
      setLoading(true);
      const data = await apiRequest(`/admin/schema/${tableName}`);
      setTableDetails(data);
      setSelectedTable(tableName);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to fetch table details');
    } finally {
      setLoading(false);
    }
  };

  const syncTable = async (tableName: string) => {
    try {
      const data = await apiRequest(`/admin/schema/${tableName}/sync`, { method: 'POST' });
      if (data.success) {
        alert(`Table ${tableName} synced successfully`);
        await fetchTableDetails(tableName);
      } else {
        alert(`Sync failed: ${data.error}`);
      }
    } catch (err: unknown) {
      alert(`Sync failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const addColumn = async () => {
    if (!selectedTable || !newColumn.name || !newColumn.type) {
      alert('Please fill in column name and type');
      return;
    }

    try {
      const data = await apiRequest(`/admin/schema/${selectedTable}/columns`, {
        method: 'POST',
        body: JSON.stringify({ column: newColumn })
      });

      if (data.success) {
        alert('Column added successfully');
        setNewColumn({ name: '', type: 'VARCHAR(255)', constraints: {} });
        await fetchTableDetails(selectedTable);
      } else {
        alert(`Failed to add column: ${data.error}`);
      }
    } catch (err: unknown) {
      alert(`Failed to add column: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const dropColumn = async (columnName: string) => {
    if (!window.confirm(`Are you sure you want to drop column "${columnName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const data = await apiRequest(`/admin/schema/${selectedTable}/columns/${columnName}`, {
        method: 'DELETE'
      });

      if (data.success) {
        alert('Column dropped successfully');
        await fetchTableDetails(selectedTable);
      } else {
        alert(`Failed to drop column: ${data.error}`);
      }
    } catch (err: unknown) {
      alert(`Failed to drop column: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const initializeAllSchemas = async () => {
    if (!window.confirm('This will initialize all registered schemas. Continue?')) {
      return;
    }

    try {
      setLoading(true);
      const data = await apiRequest('/admin/schema/initialize/all', { method: 'POST' });
      alert(`Schema initialization complete. Check console for details.`);
      await fetchSchemas();
      await fetchTables();
    } catch (err: unknown) {
      alert(`Initialization failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      await Promise.all([fetchSchemas(), fetchTables()]);
      setLoading(false);
    };
    loadData();
  }, []);

  const columnTypes = [
    'VARCHAR(255)', 'TEXT', 'INTEGER', 'BIGINT', 'BOOLEAN',
    'DECIMAL(10,2)', 'DATE', 'TIMESTAMP', 'UUID', 'JSONB'
  ];

  return (
    <div className="schema-management-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Database size={24} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
            Schema Management
          </h1>
        </div>
        <div className="header-actions">
          <button className="btn btn-primary" onClick={initializeAllSchemas}>
            <RefreshCw size={14} />
            Initialize All Schemas
          </button>
        </div>
      </div>

      {error && (
        <div className="error-banner">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {viewMode === 'list' && (
        <div className="schema-content">
          <div className="schema-section">
            <h2>Registered Schemas ({schemas.length})</h2>
            <div className="schema-grid">
              {schemas.map((schema) => (
                <div key={schema.name} className="schema-card">
                  <div className="schema-card-header">
                    <Table size={18} />
                    <h3>{schema.name}</h3>
                    <span className="schema-version">v{schema.version}</span>
                  </div>
                  <div className="schema-card-body">
                    <div className="schema-stat">
                      <span>Columns</span>
                      <strong>{schema.columns?.length || 0}</strong>
                    </div>
                    <div className="schema-stat">
                      <span>Indexes</span>
                      <strong>{schema.indexes?.length || 0}</strong>
                    </div>
                    <div className="schema-stat">
                      <span>Constraints</span>
                      <strong>{schema.constraints?.length || 0}</strong>
                    </div>
                  </div>
                  <div className="schema-card-footer">
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => {
                        setSelectedTable(schema.name);
                        setViewMode('details');
                        fetchTableDetails(schema.name);
                      }}
                    >
                      <Eye size={14} />
                      View Details
                    </button>
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => syncTable(schema.name)}
                    >
                      <RefreshCw size={14} />
                      Sync
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="schema-section">
            <h2>Database Tables ({tables.length})</h2>
            <div className="table-list">
              {tables.map((table) => {
                const hasSchema = schemas.some(s => s.name === table);
                return (
                  <div key={table} className="table-item">
                    <div className="table-item-info">
                      <Database size={16} />
                      <span>{table}</span>
                      {hasSchema ? (
                        <span className="badge badge-success">
                          <CheckCircle2 size={12} />
                          Schema Registered
                        </span>
                      ) : (
                        <span className="badge badge-warning">
                          <AlertCircle size={12} />
                          No Schema
                        </span>
                      )}
                    </div>
                    {hasSchema && (
                      <button
                        className="btn btn-sm btn-secondary"
                        onClick={() => {
                          setSelectedTable(table);
                          setViewMode('details');
                          fetchTableDetails(table);
                        }}
                      >
                        <Eye size={14} />
                        View
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {viewMode === 'details' && selectedTable && tableDetails && (
        <div className="schema-content">
          <div className="back-nav">
            <button className="btn btn-secondary" onClick={() => setViewMode('list')}>
              ← Back to List
            </button>
            <h2>{selectedTable} Details</h2>
          </div>

          <div className="schema-details-grid">
            <div className="detail-card">
              <h3>Schema Definition</h3>
              {tableDetails.schema && (
                <div className="schema-info">
                  <div className="info-row">
                    <span>Version</span>
                    <strong>v{tableDetails.schema.version}</strong>
                  </div>
                  <div className="info-row">
                    <span>Columns</span>
                    <strong>{tableDetails.schema.columns?.length || 0}</strong>
                  </div>
                  <div className="info-row">
                    <span>Table Exists</span>
                    <strong>{tableDetails.tableExists ? 'Yes' : 'No'}</strong>
                  </div>
                </div>
              )}
            </div>

            <div className="detail-card">
              <h3>Table Structure</h3>
              {tableDetails.tableStructure && tableDetails.tableStructure.length > 0 ? (
                <div className="columns-list">
                  {tableDetails.tableStructure.map((col: any, idx: number) => (
                    <div key={idx} className="column-item">
                      <div className="column-info">
                        <Columns size={14} />
                        <span className="column-name">{col.name}</span>
                        <span className="column-type">{col.type}</span>
                        {col.nullable && <span className="badge badge-sm">NULLABLE</span>}
                      </div>
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => dropColumn(col.name)}
                        title="Drop column"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="no-data">No table structure available</p>
              )}
            </div>

            <div className="detail-card">
              <h3>Add New Column</h3>
              <div className="add-column-form">
                <div className="form-group">
                  <label>Column Name</label>
                  <input
                    type="text"
                    value={newColumn.name}
                    onChange={(e) => setNewColumn({ ...newColumn, name: e.target.value })}
                    placeholder="column_name"
                  />
                </div>
                <div className="form-group">
                  <label>Data Type</label>
                  <select
                    value={newColumn.type}
                    onChange={(e) => setNewColumn({ ...newColumn, type: e.target.value })}
                  >
                    {columnTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={Boolean(newColumn.constraints.notNull)}
                      onChange={(e) => setNewColumn({
                        ...newColumn,
                        constraints: { ...newColumn.constraints, notNull: e.target.checked }
                      })}
                    />
                    NOT NULL
                  </label>
                </div>
                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={Boolean(newColumn.constraints.unique)}
                      onChange={(e) => setNewColumn({
                        ...newColumn,
                        constraints: { ...newColumn.constraints, unique: e.target.checked }
                      })}
                    />
                    UNIQUE
                  </label>
                </div>
                <button className="btn btn-primary" onClick={addColumn}>
                  <Plus size={14} />
                  Add Column
                </button>
              </div>
            </div>
          </div>

          <div className="detail-card full-width">
            <h3>Schema Columns Definition</h3>
            {tableDetails.schema?.columns && (
              <table className="schema-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Primary Key</th>
                    <th>Not Null</th>
                    <th>Unique</th>
                    <th>Default</th>
                  </tr>
                </thead>
                <tbody>
                  {tableDetails.schema.columns.map((col: any, idx: number) => (
                    <tr key={idx}>
                      <td>{col.name}</td>
                      <td>{col.type}</td>
                      <td>{col.constraints?.primaryKey ? '✓' : '-'}</td>
                      <td>{col.constraints?.notNull ? '✓' : '-'}</td>
                      <td>{col.constraints?.unique ? '✓' : '-'}</td>
                      <td>{col.constraints?.defaultValue || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {loading && (
        <div className="loading-overlay">
          <RefreshCw size={32} className="animate-spin" />
          <p>Loading schema data...</p>
        </div>
      )}
    </div>
  );
};

export default SchemaManagement;
