import apiClient from "../../../../services/apiClient";

const DB_NAME = "ImageEditorDB";
const STORE_NAME = "recent_projects";
const DB_VERSION = 1;

const getDB = (): Promise<IDBDatabase> => new Promise((resolve, reject) => {
  const request = indexedDB.open(DB_NAME, DB_VERSION);
  request.onupgradeneeded = (e) => {
    const db = (e.target as IDBOpenDBRequest).result;
    if (!db.objectStoreNames.contains(STORE_NAME)) {
      db.createObjectStore(STORE_NAME, { keyPath: "id" });
    }
  };
  request.onsuccess = (e) => resolve((e.target as IDBOpenDBRequest).result);
  request.onerror = (e) => reject((e.target as IDBOpenDBRequest).error);
});

export const readRecentProjects = async (): Promise<any[]> => {
  try {
    const db = await getDB();
    return new Promise<any[]>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
      request.onerror = () => reject(request.error);
    });
  } catch {
    return [];
  }
};

export const rememberProject = async (project: any) => {
  try {
    const db = await getDB();
    const currentProjects = await readRecentProjects();
    const nextProjects = [
      project,
      ...currentProjects.filter((item: any) => item.src !== project.src),
    ].slice(0, 8);

    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    
    store.clear();
    nextProjects.forEach(p => store.put(p));

    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve(nextProjects);
      transaction.onerror = () => reject(transaction.error);
    });
  } catch (err) {
    console.error("IndexedDB error:", err);
    return [];
  }
};

export const forgetProject = async (project: any) => {
  try {
    const currentProjects = await readRecentProjects();
    const nextProjects = currentProjects.filter((item: any) => {
      if (project?.id != null && item.id === project.id) return false;
      if (project?.src && item.src === project.src) return false;
      return true;
    });

    const db = await getDB();
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);

    store.clear();
    nextProjects.forEach((item: any) => store.put(item));

    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve(nextProjects);
      transaction.onerror = () => reject(transaction.error);
    });
  } catch (err) {
    console.error("IndexedDB delete error:", err);
    return [];
  }
};

export const clearRecentProjects = async () => {
  try {
    const db = await getDB();
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);

    store.clear();

    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve([]);
      transaction.onerror = () => reject(transaction.error);
    });
  } catch (err) {
    console.error("IndexedDB clear error:", err);
    return [];
  }
};

export const fileToImageProject = (file: any) =>
  new Promise((resolve, reject) => {
    if (!file?.type?.startsWith("image/")) {
      reject(new Error("Please upload a valid image file"));
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      resolve({
        id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `img-${Date.now()}`,
        title: file.name.replace(/\.[^.]+$/, "") || "Uploaded image",
        src: reader.result,
        createdAt: new Date().toISOString(),
      });
    };

    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.readAsDataURL(file);
  });

