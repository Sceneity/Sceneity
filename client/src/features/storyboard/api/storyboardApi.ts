import apiClient from '../../../services/apiClient';

type Payload = Record<string, any>;

export const storyboardApi = {
  // ─── Storyboard ───
  list: (params: Payload = {}) => apiClient.get<any>('/storyboard', { params }),
  get: (id: string) => apiClient.get<any>(`/storyboard/${id}`),
  create: (data: Payload) => apiClient.post<any>('/storyboard', data),
  update: (id: string, data: Payload) => apiClient.patch<any>(`/storyboard/${id}`, data),
  delete: (id: string) => apiClient.delete<any>(`/storyboard/${id}`),
  duplicate: (id: string, data: Payload = {}) => apiClient.post<any>(`/storyboard/${id}/duplicate`, data),

  // ─── Scenes ───
  createScene: (storyboardId: string, data: Payload) => apiClient.post<any>(`/storyboard/${storyboardId}/scenes`, data),
  updateScene: (sceneId: string, data: Payload) => apiClient.patch<any>(`/storyboard/scenes/${sceneId}`, data),
  deleteScene: (sceneId: string) => apiClient.delete<any>(`/storyboard/scenes/${sceneId}`),
  reorderScenes: (storyboardId: string, sceneOrderIds: string[]) =>
    apiClient.patch<any>(`/storyboard/${storyboardId}/scenes/reorder`, { sceneOrderIds }),
  duplicateScene: (sceneId: string) => apiClient.post<any>(`/storyboard/scenes/${sceneId}/duplicate`),

  // ─── Shots ───
  createShot: (sceneId: string, data: Payload) => apiClient.post<any>(`/storyboard/scenes/${sceneId}/shots`, data),
  getShots: (sceneId: string) => apiClient.get<any>(`/storyboard/scenes/${sceneId}/shots`),
  updateShot: (shotId: string, data: Payload) => apiClient.patch<any>(`/storyboard/shots/${shotId}`, data),
  deleteShot: (shotId: string) => apiClient.delete<any>(`/storyboard/shots/${shotId}`),
  reorderShots: (sceneId: string, shotOrderIds: string[]) =>
    apiClient.patch<any>(`/storyboard/scenes/${sceneId}/shots/reorder`, { shotOrderIds }),
  moveShot: (shotId: string, data: Payload) => apiClient.post<any>(`/storyboard/shots/${shotId}/move`, data),
  duplicateShot: (shotId: string) => apiClient.post<any>(`/storyboard/shots/${shotId}/duplicate`),
  composePrompt: (shotId: string) => apiClient.post<any>(`/storyboard/shots/${shotId}/compose-prompt`),
  getShotGenerations: (shotId: string) => apiClient.get<any>(`/storyboard/shots/${shotId}/generations`),

  // ─── Generation (Async Jobs) ───
  generateShot: (shotId: string, options?: Payload) => apiClient.post<any>(`/storyboard/shots/${shotId}/generate`, options),
  createGenerationJob: (shotId: string, options?: Payload) => apiClient.post<any>(`/storyboard/shots/${shotId}/generate`, options),
  getGenerationJob: (jobId: string) => apiClient.get<any>(`/storyboard/generation-jobs/${jobId}`),
  cancelGenerationJob: (jobId: string) => apiClient.post<any>(`/storyboard/generation-jobs/${jobId}/cancel`),
  batchGenerate: (storyboardId: string, options?: Payload) => apiClient.post<any>(`/storyboard/${storyboardId}/batch-generate`, options),

  // ─── Continuity ───
  checkContinuity: (storyboardId: string) => apiClient.post<any>(`/storyboard/${storyboardId}/continuity/check`),
  getContinuityIssues: (storyboardId: string) => apiClient.get<any>(`/storyboard/${storyboardId}/continuity/issues`),
  autoFixIssue: (issueId: string) => apiClient.post<any>(`/storyboard/continuity/issues/${issueId}/fix`),
  autoFixAll: (storyboardId: string) => apiClient.post<any>(`/storyboard/${storyboardId}/continuity/auto-fix`),

  // ─── AI Breakdown & Story ───
  breakdownScript: (storyboardId: string, data: Payload) => apiClient.post<any>(`/storyboard/${storyboardId}/script/breakdown`, data),
  generateStory: (data: Payload) => apiClient.post<any>('/storyboard/story/generate', data),

  // ─── Bibles ───
  listCharacters: (storyboardId: string) => apiClient.get<any>(`/storyboard/${storyboardId}/characters`),
  createCharacter: (storyboardId: string, data: Payload) => apiClient.post<any>(`/storyboard/${storyboardId}/characters`, data),
  updateCharacter: (characterId: string, data: Payload) => apiClient.patch<any>(`/storyboard/characters/${characterId}`, data),
  deleteCharacter: (characterId: string) => apiClient.delete<any>(`/storyboard/characters/${characterId}`),
  createOutfit: (characterId: string, data: Payload) => apiClient.post<any>(`/storyboard/characters/${characterId}/outfits`, data),
  deleteOutfit: (outfitId: string) => apiClient.delete<any>(`/storyboard/characters/outfits/${outfitId}`),

  listLocations: (storyboardId: string) => apiClient.get<any>(`/storyboard/${storyboardId}/locations`),
  createLocation: (storyboardId: string, data: Payload) => apiClient.post<any>(`/storyboard/${storyboardId}/locations`, data),
  updateLocation: (locationId: string, data: Payload) => apiClient.patch<any>(`/storyboard/locations/${locationId}`, data),
  deleteLocation: (locationId: string) => apiClient.delete<any>(`/storyboard/locations/${locationId}`),
  createLocationVariant: (locationId: string, data: Payload) => apiClient.post<any>(`/storyboard/locations/${locationId}/variants`, data),
  deleteLocationVariant: (variantId: string) => apiClient.delete<any>(`/storyboard/locations/variants/${variantId}`),

  listProps: (storyboardId: string) => apiClient.get<any>(`/storyboard/${storyboardId}/props`),
  createProp: (storyboardId: string, data: Payload) => apiClient.post<any>(`/storyboard/${storyboardId}/props`, data),
  updateProp: (propId: string, data: Payload) => apiClient.patch<any>(`/storyboard/props/${propId}`, data),
  deleteProp: (propId: string) => apiClient.delete<any>(`/storyboard/props/${propId}`),

  // Character Variants (Costumes, Damage, Age)
  listCharacterVariants: (characterId: string) => apiClient.get<any>(`/storyboard/characters/${characterId}/variants`),
  createCharacterVariant: (characterId: string, data: Payload) => apiClient.post<any>(`/storyboard/characters/${characterId}/variants`, data),
  deleteCharacterVariant: (variantId: string) => apiClient.delete<any>(`/storyboard/characters/variants/${variantId}`),

  // Vehicles
  listVehicles: (storyboardId: string) => apiClient.get<any>(`/storyboard/${storyboardId}/vehicles`),
  createVehicle: (storyboardId: string, data: Payload) => apiClient.post<any>(`/storyboard/${storyboardId}/vehicles`, data),
  deleteVehicle: (vehicleId: string) => apiClient.delete<any>(`/storyboard/vehicles/${vehicleId}`),

  // Creatures & Key Assets
  listCreatures: (storyboardId: string) => apiClient.get<any>(`/storyboard/${storyboardId}/creatures`),
  createCreature: (storyboardId: string, data: Payload) => apiClient.post<any>(`/storyboard/${storyboardId}/creatures`, data),
  deleteCreature: (assetId: string) => apiClient.delete<any>(`/storyboard/creatures/${assetId}`),

  // ─── Exports & Handoff ───
  getAnimatic: (storyboardId: string) => apiClient.get<any>(`/storyboard/${storyboardId}/animatic`),
  exportPdf: (storyboardId: string) => apiClient.get<Blob>(`/storyboard/${storyboardId}/export-pdf`, { responseType: 'blob' }),
  exportJson: (storyboardId: string) => apiClient.get<any>(`/storyboard/${storyboardId}/export-json`),
  importJson: (data: Payload) => apiClient.post<any>('/storyboard/import/json', data),
  exportTimeline: (storyboardId: string) => apiClient.post<any>(`/storyboard/${storyboardId}/handoff/timeline`),
  convertFlow: (storyboardId: string) => apiClient.post<any>(`/storyboard/${storyboardId}/handoff/flow`),

  // ─── Versions ───
  listVersions: (storyboardId: string) => apiClient.get<any>(`/storyboard/${storyboardId}/versions`),
  createVersion: (storyboardId: string, data: Payload) => apiClient.post<any>(`/storyboard/${storyboardId}/versions`, data),

  // ─── Film Production Pipeline & Shot Planning ───
  analyzeScript: (data: Payload) => apiClient.post<any>('/storyboard/script/analyze', data),
  applyScriptAnalysis: (storyboardId: string, data: Payload) => apiClient.post<any>(`/storyboard/${storyboardId}/script/apply`, data),
  planSceneShots: (storyboardId: string, sceneId: string, options: Payload = {}) =>
    apiClient.post<any>(`/storyboard/${storyboardId}/scenes/${sceneId}/plan-shots`, options),
  applyShotPlan: (sceneId: string, data: Payload) => apiClient.post<any>(`/storyboard/scenes/${sceneId}/apply-shot-plan`, data),
  getProjectCoverage: (storyboardId: string) => apiClient.get<any>(`/storyboard/${storyboardId}/coverage`),
  updateProductionStatus: (storyboardId: string, status: string) => apiClient.patch<any>(`/storyboard/${storyboardId}/status`, { status }),
  addShotTake: (shotId: string, data: Payload) => apiClient.post<any>(`/storyboard/shots/${shotId}/takes`, data),
  selectShotTake: (shotId: string, takeId: string) => apiClient.post<any>(`/storyboard/shots/${shotId}/takes/${takeId}/select`),

  // ─── Phase 16: Pro Auteur Director & Call Sheet Production ───
  applyDirectorStyle: (storyboardId: string, data: Payload) => apiClient.post<any>(`/storyboard/${storyboardId}/director/apply`, data),
  getCallSheet: (storyboardId: string) => apiClient.get<any>(`/storyboard/${storyboardId}/call-sheet`),
  exportShotListCsv: (storyboardId: string) => apiClient.get<Blob>(`/storyboard/${storyboardId}/export/shot-list-csv`, { responseType: 'blob' }),
  exportScreenplayFountain: (storyboardId: string) => apiClient.get<Blob>(`/storyboard/${storyboardId}/export/fountain`, { responseType: 'blob' }),

  // ─── Blockbuster Screenplay Import, Templates & Industry PDF ───
  importScreenplay: (data: Payload) => apiClient.post<any>('/storyboard/script/import', data),
  getScriptTemplates: () => apiClient.get<any>('/storyboard/script/templates'),
  exportScreenplayPdf: (storyboardId: string) => apiClient.get<Blob>(`/storyboard/${storyboardId}/export/screenplay-pdf`, { responseType: 'blob' }),
  getUniverseTimeline: (universeId: string) => apiClient.get<any>(`/storyboard/universes/${universeId}/timeline`),

  // ─── Phase 4: Continuity Engine & Visual Match Drift ───
  checkVisualMatch: (storyboardId: string, data: Payload) => apiClient.post<any>(`/storyboard/${storyboardId}/continuity/visual-match`, data),
  getFilmStateTimeline: (storyboardId: string) => apiClient.get<any>(`/storyboard/${storyboardId}/continuity/timeline`),

  // ─── Phase 5: 3D/VFX Handoff, Sound/Music & Advanced Exports ───
  getVfxBreakdown: (storyboardId: string) => apiClient.get<any>(`/storyboard/${storyboardId}/vfx-breakdown`),
  exportPrevisPackage: (storyboardId: string, format = 'json') =>
    apiClient.get<any>(`/storyboard/${storyboardId}/previs?format=${format}`, { responseType: format === 'usd' ? 'blob' : 'json' }),
  getSoundMusicPlan: (storyboardId: string) => apiClient.get<any>(`/storyboard/${storyboardId}/sound-plan`),
  exportTimelineEdl: (storyboardId: string) => apiClient.get<Blob>(`/storyboard/${storyboardId}/export/edl`, { responseType: 'blob' }),
  exportTimelineOtio: (storyboardId: string) => apiClient.get<Blob>(`/storyboard/${storyboardId}/export/otio`, { responseType: 'blob' }),
  exportMultiPanelPdf: (storyboardId: string, panels = 4) =>
    apiClient.get<Blob>(`/storyboard/${storyboardId}/export/multipanel-pdf?panels=${panels}`, { responseType: 'blob' }),

  // ─── Phase 6: Collaboration, Pinned Comments, Approvals & Review Links ───
  addComment: (storyboardId: string, data: Payload) => apiClient.post<any>(`/storyboard/${storyboardId}/comments`, data),
  listComments: (storyboardId: string, shotId: string | null = null) =>
    apiClient.get<any>(`/storyboard/${storyboardId}/comments${shotId ? `?shotId=${shotId}` : ''}`),
  resolveComment: (commentId: string) => apiClient.patch<any>(`/storyboard/comments/${commentId}/resolve`),
  deleteComment: (commentId: string) => apiClient.delete<any>(`/storyboard/comments/${commentId}`),
  updateShotApproval: (shotId: string, data: Payload) => apiClient.patch<any>(`/storyboard/shots/${shotId}/approval`, data),
  createReviewLink: (storyboardId: string, data: Payload) => apiClient.post<any>(`/storyboard/${storyboardId}/review-links`, data),
  getReviewLink: (token: string) => apiClient.get<any>(`/storyboard/review-links/${token}`),
  compareVersions: (v1Id: string, v2Id: string) => apiClient.get<any>(`/storyboard/versions/${v1Id}/diff/${v2Id}`),
  restoreVersion: (versionId: string) => apiClient.post<any>(`/storyboard/versions/${versionId}/restore`),
  getActivityFeed: (storyboardId: string, limit = 30) => apiClient.get<any>(`/storyboard/${storyboardId}/activity-feed?limit=${limit}`),
  checkSafetyGuardrail: (text: string) => apiClient.post<any>('/storyboard/safety/check-guardrail', { text }),
};

export default storyboardApi;
