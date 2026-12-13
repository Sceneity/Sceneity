import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Sidebar from '../../../components/Sidebar';
import Header from '../../../components/Header';
import { fetchAllProjects, deleteProject } from './services/editorApi';
import { Plus, Video, Clock, X, Smartphone, Monitor, Square, LayoutTemplate, Trash2 } from 'lucide-react';
import { FiEdit2, FiGrid, FiZap } from 'react-icons/fi';
import { toast } from 'react-toastify';
import { DEFAULT_TOAST_OPTIONS } from '../../../config/toastConfig';
import { useChatHistoryQuery } from '../../../hooks/useQueryHooks';
import '../VideoPage.css';
import './VideoProjects.css';

export default function VideoProjects() {
  const navigate = useNavigate();
  const location = useLocation();
  const [projects, setProjects] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<any>(null);
  const { data: chatHistory = [] } = useChatHistoryQuery();

  useEffect(() => {
    fetchAllProjects()
      .then(data => {
        setProjects(data || []);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const handleCreateNew = (aspectRatio: any) => {
    setIsModalOpen(false);
    navigate('/video-editor/new', { state: { aspectRatio } });
  };

  const getThumbnail = (projectData: any) => {
    if (!projectData) return null;
    const clips = projectData.clips || [];
    const visualClip = clips.find( (c: any) => c.kind === 'image' || c.kind === 'video');
    return visualClip || null;
  };

  const handleDeleteProject = (e: any, projectId: any) => {
    e.stopPropagation();
    setProjectToDelete(projectId);
  };

  const confirmDelete = async () => {
    if (!projectToDelete) return;
    const projectId = projectToDelete;
    setProjectToDelete(null);
    const prevProjects = [...projects];
    setProjects(prevProjects.filter(p => p.id !== projectId));
    try {
      await deleteProject(projectId);
      toast.success('Project deleted', DEFAULT_TOAST_OPTIONS);
    } catch {
      setProjects(prevProjects);
      toast.error('Failed to delete project', DEFAULT_TOAST_OPTIONS);
    }
  };

  return (
    <div className="video-layout">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewChat={() => navigate('/')}
        onVideoClick={() => navigate('/video')}
        onProfileClick={() => navigate('/settings', { state: { from: location.pathname } })}
        isDesktopOpen={isDesktopSidebarOpen}
        history={chatHistory}
        onToggleDesktop={() => setIsDesktopSidebarOpen(prev => !prev)}
      />
      <div className="video-page">
        <Header
          logoTo="/video"
          onMenuClick={() => setSidebarOpen(true)}
          right={
            <div className="video-tabs">
              <button type="button" className="video-tab" onClick={() => navigate('/video', { state: { tab: 'generate' } })}>
                <FiZap size={14} /><span>Generate</span>
              </button>
              <button type="button" className="video-tab" onClick={() => navigate('/video', { state: { tab: 'gallery' } })}>
                <FiGrid size={14} /><span>Gallery</span>
              </button>
              <button type="button" className="video-tab active">
                <FiEdit2 size={14} /><span>Projects</span>
              </button>
            </div>
          }
        />
        <div className="vp-scroll-container">
          <div className="vp-dashboard">
          <div className="vp-header">
            <h1>Video Editor Projects</h1>
            <button className="vp-new-btn" onClick={() => setIsModalOpen(true)}>
              <Plus size={16} /> New Project
            </button>
          </div>
          
          {isLoading ? (
            <div className="vp-loading">Loading projects...</div>
          ) : projects.length === 0 ? (
            <div className="vp-empty">
              <Video size={48} />
              <h3>No projects yet</h3>
              <p>Create your first video project to get started.</p>
              <button className="vp-new-btn mt-4" onClick={() => setIsModalOpen(true)}>
                <Plus size={16} /> Create Project
              </button>
            </div>
          ) : (
            <div className="vp-grid">
              {projects.map(p => {
                const thumb = getThumbnail(p.projectData);
                return (
                <div key={p.id} className="vp-card" onClick={() => navigate(`/video-editor/${p.id}`)}>
                  <div className="vp-card-thumb">
                    <button
                      className="vp-card-delete-btn"
                      onClick={(e) => handleDeleteProject(e, p.id)}
                      title="Delete project"
                    >
                      <Trash2 size={16} />
                    </button>
                    {thumb ? (
                      thumb.kind === 'image' ? (
                        <img src={thumb.url} alt={p.name || 'Project'} className="vp-card-thumb-media" />
                      ) : (
                        <video src={thumb.url} className="vp-card-thumb-media" preload="metadata" muted />
                      )
                    ) : (
                      <Video size={32} />
                    )}
                  </div>
                  <div className="vp-card-info">
                    <h4>{p.name || 'Untitled video'}</h4>
                    <p><Clock size={12} /> Updated {new Date(p.updatedAt).toLocaleDateString()}</p>
                  </div>
                </div>
              )})}
            </div>
          )}
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="vp-modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="vp-modal-content" onClick={e => e.stopPropagation()}>
            <div className="vp-modal-header">
              <h2>Select Aspect Ratio</h2>
              <button className="vp-modal-close" onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <p className="vp-modal-desc">Choose the canvas size for your new project.</p>
            <div className="vp-aspect-grid">
              <button className="vp-aspect-btn" onClick={() => handleCreateNew('16:9')}>
                <div className="vp-aspect-icon"><Monitor size={24} /></div>
                <div className="vp-aspect-info">
                  <strong>16:9</strong>
                  <span>Landscape (YouTube, Web)</span>
                </div>
              </button>
              <button className="vp-aspect-btn" onClick={() => handleCreateNew('9:16')}>
                <div className="vp-aspect-icon"><Smartphone size={24} /></div>
                <div className="vp-aspect-info">
                  <strong>9:16</strong>
                  <span>Portrait (TikTok, Reels)</span>
                </div>
              </button>
              <button className="vp-aspect-btn" onClick={() => handleCreateNew('1:1')}>
                <div className="vp-aspect-icon"><Square size={24} /></div>
                <div className="vp-aspect-info">
                  <strong>1:1</strong>
                  <span>Square (Instagram, Facebook)</span>
                </div>
              </button>
              <button className="vp-aspect-btn" onClick={() => handleCreateNew('4:3')}>
                <div className="vp-aspect-icon"><LayoutTemplate size={24} /></div>
                <div className="vp-aspect-info">
                  <strong>4:3</strong>
                  <span>Classic (Standard TV)</span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {projectToDelete && (
        <div className="vp-modal-overlay" onClick={() => setProjectToDelete(null)}>
          <div className="vp-modal-content vp-modal-small" onClick={e => e.stopPropagation()}>
            <div className="vp-modal-header">
              <h2>Delete Project</h2>
              <button className="vp-modal-close" onClick={() => setProjectToDelete(null)}>
                <X size={20} />
              </button>
            </div>
            <p className="vp-modal-desc">Are you sure you want to delete this project? This action cannot be undone.</p>
            <div className="vp-modal-actions">
              <button className="vp-btn-cancel" onClick={() => setProjectToDelete(null)}>Cancel</button>
              <button className="vp-btn-delete" onClick={confirmDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
