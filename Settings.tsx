import { useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  ChevronDown,
  Database,
  FileText,
  Info,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { MatchWeights } from '../types';
import { api, ApiError } from '../services/api';
import { useApi } from '../hooks/useApi';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/PageHeader';
import { ConfirmDialog } from '../components/ui/Modal';
import { Badge, Button, Card, inputClass, Toggle } from '../components/ui/primitives';
import { ErrorState, LoadingState } from '../components/ui/states';

const DEFAULT_WEIGHTS: MatchWeights = { skills: 55, experience: 25, education: 10, keywords: 10 };

const weightMeta: { key: keyof MatchWeights; label: string; help: string }[] = [
  { key: 'skills', label: 'Skills', help: 'Required and preferred skills on the candidate profile.' },
  { key: 'experience', label: 'Experience', help: 'Total years of experience compared with the job.' },
  { key: 'education', label: 'Education', help: 'Highest qualification compared with the requirement.' },
  { key: 'keywords', label: 'Job description', help: 'Wording in the resume that matches the job description.' },
];

export default function Settings() {
  const toast = useToast();
  const { data, loading, error, reload, setData } = useApi(api.settings.get, []);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [weights, setWeights] = useState<MatchWeights>(DEFAULT_WEIGHTS);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [model, setModel] = useState('gemini-2.0-flash');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    if (!data) return;
    setWeights(data.weights);
    setAiEnabled(data.ai.enabled);
    setModel(data.ai.model);
  }, [data]);

  const total = weights.skills + weights.experience + weights.education + weights.keywords;
  const dirty = Boolean(data && (
    weights.skills !== data.weights.skills ||
    weights.experience !== data.weights.experience ||
    weights.education !== data.weights.education ||
    weights.keywords !== data.weights.keywords ||
    aiEnabled !== data.ai.enabled ||
    model.trim() !== data.ai.model
  ));
  const sample = data?.sampleData ?? { candidates: 0, jobs: 0, resumes: 0 };
  const sampleTotal = sample.candidates + sample.jobs + sample.resumes;
  const keyConfigured = Boolean(data?.system.aiKeyConfigured || data?.apiKeyConfigured);

  const updateWeight = (key: keyof MatchWeights, value: number) => {
    setWeights((current) => ({ ...current, [key]: Math.max(0, Math.min(100, Math.round(value))) }));
  };

  const save = async () => {
    setFormError(null);
    if (total !== 100) {
      setFormError('The four matching weights must add up to 100%.');
      return;
    }
    if (!model.trim()) {
      setFormError('Enter a model name for optional AI suggestions.');
      return;
    }
    setSaving(true);
    try {
      const result = await api.settings.update({ weights, ai: { enabled: aiEnabled, model: model.trim() } });
      setData(result);
      toast.success('Advanced settings saved.');
    } catch (caught) {
      setFormError(caught instanceof ApiError ? caught.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const testAi = async () => {
    setTesting(true);
    try {
      await api.ai.test();
      toast.success('The AI connection is working.');
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : 'The AI connection test failed.', 'AI connection failed');
    } finally {
      setTesting(false);
    }
  };

  const removeSampleData = async () => {
    setRemoving(true);
    try {
      const result = await api.settings.removeDemoData();
      const removed = Object.values(result.removed).reduce((sum, value) => sum + value, 0);
      toast.success('Sample data removed.', removed ? `${removed} sample records were deleted.` : 'There was no sample data to remove.');
      setRemoveOpen(false);
      reload();
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : 'Unable to remove sample data.', 'Sample data not removed');
    } finally {
      setRemoving(false);
    }
  };

  if (loading && !data) return <LoadingState label="Loading settings…" />;
  if (error || !data) return <ErrorState message={error ?? 'Settings could not be loaded.'} onRetry={reload} />;

  return (
    <div>
      <PageHeader title="Settings" description="Manage sample data and optional advanced options for your workspace." />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-slate-500" />
            <h2 className="font-display text-base font-semibold text-white">Workspace</h2>
          </div>
          <div className="mt-4 space-y-3.5">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-sm text-slate-300">Data storage</p><p className="mt-0.5 text-xs text-slate-500">Candidate records and resumes stay on this computer.</p></div>
              <Badge variant="outline">Local</Badge>
            </div>
            <div className="flex items-start justify-between gap-4 border-t border-white/[0.06] pt-3.5">
              <div><p className="text-sm text-slate-300">Resume upload limit</p><p className="mt-0.5 text-xs text-slate-500">Maximum size for each PDF or DOCX file.</p></div>
              <span className="text-sm text-slate-300">{data.system.maxUploadMb} MB</span>
            </div>
            <div className="flex items-start justify-between gap-4 border-t border-white/[0.06] pt-3.5">
              <div><p className="text-sm text-slate-300">Privacy</p><p className="mt-0.5 text-xs text-slate-500">No candidate data is sent anywhere unless optional AI suggestions are turned on.</p></div>
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-slate-500" />
            <h2 className="font-display text-base font-semibold text-white">Sample data</h2>
            {sampleTotal > 0 && <Badge variant="warning">Demo</Badge>}
          </div>
          {sampleTotal > 0 ? (
            <>
              <p className="mt-3 text-sm leading-6 text-slate-400">This workspace contains optional sample records. Remove them when you are ready to use TalentIQ with your own candidates and jobs.</p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>{sample.candidates} candidates</span>
                <span>{sample.jobs} jobs</span>
                <span>{sample.resumes} resumes</span>
              </div>
              <Button variant="secondary" size="sm" icon={Trash2} className="mt-4 border-rose-400/15 text-rose-300 hover:border-rose-400/30 hover:text-rose-200" onClick={() => setRemoveOpen(true)}>Remove sample data</Button>
            </>
          ) : (
            <>
              <div className="mt-3 flex items-center gap-2 text-sm text-slate-300"><CheckCircle2 className="h-4 w-4 text-emerald-400" />No sample data in this workspace</div>
              <p className="mt-2 text-xs leading-5 text-slate-500">Candidates, jobs and resumes you add here are real records. Sample data is optional and is never added automatically.</p>
            </>
          )}
        </Card>
      </div>

      <Card className="mt-5 overflow-hidden">
        <button type="button" onClick={() => setAdvancedOpen((value) => !value)} aria-expanded={advancedOpen} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left">
          <div className="flex items-start gap-3">
            <SlidersHorizontal className="mt-0.5 h-4 w-4 text-slate-500" />
            <span>
              <span className="block text-sm font-semibold text-white">Advanced settings</span>
              <span className="mt-0.5 block text-xs text-slate-500">Matching weights and optional AI suggestions. Change these only if you need to.</span>
            </span>
          </div>
          <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${advancedOpen ? 'rotate-180' : ''}`} />
        </button>

        {advancedOpen && (
          <div className="border-t border-white/[0.06] px-5 py-5">
            {formError && <div className="mb-4 rounded-lg border border-rose-400/20 bg-rose-400/[0.06] px-3.5 py-3 text-sm text-rose-200">{formError}</div>}

            <div className="grid gap-6 lg:grid-cols-2">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-white">How job match is scored</h3>
                    <p className="mt-0.5 text-xs text-slate-500">Used when new job matches are calculated.</p>
                  </div>
                  <Badge variant={total === 100 ? 'success' : 'warning'}>{total}% of 100</Badge>
                </div>
                <div className="mt-4 space-y-4">
                  {weightMeta.map((item) => (
                    <div key={item.key}>
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <label htmlFor={`weight-${item.key}`} className="text-xs font-medium text-slate-300">{item.label}</label>
                          <p className="mt-0.5 text-[11px] text-slate-600">{item.help}</p>
                        </div>
                        <span className="w-11 rounded-md border border-white/[0.07] bg-white/[0.035] px-1 py-1 text-center text-xs font-semibold tabular-nums text-white">{weights[item.key]}%</span>
                      </div>
                      <input id={`weight-${item.key}`} type="range" min="0" max="100" step="1" value={weights[item.key]} onChange={(event) => updateWeight(item.key, Number(event.target.value))} className="mt-2 w-full cursor-pointer" />
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className={`text-[11px] ${total === 100 ? 'text-emerald-300' : 'text-amber-300'}`}>{total === 100 ? 'Weights add up to 100%.' : `Adjust by ${Math.abs(100 - total)} points so the total is 100%.`}</span>
                  <button type="button" onClick={() => setWeights(DEFAULT_WEIGHTS)} className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-white"><RotateCcw className="h-3 w-3" />Reset defaults</button>
                </div>
              </div>

              <div className="border-t border-white/[0.06] pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-white"><Sparkles className="h-3.5 w-3.5 text-slate-500" />Optional AI suggestions</h3>
                    <p className="mt-0.5 text-xs text-slate-500">Never changes the job match score.</p>
                  </div>
                  <Toggle checked={aiEnabled} onChange={setAiEnabled} label="Enable AI suggestions" disabled={!keyConfigured} />
                </div>
                <div className="mt-4">
                  <label htmlFor="ai-model" className="mb-2 block text-xs font-medium text-slate-400">AI model</label>
                  <input id="ai-model" list="ai-models" value={model} onChange={(event) => setModel(event.target.value)} className={inputClass} placeholder="gemini-2.0-flash" />
                  <datalist id="ai-models">
                    <option value="gemini-2.0-flash" />
                    <option value="gemini-2.0-flash-lite" />
                    <option value="gemini-1.5-flash" />
                    <option value="gemini-1.5-pro" />
                  </datalist>
                </div>
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                  <p className="text-[11px] leading-5 text-slate-500">
                    {keyConfigured ? 'A server API key is configured. The key is never shown in this app.' : 'No AI key is configured on the server. AI suggestions stay off; all other features work normally.'}
                  </p>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button variant="secondary" size="sm" icon={Bot} loading={testing} disabled={!keyConfigured || !aiEnabled} onClick={testAi}>Test connection</Button>
                  <p className="text-[10px] text-slate-600">The API key is kept on the server only.</p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-3 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">{dirty ? 'You have unsaved advanced changes.' : 'Advanced settings are saved.'}</p>
              <div className="flex items-center gap-2">
                {dirty && <Button variant="ghost" size="sm" onClick={() => { setWeights(data.weights); setAiEnabled(data.ai.enabled); setModel(data.ai.model); setFormError(null); }}>Discard</Button>}
                <Button size="sm" icon={Save} loading={saving} disabled={!dirty || total !== 100} onClick={save}>Save advanced settings</Button>
              </div>
            </div>
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={removeOpen}
        onClose={() => setRemoveOpen(false)}
        onConfirm={removeSampleData}
        loading={removing}
        title="Remove sample data?"
        description={`This permanently deletes ${sample.candidates} sample candidates, ${sample.jobs} sample jobs and ${sample.resumes} sample resumes, along with their job matches. Records you added yourself are not affected.`}
        confirmLabel="Remove sample data"
      />
    </div>
  );
}
