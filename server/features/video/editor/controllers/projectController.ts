import { loadProjectJson, saveProjectJson, loadAllProjects, deleteProjectById } from '../services/projectStore.js';

const emptyProject = (projectId: any) => ({
  id: projectId,
  name: 'Untitled video',
  duration: 30,
  media: [],
  clips: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

export async function saveEditorProject(req: any, res: any) {
  const projectId = req.params.projectId || req.body.id || 'local-draft';
  const project = await saveProjectJson(projectId, req.body);
  res.json({ success: true, project });
}

export async function getEditorProject(req: any, res: any) {
  const projectId = req.params.projectId || 'local-draft';
  try {
    const project = await loadProjectJson(projectId);
    res.json({ success: true, project });
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      res.json({ success: true, project: emptyProject(projectId) });
      return;
    }
    console.error('Failed to load video editor project:', error);
    res.status(500).json({ error: 'Failed to load project: ' + error.message });
  }
}

export async function getAllProjects(req: any, res: any) {
  try {
    const projects = await loadAllProjects();
    res.json({ success: true, projects });
  } catch (error: any) {
    console.error('Failed to load all projects:', error);
    res.status(500).json({ error: 'Failed to load projects: ' + error.message });
  }
}

export async function deleteEditorProject(req: any, res: any) {
  const projectId = req.params.projectId;
  if (!projectId) return res.status(400).json({ error: 'Project ID is required' });
  try {
    const success = await deleteProjectById(projectId);
    if (!success) {
      return res.status(404).json({ error: 'Project not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Failed to delete project:', error);
    res.status(500).json({ error: 'Failed to delete project: ' + error.message });
  }
}