const postImageAction = async (url: any, payload: any) => {
  try {
    const idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `req-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

    const { data } = await apiClient.post(url, payload, {
      timeout: 120000,
      headers: {
        'idempotency-key': idempotencyKey,
      },
    });

    if (!data?.success) {
      throw new Error(data?.error || data?.message || "Image editing failed");
    }

    return data;
  } catch (error: any) {
    throw new Error(
      error.response?.data?.error ||
        error.response?.data?.message ||
        error.message ||
        "Image editing request failed"
    );
  }
};

const getImagePayload = (image: any) => image?.src || image?.url || image;

export const editImage = ({ image, instruction, provider }: any) =>
  postImageAction("/image/editor/edit", {
    image: getImagePayload(image),
    instruction,
    provider,
  });

export const inpaintImage = ({ image, mask, instruction, provider }: any) =>
  postImageAction("/image/editor/inpaint", {
    image: getImagePayload(image),
    mask,
    instruction,
    provider,
  });

export const precisionEditImage = ({ image, prompt, strength, provider }: any) =>
  postImageAction("/image/editor/precision", {
    image: getImagePayload(image),
    prompt: String(prompt || "").trim(),
    strength: Math.max(0, Math.min(1, Number.isFinite(Number(strength)) ? Number(strength) : 0.5)),
    provider,
  });

export const upscaleImage = ({
  image,
  scale = 2,
  prompt = '',
  creativity = 40,
  resemblance = 80,
  engine = 'automatic',
  hdr = 0,
  fractality = 50,
  provider,
}: any) =>
  postImageAction("/image/editor/upscale", {
    image: getImagePayload(image),
    scale,
    prompt,
    creativity,
    resemblance,
    engine,
    hdr,
    fractality,
    provider,
  });

export const relightImage = ({
  image,
  angle = 45,
  preset = 'golden_hour',
  intensity = 70,
  color = '#ffa94d',
  prompt = '',
  provider,
}: any) =>
  postImageAction("/image/editor/relight", {
    image: getImagePayload(image),
    angle,
    preset,
    intensity,
    color,
    prompt,
    provider,
  });

export const adjustImage = ({ image, adjustments }: any) =>
  postImageAction("/image/editor/adjust", {
    image: getImagePayload(image),
    adjustments,
  });

export const autoAdjustImage = ({ image }: any) =>
  postImageAction("/image/editor/auto-adjust", {
    image: getImagePayload(image),
  });

export const removeBackground = ({ image, provider }: any) =>
  postImageAction("/image/editor/remove-background", {
    image: getImagePayload(image),
    provider,
  });

export const segmentImage = ({ image, target, prompt, points, box, provider }: any) =>
  postImageAction("/image/editor/segment", {
    image: getImagePayload(image),
    target,
    prompt,
    points,
    box,
    provider,
  });

export const expandImage = ({ image, prompt, provider, ...padding }: any) =>
  postImageAction("/image/editor/expand", {
    image: getImagePayload(image),
    prompt,
    provider,
    ...padding,
  });

export const styleTransferImage = ({ image, prompt, strength, provider }: any) =>
  postImageAction("/image/editor/style-transfer", {
    image: getImagePayload(image),
    prompt,
    strength,
    provider,
  });

export const faceEnhanceImage = ({ image, provider }: any) =>
  postImageAction("/image/editor/face-enhance", {
    image: getImagePayload(image),
    provider,
  });

export const colorizeImage = ({ image, provider }: any) =>
  postImageAction("/image/editor/colorize", {
    image: getImagePayload(image),
    provider,
  });

export const colorBackgroundImage = ({ image, color, provider }: any) =>
  postImageAction("/image/editor/color-background", {
    image: getImagePayload(image),
    color: color || '#ffffff',
    provider,
  });

export const saveProject = async (project: any) => {
  const { data } = await apiClient.post("/image/editor/projects", project);
  return data;
};

export const loadProject = async (projectId: any) => {
  const { data } = await apiClient.get(`/image/editor/projects/${encodeURIComponent(projectId)}`);
  if (!data?.success || !data.project) {
    throw new Error(data?.error || "Could not load image editor project");
  }
  return data.project;
};

export const loadGeneratedProjects = async (limit = 8) => {
  const { data } = await apiClient.get("/image/editor/generated-projects", {
    params: { limit },
  });
  if (!data?.success) {
    throw new Error(data?.error || "Could not load generated image projects");
  }
  return data.projects || [];
};

export const deleteProject = async (projectId: any) => {
  const { data } = await apiClient.delete(`/image/editor/projects/${encodeURIComponent(projectId)}`);
  if (!data?.success) {
    throw new Error(data?.error || "Could not delete image editor project");
  }
  return data;
};

export const deleteAllProjects = async () => {
  const { data } = await apiClient.delete("/image/editor/projects");
  if (!data?.success) {
    throw new Error(data?.error || "Could not delete image editor projects");
  }
  return data;
};

export const fetchSurprisePrompt = async () => {
  try {
    const { data } = await apiClient.get("/image/editor/surprise-prompt");
    if (data?.success && data?.prompt) {
      return data.prompt;
    }
  } catch {
    // fallback handled by caller
  }
  return null;
};

export * from './falImageService';
