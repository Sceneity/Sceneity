import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { FiChevronDown, FiImage, FiTrash2, FiUploadCloud } from 'react-icons/fi';
import Sidebar from '../../../components/Sidebar';
import { useImageStore } from '../hooks/useImageStore';
import { useGalleryQuery } from '../hooks/useGallery';
import { useChatHistoryQuery, useInvalidation } from '../../../hooks/useQueryHooks';
import { normalizeImageUrl } from '../utils/imageUrl';
import TopBar from './panels/TopBar';
import Canvas from './canvas/Canvas';
import LeftPanel from './panels/LeftPanel';
import ExportModal from './components/ExportModal';

import { useEditorStore } from './store/editorStore';
import { useImageEditorActions } from './hooks/useImageEditorActions';
import {
  clearRecentProjects,
  deleteAllProjects,
  deleteProject,
  fileToImageProject,
  forgetProject,
  loadGeneratedProjects,
  loadProject,
  readRecentProjects,
  rememberProject,
  saveProject,
} from './services/imageEditorService';
import '../ImagePage.css';
import './ImageEditor.css';

const HIDDEN_PROJECT_IDS_KEY = 'image-editor-hidden-project-ids';

export default function ImageEditor() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const fileInputRef = useRef<any>(null);
  const canvasImageRef = useRef<any>(null);
  const maskCanvasRef = useRef<any>(null);
  const closingProjectRef = useRef(false);

  const {
    sidebarOpen,
    setSidebarOpen,
    isDesktopSidebarOpen,
    setIsDesktopSidebarOpen,
    setActiveTab,
    generatedImage,
    generatedMeta,
  } = useImageStore();

  const { data: gallery = [] } = useGalleryQuery();
  const { data: chatHistory = [] } = useChatHistoryQuery();
  const { invalidateCredits } = useInvalidation();

  const image = useEditorStore((state) => state.image);
  const loading = useEditorStore((state) => state.loading);
  const exportModalOpen = useEditorStore((state) => state.exportModalOpen);
  const setExportModalOpen = useEditorStore((state) => state.setExportModalOpen);
  const setImage = useEditorStore((state) => state.setImage);
  const setLoading = useEditorStore((state) => state.setLoading);
  const setError = useEditorStore((state) => state.setError);

  const [recentProjects, setRecentProjects] = useState<any[]>([]);
  const [serverGeneratedProjects, setServerGeneratedProjects] = useState<any[]>([]);
  const [routeProjectLoading, setRouteProjectLoading] = useState(Boolean(id));
  const [hiddenProjectIds, setHiddenProjectIds] = useState(() => {
    try {
      const storedIds = JSON.parse(localStorage.getItem(HIDDEN_PROJECT_IDS_KEY) || '[]');
      return Array.isArray(storedIds) ? storedIds.map(String) : [];
    } catch {
      return [];
    }
  });

  // Custom Actions Hook
  const {
    applyEdit,
    applyPrecisionEdit,
    applyUpscale,
    applyRelight,
    applyExpand,
    applyInpaint,
    applyAdjust,
    applyAutoAdjust,
    removeImageBackground,
    applyFaceEnhance,
    applyColorize,
    applyStyleTransfer,
    applyReplaceBackground,
    applyColorBackground,
    applyBlurBackground,
    applySegmentSubject,
  } = useImageEditorActions({
    setRecentProjects,
    invalidateCredits,
    maskCanvasRef,
  });

  useEffect(() => {
    readRecentProjects().then(setRecentProjects);
  }, []);

  useEffect(() => {
    let cancelled = false;

    loadGeneratedProjects(8)
      .then((projects) => {
        if (!cancelled) {
          setServerGeneratedProjects(projects);
        }
      })
      .catch((error) => {
        console.error('Failed to load generated image projects:', error);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    localStorage.setItem(HIDDEN_PROJECT_IDS_KEY, JSON.stringify(hiddenProjectIds));
  }, [hiddenProjectIds]);

  const createEditorProjectId = useCallback((prefix = 'project', seed = '') => {
    const source = String(seed || `${prefix}-${Date.now()}`);
    let hash = 0;
    for (let index = 0; index < source.length; index += 1) {
      hash = ((hash << 5) - hash + source.charCodeAt(index)) | 0;
    }
    return `${prefix}-${Date.now()}-${Math.abs(hash)}`;
  }, []);

  // 1. Fixed openProject with normalized String IDs
  const openProject = useCallback((project: any, options: Record<string, any> = {}) => {
    closingProjectRef.current = false;

    const src = normalizeImageUrl(project.src || project.image || project.image_url);

    if (!src) {
      setError('Invalid image URL.');
      return;
    }

    const projectId = String(project.id || createEditorProjectId('project', src || project.title));

    const nextProject = {
      ...project,
      id: projectId,
      src,
      createdAt: project.createdAt || new Date().toISOString(),
    };

    setImage(nextProject);
    setError('');
    setLoading(false);

    rememberProject(nextProject).then((list) => setRecentProjects(list as any[]));

    if (!options.skipSave) {
      saveProject(nextProject).catch((error) => {
        console.error('Failed to save image editor project:', error);
      });
    }

    if (!options.skipNavigate) {
      navigate(`/image-editor/${encodeURIComponent(projectId)}`, { replace: options.replace ?? false });
    }
  }, [createEditorProjectId, navigate, setError, setImage, setLoading]);

  useEffect(() => {
    setActiveTab('edit');
    setIsDesktopSidebarOpen(false);
    setLoading(false);
  }, [setActiveTab, setIsDesktopSidebarOpen, setLoading]);

  // 11. Fixed imported images effect with granular dependency extraction
  const importedImage = location.state?.importedImage;
  const importedMetaId = location.state?.importedMeta?.id;
  const importedPrompt = location.state?.importedMeta?.prompt;

  useEffect(() => {
    if (!importedImage) return;

    const importedId = String(importedMetaId || `imported-${Date.now()}`);

    if (image?.id != null && String(image.id) === importedId) {
      return;
    }

    openProject({
      id: importedId,
      title: importedPrompt || 'Imported image',
      src: normalizeImageUrl(importedImage),
      createdAt: new Date().toISOString(),
    });
  }, [importedImage, importedMetaId, importedPrompt, image?.id, openProject]);

  const galleryProjects = useMemo(() => {
    return gallery
      .map((item: any, index: any) => {
        const src = normalizeImageUrl(item.image_url || item.url || item.image);
        return {
          id: String(item.id || createEditorProjectId(`gallery-${index}`, src)),
          title: item.prompt || 'Recent generation',
          src,
          createdAt: item.created_at,
        };
      })
      .filter((item: any) => item.src)
      .slice(0, 8);
  }, [createEditorProjectId, gallery]);

  const currentGeneratedProject = useMemo(() => {
    const src = normalizeImageUrl(generatedImage);
    if (!src) return null;

    let hash = 0;
    for (let index = 0; index < src.length; index += 1) {
      hash = ((hash << 5) - hash + src.charCodeAt(index)) | 0;
    }

    return {
      id: generatedMeta?.id ? `generated-${generatedMeta.id}` : `generated-${Math.abs(hash)}`,
      title: generatedMeta?.prompt || 'Generated image',
      src,
      createdAt: generatedMeta?.created_at || generatedMeta?.createdAt || new Date().toISOString(),
      provider: generatedMeta?.provider,
    };
  }, [generatedImage, generatedMeta]);

  // 2. Fixed Route Loading Effect without loop
  useEffect(() => {
    if (!id) {
      closingProjectRef.current = false;
      setRouteProjectLoading(false);
      return;
    }

    if (closingProjectRef.current) {
      return;
    }

    if (location.state?.importedImage) {
      setRouteProjectLoading(false);
      return;
    }

    const decodedId = decodeURIComponent(String(id));

    if (image?.id != null && String(image.id) === decodedId) {
      setRouteProjectLoading(false);
      return;
    }

    let cancelled = false;

    const findProject = async () => {
      setRouteProjectLoading(true);
      setLoading(true);
      setError('');

      try {
        const localProjects = [
          ...recentProjects,
          ...galleryProjects,
        ];

        const project = localProjects.find((item) => String(item.id) === decodedId);

        if (project) {
          if (!cancelled) {
            openProject(project, {
              skipNavigate: true,
              skipSave: true,
            });
          }
          return;
        }

        const serverProject = await loadProject(decodedId);

        if (cancelled) return;

        if (!serverProject) {
          throw new Error('Project not found.');
        }

        openProject(serverProject, {
          skipNavigate: true,
          skipSave: true,
        });
      } catch (error: any) {
        if (!cancelled) {
          console.error('Failed to load image editor project:', error);
          setError(
            error?.response?.data?.error ||
            error?.message ||
            'Could not load that image editor project.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setRouteProjectLoading(false);
        }
      }
    };

    findProject();

    return () => {
      cancelled = true;
    };
  }, [
    id,
    image?.id,
    location.state?.importedImage,
    openProject,
    recentProjects,
    galleryProjects,
    setError,
    setLoading,
  ]);

  const uploadImage = useCallback(
    async (event: any) => {
      const file = event.target.files?.[0];
      if (!file) return;

      try {
        setLoading(true);
        setError('');
        const project = await fileToImageProject(file);
        openProject(project);
      } catch (error: any) {
        setError(error.message || 'Failed to open image file');
      } finally {
        setLoading(false);
        if (event.target) event.target.value = '';
      }
    },
    [openProject, setError, setLoading],
  );

  const handleDeleteProject = useCallback(
    async (project: any, event: any) => {
      event?.stopPropagation();
      const stringId = String(project.id);
      const stringImageId = image?.id != null ? String(image.id) : null;

      if (stringImageId === stringId) {
        closingProjectRef.current = true;
        navigate('/image-editor', { replace: true });
        setImage(null);
      }

      setHiddenProjectIds((current) => (current.includes(stringId) ? current : [...current, stringId]));
      setRecentProjects((current) => current.filter((item) => String(item.id) !== stringId));
      setServerGeneratedProjects((current) => current.filter((item) => String(item.id) !== stringId));

      try {
        await Promise.all([
          forgetProject(project),
          deleteProject(project.id),
        ]);
      } catch (error: any) {
        console.error('Failed to delete image editor project:', error);
      }
    },
    [image?.id, navigate, setImage],
  );

  // 10. Fixed Delete All Projects
  const hiddenProjectIdSet = useMemo(
    () => new Set(hiddenProjectIds.map(String)),
    [hiddenProjectIds],
  );

  const recentEditorProjects = recentProjects
    .filter((item) => item.id == null || !hiddenProjectIdSet.has(String(item.id)))
    .filter((item, index, list) => list.findIndex((candidate) => candidate.src === item.src) === index)
    .slice(0, 8);

  const recentProjectSrcSet = useMemo(
    () => new Set(recentEditorProjects.map((project) => project.src)),
    [recentEditorProjects],
  );

  const generatorAndGalleryProjects = [
    currentGeneratedProject,
    ...serverGeneratedProjects,
    ...galleryProjects,
  ].filter(Boolean);

  const generatedUserProjects = generatorAndGalleryProjects
    .filter((item) => item.id == null || !hiddenProjectIdSet.has(String(item.id)))
    .filter((item) => !recentProjectSrcSet.has(item.src))
    .filter((item, index, list) => list.findIndex((candidate) => candidate.src === item.src) === index)
    .slice(0, 8);

  const visibleStartProjects = useMemo(
    () => [...recentEditorProjects, ...generatedUserProjects],
    [recentEditorProjects, generatedUserProjects]
  );

  const handleDeleteAllProjects = useCallback(async () => {
    if (!visibleStartProjects.length) return;

    if (!window.confirm('Delete all recent image editor projects?')) {
      return;
    }

    const projectIds = visibleStartProjects
      .map((project) => project.id)
      .filter(Boolean)
      .map(String);

    setRecentProjects([]);
    setServerGeneratedProjects([]);

    setHiddenProjectIds((current) => [
      ...new Set([
        ...current.map(String),
        ...projectIds,
      ]),
    ]);

    try {
      await Promise.all([
        clearRecentProjects(),
        deleteAllProjects(),
      ]);
    } catch (error: any) {
      console.error('Failed to delete all image editor projects:', error);
      setError(error?.message || 'Could not delete all image editor projects.');
    }
  }, [visibleStartProjects, setError]);

  const closeProject = useCallback(() => {
    closingProjectRef.current = true;
    setRouteProjectLoading(false);
    setLoading(false);
    setError('');
    navigate('/image-editor', { replace: true });
    setImage(null);
  }, [navigate, setError, setImage, setLoading]);

  const exportImage = useCallback(async () => {
    if (!image?.src) return;
    setExportModalOpen(true);
  }, [image?.src, setExportModalOpen]);

  const showRouteLoading = Boolean(id) && routeProjectLoading && !image;

  return (
    <div className="image-layout image-editor-layout">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onProfileClick={() => navigate('/settings', { state: { from: location.pathname } })}
        isDesktopOpen={isDesktopSidebarOpen}
        history={chatHistory}
        onToggleDesktop={() => setIsDesktopSidebarOpen((prev) => !prev)}
      />

      <div className="image-editor-page">
        <TopBar
          setSidebarOpen={setSidebarOpen}
          setIsDesktopSidebarOpen={setIsDesktopSidebarOpen}
        />

        {showRouteLoading ? (
          <main className="image-editor-route-loading" aria-live="polite">
            <FiImage size={24} />
            <span>Opening project...</span>
          </main>
        ) : !image ? (
          <main className="image-editor-start">
            <section className="image-editor-import-panel">
              <div className="import-copy">
                <span className="import-icon"><FiImage size={22} /></span>
                <h1>Upload an image to start editing</h1>
                <p>Upload an image from your device. The image opens directly on the canvas.</p>
              </div>

              <div className="import-actions">
                <button
                  type="button"
                  className="editor-primary-btn"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={loading}
                >
                  <FiUploadCloud size={17} />
                  Upload image
                </button>
              </div>

              <input ref={fileInputRef} type="file" accept="image/*" onChange={uploadImage} hidden />
            </section>

            <section className="recent-projects-section">
              <div className="recent-heading">
                <div className="recent-heading-title">
                  <h2>Recent projects</h2>
                  <FiChevronDown size={16} />
                </div>
                {visibleStartProjects.length > 0 && (
                  <button type="button" className="recent-delete-all-btn" onClick={handleDeleteAllProjects}>
                    <FiTrash2 size={14} />
                    Delete All
                  </button>
                )}
              </div>
              <div className="recent-project-grid">
                {recentEditorProjects.map((project) => (
                  <div key={`${project.id}-${project.src}`} className="recent-project-card">
                    <button className="recent-project-open" type="button" onClick={() => openProject(project)}>
                      <img src={project.src} alt={project.title || 'Recent project'} loading="eager" fetchPriority="low" />
                      <span>{project.title || 'Untitled Project'}</span>
                    </button>
                    <button
                      type="button"
                      className="recent-project-delete-btn"
                      onClick={(event) => handleDeleteProject(project, event)}
                      aria-label={`Delete ${project.title || 'project'}`}
                      title="Delete project"
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                ))}

                {recentEditorProjects.length === 0 && (
                  <div className="recent-empty">
                    <FiImage size={24} />
                    <span>No recent image projects yet.</span>
                  </div>
                )}
              </div>
            </section>

            {generatedUserProjects.length > 0 && (
              <section className="recent-projects-section generated-projects-section">
                <div className="recent-heading">
                  <div className="recent-heading-title">
                    <h2>Generated images</h2>
                    <FiImage size={16} />
                  </div>
                </div>
                <div className="recent-project-grid">
                  {generatedUserProjects.map((project) => (
                    <div key={`${project.id}-${project.src}`} className="recent-project-card">
                      <button className="recent-project-open" type="button" onClick={() => openProject(project)}>
                        <img src={project.src} alt={project.title || 'Generated image'} loading="lazy" fetchPriority="low" />
                        <span>{project.title || 'Generated image'}</span>
                      </button>
                      <button
                        type="button"
                        className="recent-project-delete-btn"
                        onClick={(event) => handleDeleteProject(project, event)}
                        aria-label={`Delete ${project.title || 'generated image'}`}
                        title="Delete image"
                      >
                        <FiTrash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </main>
        ) : (
          <main className="image-editor-workspace">
            <LeftPanel
              onEdit={applyEdit}
              onUpscale={applyUpscale}
              onRelight={applyRelight}
              onAdjust={applyAdjust}
              onAutoAdjust={applyAutoAdjust}
              onRemoveBackground={removeImageBackground}
              onReplaceBackground={applyReplaceBackground}
              onColorBackground={applyColorBackground}
              onBlurBackground={applyBlurBackground}
              onExpand={applyExpand}
              onInpaint={applyInpaint}
              onPrecision={applyPrecisionEdit}
              onFaceEnhance={applyFaceEnhance}
              onColorize={applyColorize}
              onStyleTransfer={applyStyleTransfer}
              onSegmentSubject={applySegmentSubject}
            />
            <Canvas
              ref={canvasImageRef}
              maskRef={maskCanvasRef}
              onClose={closeProject}
              onExport={exportImage}
            />
          </main>
        )}

        <ExportModal
          isOpen={exportModalOpen}
          onClose={() => setExportModalOpen(false)}
          imageSrc={image?.src}
          imageTitle={image?.title}
        />
      </div>
    </div>
  );
}
