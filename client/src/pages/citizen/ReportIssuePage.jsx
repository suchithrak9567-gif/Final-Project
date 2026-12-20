import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  LocateFixed,
  MapPin,
  Search,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import { CategoryIcon } from '../../components/common/CategoryIcon';
import { CityMapPreview } from '../../components/common/CityMapPreview';
import { generateAiRecommendations } from '../../services/aiTriageService';
import {
  reverseGeocodeCoords,
  searchAddressOnMap,
} from '../../services/geocodingService';
import { fetchNotifications } from '../../store/slices/notificationsSlice';
import { fetchActivityLogs, submitReportThunk } from '../../store/slices/reportsSlice';
import { DEPARTMENTS, ISSUE_CATEGORIES, ROLES, SEVERITY_LEVELS } from '../../utils/constants';
import { reportIssueSchema, validateImageFile } from '../../utils/validators';

const STEPS = [
  { id: 1, label: 'Issue Details' },
  { id: 2, label: 'Add Media' },
  { id: 3, label: 'Location' },
  { id: 4, label: 'Review' },
];

export function ReportIssuePage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const existingReports = useSelector((state) => state.reports.items);

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    category: 'road_damage',
    severity: 'medium',
    title: '',
    description: '',
    area: '',
    address: '',
    coordinates: { lat: 12.9716, lng: 77.5946 },
    mediaPreviewUrl: null,
    imageFile: null,
    mediaName: '',
  });
  const [stepError, setStepError] = useState('');
  const [mediaError, setMediaError] = useState('');
  const [submittedId, setSubmittedId] = useState(null);

  const [locationQuery, setLocationQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [locating, setLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState('');

  const aiPreview = useMemo(
    () => generateAiRecommendations(formData, existingReports),
    [formData, existingReports]
  );

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setMediaError(validation.error);
      return;
    }
    setMediaError('');
    const reader = new FileReader();
    reader.onload = () => {
      setFormData((prev) => ({
        ...prev,
        mediaPreviewUrl: reader.result,
        imageFile: file,
        mediaName: file.name,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSearchAddress = async () => {
    const q = locationQuery.trim() || [formData.address, formData.area].filter(Boolean).join(', ');
    if (q.length < 3) {
      setLocationStatus('Enter at least 3 characters to search on the map.');
      return;
    }
    setLocating(true);
    setLocationStatus('');
    try {
      const results = await searchAddressOnMap(q);
      setSearchResults(results);
      if (results.length === 0) {
        setLocationStatus('No matching map locations found. Try adding city or landmark.');
      } else {
        const first = results[0];
        setFormData((p) => ({
          ...p,
          area: first.area || p.area,
          address: first.address || p.address,
          coordinates: { lat: first.lat, lng: first.lng },
        }));
      }
    } catch {
      setLocationStatus('Address lookup unavailable right now. You can still click the map pin.');
    } finally {
      setLocating(false);
    }
  };

  const handleSelectSearchResult = (item) => {
    setFormData((p) => ({
      ...p,
      area: item.area || p.area,
      address: item.address || p.address,
      coordinates: { lat: item.lat, lng: item.lng },
    }));
    setSearchResults([]);
    setLocationStatus(`Pinned: ${item.displayName}`);
  };

  const handleMapPick = async ({ lat, lng }) => {
    setFormData((p) => ({
      ...p,
      coordinates: { lat, lng },
    }));
    setLocationStatus(`Updated coordinates to ${lat}, ${lng}. Resolving address...`);
    try {
      const resolved = await reverseGeocodeCoords(lat, lng);
      setFormData((p) => ({
        ...p,
        area: resolved.area || p.area,
        address: resolved.address || p.address,
        coordinates: { lat: resolved.lat, lng: resolved.lng },
      }));
      setLocationStatus(`Address resolved: ${resolved.address}`);
    } catch {
      setLocationStatus(`Pinned coordinates: ${lat}, ${lng}`);
    }
  };

  const handleUseMyGps = () => {
    if (!navigator.geolocation) {
      setLocationStatus('GPS geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    setLocationStatus('Detecting your current GPS location...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        await handleMapPick({ lat, lng });
        setLocating(false);
      },
      () => {
        setLocating(false);
        setLocationStatus('Unable to read GPS location. Please search an address or click the map.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const validateCurrentStep = () => {
    setStepError('');
    if (step === 1) {
      const partial = reportIssueSchema.pick({
        category: true,
        severity: true,
        title: true,
        description: true,
      });
      const res = partial.safeParse({
        category: formData.category,
        severity: formData.severity,
        title: formData.title,
        description: formData.description,
      });
      if (!res.success) {
        setStepError(res.error.issues[0]?.message || 'Please complete all required fields.');
        return false;
      }
    }

    if (step === 3) {
      const partial = reportIssueSchema.pick({ area: true, address: true });
      const res = partial.safeParse({
        area: formData.area,
        address: formData.address,
      });
      if (!res.success) {
        setStepError(res.error.issues[0]?.message || 'Please provide area and address details.');
        return false;
      }
    }

    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(4, s + 1));
  };

  const handleBack = () => {
    setStepError('');
    setStep((s) => Math.max(1, s - 1));
  };

  const handleSubmitFinal = async () => {
    const fullCheck = reportIssueSchema.safeParse({
      category: formData.category,
      severity: formData.severity,
      title: formData.title,
      description: formData.description,
      area: formData.area,
      address: formData.address,
      coordinates: formData.coordinates,
    });
    if (!fullCheck.success) {
      setStepError(fullCheck.error.issues[0]?.message || 'Please review required fields.');
      return;
    }

    setSubmitting(true);
    setStepError('');
    const result = await dispatch(submitReportThunk(formData));
    setSubmitting(false);

    if (result.error) {
      setStepError(result.payload || 'Failed to submit report. Please try again.');
      return;
    }

    dispatch(fetchNotifications());
    dispatch(fetchActivityLogs(ROLES.CITIZEN));
    setSubmittedId(result.payload.id);
  };

  if (submittedId) {
    return (
      <div className="civic-card max-w-2xl mx-auto p-8 text-center space-y-5 mt-6">
        <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Submission Confirmed
          </span>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            Report #{submittedId} Created
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
            Your report has been saved and triaged by CivicSense. An authorized Admin/Supervisor
            will review the AI suggestions before official department assignment.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate(`/track-complaints?id=${submittedId}`)}
            className="px-5 py-2.5 rounded-xl bg-[#1D63ED] hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
          >
            Track This Report
          </button>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold cursor-pointer"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const selectedCatObj =
    ISSUE_CATEGORIES.find((c) => c.id === formData.category) || ISSUE_CATEGORIES[0];
  const suggestedDeptObj = DEPARTMENTS.find(
    (d) => d.id === aiPreview.suggestedDepartmentId
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Report a Civic Issue
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">Help us make your city better</p>
      </div>

      {/* Main Layout matching Mockup #3 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 civic-card p-5 sm:p-7 space-y-6">
          {/* 4-Step Horizontal Progress Stepper */}
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            {STEPS.map((s, idx) => {
              const isCompleted = step > s.id;
              const isCurrent = step === s.id;
              return (
                <React.Fragment key={s.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (s.id < step) setStep(s.id);
                    }}
                    className="flex flex-col items-center gap-1.5 text-center group"
                  >
                    <span
                      className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center transition-colors ${
                        isCompleted
                          ? 'bg-emerald-500 text-white'
                          : isCurrent
                          ? 'bg-[#1D63ED] text-white ring-4 ring-blue-100'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {isCompleted ? <Check className="w-4 h-4" /> : s.id}
                    </span>
                    <span
                      className={`text-[11px] font-semibold hidden sm:block ${
                        isCurrent ? 'text-blue-600' : 'text-slate-500'
                      }`}
                    >
                      {s.label}
                    </span>
                  </button>
                  {idx < STEPS.length - 1 && (
                    <div
                      className={`flex-1 h-0.5 rounded-full ${
                        step > s.id ? 'bg-emerald-500' : 'bg-slate-200'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {stepError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {stepError}
            </div>
          )}

          {/* STEP 1: Issue Details */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-3">
                  Select Issue Type <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {ISSUE_CATEGORIES.map((cat) => {
                    const active = formData.category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setFormData((p) => ({ ...p, category: cat.id }))}
                        className={`p-3.5 rounded-xl border text-center flex flex-col items-center gap-2 transition-all cursor-pointer ${
                          active
                            ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                            active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <CategoryIcon categoryId={cat.id} className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-semibold text-slate-800">
                          {cat.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-2">
                  Issue Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g., Large pothole near Metro station"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-2">
                  Severity Level <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {SEVERITY_LEVELS.map((sev) => {
                    const active = formData.severity === sev.id;
                    return (
                      <button
                        key={sev.id}
                        type="button"
                        onClick={() => setFormData((p) => ({ ...p, severity: sev.id }))}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'border-blue-600 bg-blue-50 text-blue-900'
                            : 'border-slate-200 hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        <p className="text-xs font-bold">{sev.label}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                          {sev.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-2">
                  Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe the issue in detail (location landmarks, impact, safety risk)..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>
          )}

          {/* STEP 2: Add Media */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Upload Photo Evidence</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Optional. Supported formats: JPG, PNG, WEBP up to 5 MB.
                </p>
              </div>

              <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50/70 hover:bg-blue-50/40 rounded-2xl p-8 text-center cursor-pointer transition-colors">
                <UploadCloud className="w-10 h-10 text-blue-600 mb-3" />
                <span className="text-sm font-semibold text-slate-800">
                  Upload Photo Evidence
                </span>
                <span className="text-xs text-slate-500 mt-1">
                  Drag &amp; drop an image or click to browse
                </span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {mediaError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                  {mediaError}
                </div>
              )}

              {formData.mediaPreviewUrl && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <span className="text-xs font-semibold text-emerald-800 truncate">
                    Attached: {formData.mediaName}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((p) => ({
                        ...p,
                        mediaPreviewUrl: null,
                        imageFile: null,
                        mediaName: '',
                      }))
                    }
                    className="p-1 text-emerald-700 hover:text-rose-600 cursor-pointer"
                    title="Remove photo"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: Location with Live Search, GPS & Map Picker */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Issue Location</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Search an address, use GPS, or click/drag the pin on the map.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={locating}
                  onClick={handleUseMyGps}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold cursor-pointer shrink-0"
                >
                  <LocateFixed className="w-4 h-4" />
                  Use My GPS
                </button>
              </div>

              {/* Map Address Search */}
              <div className="relative">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={locationQuery}
                      onChange={(e) => setLocationQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSearchAddress();
                        }
                      }}
                      placeholder="Search address, landmark, or city on map..."
                      className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={locating}
                    onClick={handleSearchAddress}
                    className="px-4 py-2.5 rounded-xl bg-[#1D63ED] hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                  >
                    {locating ? 'Finding...' : 'Find on Map'}
                  </button>
                </div>

                {searchResults.length > 0 && (
                  <div className="mt-1.5 rounded-xl border border-slate-200 bg-white shadow-lg divide-y divide-slate-100 max-h-48 overflow-y-auto">
                    {searchResults.map((item, idx) => (
                      <button
                        key={`${item.lat}-${item.lng}-${idx}`}
                        type="button"
                        onClick={() => handleSelectSearchResult(item)}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-blue-50/60 text-xs text-slate-700 flex items-start gap-2 cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                        <span>{item.displayName}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {locationStatus && (
                <p className="text-xs text-blue-700 bg-blue-50 border border-blue-100 px-3 py-2 rounded-xl">
                  {locationStatus}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Area / Locality <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.area}
                    onChange={(e) => setFormData((p) => ({ ...p, area: e.target.value }))}
                    placeholder="e.g., MG Road, Edappally"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Coordinates (Lat, Lng)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={`${formData.coordinates.lat}, ${formData.coordinates.lng}`}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Street Address / Map Address <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData((p) => ({ ...p, address: e.target.value }))}
                  placeholder="Exact street address or landmark"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <CityMapPreview
                pickerMode
                allowGoogleToggle
                selectedCoords={formData.coordinates}
                addressQuery={formData.address}
                areaQuery={formData.area}
                heightClass="h-60"
                onPickLocation={handleMapPick}
              />
            </div>
          )}

          {/* STEP 4: Review & AI Triage Preview */}
          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-bold text-slate-900">Review Before Submitting</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verify your report details and inspect the preliminary AI triage suggestion.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Title:</span>
                  <span className="font-semibold text-slate-900 text-right">{formData.title}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Category &amp; Severity:</span>
                  <span className="font-semibold text-slate-900">
                    {selectedCatObj.label} • {formData.severity.toUpperCase()}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Location:</span>
                  <span className="font-semibold text-slate-900 text-right">
                    {formData.area} — {formData.address}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Coordinates:</span>
                  <span className="font-mono text-xs text-slate-700">
                    {formData.coordinates.lat}, {formData.coordinates.lng}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200">
                  <p className="text-xs text-slate-500 mb-1">Description:</p>
                  <p className="text-xs text-slate-700 leading-relaxed">{formData.description}</p>
                </div>
              </div>

              {/* AI Suggestion Box with Mandatory Human Oversight Disclaimer */}
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800">
                    <Sparkles className="w-4 h-4 text-blue-600" />
                    AI Triage Suggestion (Draft)
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-blue-700 border border-blue-200">
                    Pending Human Approval
                  </span>
                </div>
                <p className="text-xs text-slate-700">{aiPreview.aiSummary}</p>
                <div className="flex flex-wrap gap-2 pt-1 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-100 font-medium text-slate-700">
                    Suggested Priority: <strong>{aiPreview.suggestedPriority}</strong>
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-blue-100 font-medium text-slate-700">
                    Suggested Dept: <strong>{suggestedDeptObj?.shortName}</strong>
                  </span>
                </div>
                {aiPreview.duplicateWarning && (
                  <div className="mt-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                    <strong>Possible Duplicate Alert:</strong> {aiPreview.duplicateWarning.note} (
                    #{aiPreview.duplicateWarning.reportId})
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Wizard Footer Controls */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === 1 || submitting}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-5 py-2.5 rounded-xl bg-[#1D63ED] hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitFinal}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            )}
          </div>
        </div>

        {/* Right Live Preview Card */}
        <div className="lg:col-span-5 civic-card p-5 space-y-4">
          <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 aspect-[16/10] relative flex items-center justify-center">
            {formData.mediaPreviewUrl ? (
              <>
                <img
                  src={formData.mediaPreviewUrl}
                  alt="Uploaded evidence preview"
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-slate-900/75 text-white text-[11px] font-semibold">
                  Uploaded Photo
                </span>
              </>
            ) : (
              <div className="text-center p-6 text-slate-400">
                <Camera className="w-9 h-9 mx-auto mb-2 text-slate-300" />
                <p className="text-xs font-semibold text-slate-500">No photo attached yet</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Attach JPG, PNG, or WEBP in Step 2 (optional)
                </p>
              </div>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Live Location Preview
              </span>
              <span className="text-xs font-semibold text-blue-600">
                {selectedCatObj.label}
              </span>
            </div>
            <p className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="truncate">
                {formData.area || 'Enter area'} • {formData.coordinates.lat},{' '}
                {formData.coordinates.lng}
              </span>
            </p>
          </div>

          <CityMapPreview
            pickerMode
            allowGoogleToggle
            selectedCoords={formData.coordinates}
            addressQuery={formData.address}
            areaQuery={formData.area}
            heightClass="h-48"
            onPickLocation={handleMapPick}
          />
        </div>
      </div>
    </div>
  );
}
