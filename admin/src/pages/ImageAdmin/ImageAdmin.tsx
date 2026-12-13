import { useCallback, useDeferredValue, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Image as ImageIcon,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Wand2
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../utils/adminApi';
import './ImageAdmin.css';

const STYLE_OPTIONS = ['none', 'photorealistic', 'digital-art', 'cinematic', 'anime', 'minimalist', 'isometric', 'logo', 'poster'];
const QUALITY_OPTIONS = ['1080p', '2k', '4k'];
const RATIO_OPTIONS = {
  square: { label: '1:1', width: 1024, height: 1024 },
  wide: { label: '16:9', width: 1280, height: 720 },
  portrait: { label: '9:16', width: 720, height: 1280 },
  classic: { label: '4:3', width: 1152, height: 864 }
};

const formatDate = (value?: string | number | Date | null) => {
  if (!value) return 'N/A';
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const ImageAdmin = () => {
  const { token } = useAuth();
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [refreshError, setRefreshError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [providerFilter, setProviderFilter] = useState('');
  const [models, setModels] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, generatedToday: 0, providers: 0, favorites: 0, averageGenerationMs: 0 });
  const [pagination, setPagination] = useState({ page: 1, limit: 24, total: 0, totalPages: 1 });
  const [lastUpdated, setLastUpdated] = useState('');
  const [page, setPage] = useState(1);
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState<any>(null);
  const [generator, setGenerator] = useState({
    prompt: '',
    provider: '',
    model: '',
    style: 'none',
    quality: '1080p',
    ratio: 'square',
    negativePrompt: ''
  });

  const fetchJobs = useCallback(async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);
      if (!silent) setError('');
      setRefreshError('');

      const params = new URLSearchParams({ page: String(page), limit: '24' });
      if (deferredSearch.trim()) params.set('search', deferredSearch.trim());
      if (providerFilter) params.set('provider', providerFilter);
      const jobsData = await adminApi(`/admin/images?${params.toString()}`, { token, cache: 'no-store' });

      setJobs(jobsData.jobs || []);
      setStats(jobsData.stats || { total: 0, generatedToday: 0, providers: 0, favorites: 0, averageGenerationMs: 0 });
      setPagination(jobsData.pagination || { page, limit: 24, total: 0, totalPages: 1 });
      setProviders(jobsData.providers || []);
      setLastUpdated(jobsData.meta?.generatedAt || '');
      setError('');

      const dynamicModels = jobsData.models || [];
      setModels(dynamicModels);

      if (dynamicModels.length > 0) {
        setGenerator((current) => {
          const stillExists = dynamicModels.some((model: any) => model.modelId === current.model);
          const selected = stillExists
            ? dynamicModels.find((model: any) => model.modelId === current.model)
            : (dynamicModels.find((model: any) => model.active) || dynamicModels[0]);
          return {
            ...current,
            model: selected.modelId,
            provider: selected.provider || selected.modelId
          };
        });
      } else {
        setGenerator((current) => ({ ...current, model: '', provider: '' }));
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load image jobs';
      if (silent) setRefreshError(message);
      else setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [deferredSearch, page, providerFilter, token]);

  useEffect(() => {
    if (!token) return undefined;

    const initialRequest = window.setTimeout(() => fetchJobs(), 0);
    const refreshTimer = window.setInterval(() => fetchJobs(true), 60_000);

    return () => {
      window.clearTimeout(initialRequest);
      window.clearInterval(refreshTimer);
    };
  }, [token, fetchJobs]);

  const selectedModel = models.find((model) => model.modelId === generator.model) || models[0] || null;

  const updateGenerator = (field: string, value: string) => {
    if (field === 'model') {
      const nextModel = models.find((model) => model.modelId === value) || selectedModel;
      if (!nextModel) return;
      setGenerator((current) => ({
        ...current,
        model: nextModel.modelId,
        provider: nextModel.provider || nextModel.modelId
      }));
      return;
    }

    setGenerator((current) => ({ ...current, [field]: value }));
  };

  const handleGenerate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const prompt = generator.prompt.trim();
    if (!prompt || generating || !selectedModel?.active) return;

    const ratio = (RATIO_OPTIONS as Record<string, { label: string; width: number; height: number }>)[generator.ratio] || RATIO_OPTIONS.square;

    try {
      setGenerating(true);
      setError('');
      const result = await adminApi('/admin/images/generate', {
        token,
        method: 'POST',
        data: {
          prompt,
          provider: generator.provider,
          model: generator.model,
          style: generator.style,
          quality: generator.quality,
          width: ratio.width,
          height: ratio.height,
          negativePrompt: generator.negativePrompt.trim() || undefined
        }
      });

      setGenerated(result);
      toast.success('Image generated');
      const needsReset = page !== 1 || Boolean(deferredSearch.trim()) || Boolean(providerFilter);
      setPage(1);
      setSearchQuery('');
      setProviderFilter('');
      if (!needsReset) await fetchJobs(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Image generation failed';
      toast.error(msg);
      setError(msg);
    } finally {
      setGenerating(false);
    }
  };

  const downloadGenerated = async () => {
    if (!generated?.image) return;
    const link = document.createElement('a');
    link.href = generated.image;
    link.download = `admin-image-${Date.now()}.png`;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  if (loading) {
    return (
      <div className="image-admin-state">
        <RefreshCw className="animate-spin" size={24} />
        <span>Loading image jobs...</span>
      </div>
    );
  }

  if (error && jobs.length === 0) {
    return (
      <div className="image-admin-state image-admin-state-error">
        <AlertTriangle size={28} />
        <strong>Image generations unavailable</strong>
        <span>{error}</span>
        <button className="btn btn-primary" onClick={() => fetchJobs()}>Retry</button>
      </div>
    );
  }

  return (
    <div className="image-admin-page">
      <div className="page-header image-admin-header">
        <div>
          <h1 className="page-title">Image Generation</h1>
          <p className="image-admin-updated">
            {lastUpdated ? `Updated ${new Date(lastUpdated).toLocaleString()}` : 'Live image-generation data'}
          </p>
        </div>
        <button className="btn btn-secondary image-refresh" onClick={() => fetchJobs(true)} disabled={refreshing}>
          <RefreshCw className={refreshing ? 'animate-spin' : ''} size={15} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && (
        <div className="image-admin-error">
          <AlertTriangle size={16} />
          {error}
        </div>
      )}

      {refreshError && (
        <div className="image-admin-error">
          <AlertTriangle size={16} />
          Refresh failed: {refreshError}
        </div>
      )}

      <div className="image-stats-grid">
        <div className="image-stat"><span>Total images</span><strong>{Number(stats.total || 0).toLocaleString()}</strong></div>
        <div className="image-stat"><span>Generated today</span><strong>{Number(stats.generatedToday || 0).toLocaleString()}</strong></div>
        <div className="image-stat"><span>Providers used</span><strong>{Number(stats.providers || 0).toLocaleString()}</strong></div>
        <div className="image-stat"><span>Average generation</span><strong>{(Number(stats.averageGenerationMs || 0) / 1000).toFixed(1)}s</strong></div>
      </div>

      <section className="image-generator-panel">
        <div className="image-generator-copy">
          <div className="image-generator-title">
            <Wand2 size={18} />
            <div>
              <h2>Admin Image Generator</h2>
              <span>Generate test images with dynamic provider and model routing.</span>
            </div>
          </div>

          <form className="image-generator-form" onSubmit={handleGenerate}>
            <textarea
              value={generator.prompt}
              onChange={(event) => updateGenerator('prompt', event.target.value)}
              placeholder="Describe the image to generate..."
              required
            />
            <div className="image-generator-fields">
              <label>
                <span>Model</span>
                <select value={generator.model} onChange={(event) => updateGenerator('model', event.target.value)}>
                  {models.length === 0 && <option value="">No image models available</option>}
                  {models.map((model) => (
                    <option key={model.modelId} value={model.modelId} disabled={!model.active}>
                      {model.name || model.modelId} ({model.modelId}) {model.active ? '' : '- disabled'}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Provider</span>
                <input value={generator.provider} readOnly />
              </label>
              <label>
                <span>Style</span>
                <select value={generator.style} onChange={(event) => updateGenerator('style', event.target.value)}>
                  {STYLE_OPTIONS.map((style) => <option key={style} value={style}>{style}</option>)}
                </select>
              </label>
              <label>
                <span>Quality</span>
                <select value={generator.quality} onChange={(event) => updateGenerator('quality', event.target.value)}>
                  {QUALITY_OPTIONS.map((quality) => <option key={quality} value={quality}>{quality}</option>)}
                </select>
              </label>
              <label>
                <span>Aspect</span>
                <select value={generator.ratio} onChange={(event) => updateGenerator('ratio', event.target.value)}>
                  {Object.entries(RATIO_OPTIONS).map(([key, ratio]) => <option key={key} value={key}>{ratio.label}</option>)}
                </select>
              </label>
            </div>
            <input
              value={generator.negativePrompt}
              onChange={(event) => updateGenerator('negativePrompt', event.target.value)}
              placeholder="Negative prompt, optional"
            />
            <button className="btn btn-primary image-generate-btn" type="submit" disabled={generating || !generator.prompt.trim() || !selectedModel?.active}>
              <Sparkles size={14} />
              {generating ? 'Generating...' : 'Generate Image'}
            </button>
          </form>
        </div>

        <div className="image-generator-preview">
          {generating ? (
            <div className="image-preview-loading">
              <RefreshCw className="animate-spin" size={24} />
              <span>Generating image...</span>
            </div>
          ) : generated?.image ? (
            <>
              <img src={generated.image} alt={generated.prompt || 'Generated image'} />
              <div className="generated-preview-bar">
                <span>{generated.provider || generator.provider}</span>
                <button className="action-btn" type="button" onClick={downloadGenerated} aria-label="Download generated image">
                  <Download size={15} />
                </button>
              </div>
            </>
          ) : (
            <div className="image-preview-empty">
              <ImageIcon size={32} />
              <span>Generated image preview</span>
            </div>
          )}
        </div>
      </section>

      <div className="image-toolbar">
        <div className="image-search">
          <Search size={15} />
          <input
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Search prompt, user, provider, or style"
          />
        </div>
        <select
          className="image-provider-filter"
          value={providerFilter}
          onChange={(event) => {
            setProviderFilter(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All providers</option>
          {providers.map((item) => (
            <option key={item.provider} value={item.provider}>
              {item.provider} ({Number(item.count || 0).toLocaleString()})
            </option>
          ))}
        </select>
        <span className="image-result-count">
          {pagination.total.toLocaleString()} result{pagination.total === 1 ? '' : 's'}
        </span>
      </div>

      <div className="image-admin-grid">
        {jobs.map((job) => (
          <article className="image-job-card" key={job.id}>
            <div className="image-preview">
              {job.imageUrl ? (
                <img src={job.imageUrl} alt={job.prompt || 'Generated image'} loading="lazy" />
              ) : (
                <ImageIcon size={30} />
              )}
            </div>
            <div className="image-job-body">
              <div className="image-job-meta">
                <span className="image-model">{job.provider || 'Unknown provider'}</span>
                <span className={`image-status ${job.status}`}>{job.status}</span>
              </div>
              <p>{job.prompt || 'No prompt stored'}</p>
              <div className="image-job-details">
                <span>{job.width && job.height ? `${job.width} x ${job.height}` : 'Size unavailable'}</span>
                <span>{job.generationTimeMs ? `${(Number(job.generationTimeMs) / 1000).toFixed(1)}s` : 'Time unavailable'}</span>
                <span>{job.style || 'No style'}</span>
              </div>
              <div className="image-job-footer">
                <span>{job.email || 'Unknown user'}</span>
                <span>{formatDate(job.createdAt || job.created_at)}</span>
              </div>
            </div>
          </article>
        ))}

        {jobs.length === 0 && (
          <div className="image-empty">
            <ShieldAlert size={24} />
            <span>No image jobs found.</span>
          </div>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="image-pagination">
          <button className="btn btn-secondary" disabled={page <= 1 || refreshing} onClick={() => setPage((current) => Math.max(1, current - 1))}>
            Previous
          </button>
          <span>Page {pagination.page} of {pagination.totalPages}</span>
          <button className="btn btn-secondary" disabled={page >= pagination.totalPages || refreshing} onClick={() => setPage((current) => current + 1)}>
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default ImageAdmin;
