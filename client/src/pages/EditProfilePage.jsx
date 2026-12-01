import { useState, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import { getUserById, updateProfile, updateSkills, updateLearningGoals } from '../api/users.js';
import { fieldErrorsFromApiError } from '../api/client.js';
import { getLookups } from '../api/lookups.js';
import Card, { CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../components/Card.jsx';
import Button from '../components/Button.jsx';
import Select from '../components/Select.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Input from '../components/Input.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import SkillPicker from '../components/SkillPicker.jsx';
import PageState from '../components/PageState.jsx';
import usePageTitle from '../utils/usePageTitle.js';
import PageHeader from '../components/PageHeader.jsx';

const LINK_TYPES = [
  { value: 'GITHUB', label: 'GitHub' },
  { value: 'LINKEDIN', label: 'LinkedIn' },
  { value: 'PORTFOLIO', label: 'Portfolio' },
  { value: 'OTHER', label: 'Other' },
];

function retrySave(event) {
  event.currentTarget.form.requestSubmit();
}

export default function EditProfilePage() {
  usePageTitle('Edit profile');
  const { user: authUser } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const notifySuccess = (msg) => {
    if (toast?.success) toast.success(msg);
    else if (toast?.addToast) toast.addToast(msg, 'success');
    else if (toast?.toast) toast.toast({ message: msg, type: 'success' });
  };

  const userId = authUser?.id;

  // 1. Fetch current profile data
  const {
    data: profileUser,
    isLoading: isProfileLoading,
    error: profileError,
    refetch,
  } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => getUserById(userId),
    enabled: Boolean(userId),
  });

  // 2. Fetch lookups
  const { data: lookups, isLoading: lookupsLoading, error: lookupsError, refetch: refetchLookups } = useQuery({
    queryKey: ['lookups'],
    queryFn: getLookups,
  });

  // --- Section 1: Basic Info State ---
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [weeklyHours, setWeeklyHours] = useState('');
  const [collegeId, setCollegeId] = useState('');
  const [isSavingBasic, setIsSavingBasic] = useState(false);
  const [errorBasic, setErrorBasic] = useState(null);
  const [basicFieldErrors, setBasicFieldErrors] = useState({});

  // --- Section 2: Links State ---
  const [links, setLinks] = useState([]);
  const [isSavingLinks, setIsSavingLinks] = useState(false);
  const [errorLinks, setErrorLinks] = useState(null);
  const [linkFieldErrors, setLinkFieldErrors] = useState({});

  // --- Section 3: Interests State ---
  const [selectedInterestIds, setSelectedInterestIds] = useState([]);
  const [isSavingInterests, setIsSavingInterests] = useState(false);
  const [errorInterests, setErrorInterests] = useState(null);

  // --- Section 4: Known Skills State ---
  const [skills, setSkills] = useState([]);
  const [isSavingSkills, setIsSavingSkills] = useState(false);
  const [errorSkills, setErrorSkills] = useState(null);

  // --- Section 5: Learning Goals State ---
  const [learningGoals, setLearningGoals] = useState([]);
  const [isSavingGoals, setIsSavingGoals] = useState(false);
  const [errorGoals, setErrorGoals] = useState(null);

  const initializedProfile = useRef(null);
  useEffect(() => {
    if (profileUser && initializedProfile.current !== profileUser.id) {
      initializedProfile.current = profileUser.id;
      setFullName(profileUser.fullName || '');
      setBio(profileUser.bio || '');
      setWeeklyHours(profileUser.weeklyHours != null ? String(profileUser.weeklyHours) : '');
      setCollegeId(profileUser.college?.id ? String(profileUser.college.id) : '');
      setLinks(profileUser.links || []);
      setSelectedInterestIds((profileUser.interests || []).map((i) => i.id));
      setSkills(profileUser.skills || []);
      setLearningGoals(profileUser.learningGoals || []);
    }
  }, [profileUser]);

  if (isProfileLoading) {
    return (
      <PageState title="Edit profile">
        <Spinner size="lg" />
      </PageState>
    );
  }

  if (profileError) {
    return (
      <PageState title="Edit profile">
        <ErrorBanner error={profileError} onRetry={() => refetch()} />
      </PageState>
    );
  }

  if (!profileUser) return <EmptyState heading="h1" title="Profile unavailable" actionLabel="Retry" onAction={refetch} />;

  // --- Handlers for independent saving ---

  // Section 1: Basic Info
  const handleSaveBasic = async (e) => {
    e.preventDefault();
    if (isSavingBasic) return;
    setIsSavingBasic(true);
    setErrorBasic(null);
    setBasicFieldErrors({});

    try {
      const payload = {
        fullName: fullName.trim(),
        bio: bio.trim() || null,
        weeklyHours: weeklyHours ? Number(weeklyHours) : null,
        collegeId: collegeId ? Number(collegeId) : null,
      };

      await updateProfile(payload);
      queryClient.invalidateQueries({ queryKey: ['user', userId] });
      notifySuccess('Basic information saved successfully');
    } catch (err) {
      setErrorBasic(err.message || 'Failed to update basic information.');
      setBasicFieldErrors(fieldErrorsFromApiError(err));
    } finally {
      setIsSavingBasic(false);
    }
  };

  // Section 2: Links
  const handleAddLink = () => {
    if (links.length >= 4) return;
    const nextType = LINK_TYPES.find(({ value }) => !links.some((link) => link.type === value));
    if (nextType) setLinks([...links, { type: nextType.value, url: '' }]);
  };

  const handleLinkChange = (index, field, val) => {
    const updated = links.map((item, idx) => (idx === index ? { ...item, [field]: val } : item));
    setLinks(updated);
  };

  const handleRemoveLink = (index) => {
    setLinkFieldErrors({});
    setLinks(links.filter((_, idx) => idx !== index));
  };

  const handleSaveLinks = async (e) => {
    e.preventDefault();
    if (isSavingLinks) return;
    setErrorLinks(null);
    const submittedLinks = links.map(({ type, url }) => ({ type, url: url.trim() }));
    const validationErrors = {};
    const usedTypes = new Set();
    submittedLinks.forEach(({ type, url }, index) => {
      if (!url.startsWith('https://') || !URL.canParse(url)) {
        validationErrors[`links.${index}.url`] = 'Enter a valid HTTPS link.';
      }
      if (usedTypes.has(type)) {
        validationErrors[`links.${index}.type`] = 'Choose a different link type.';
      }
      usedTypes.add(type);
    });
    setLinkFieldErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsSavingLinks(true);
    try {
      await updateProfile({ links: submittedLinks });
      queryClient.invalidateQueries({ queryKey: ['user', userId] });
      notifySuccess('Profile links saved successfully');
    } catch (err) {
      const fieldErrors = fieldErrorsFromApiError(err);
      setLinkFieldErrors(fieldErrors);
      if (!Object.keys(fieldErrors).some((key) => /^links\.\d+\.(type|url)$/.test(key))) {
        setErrorLinks(err.message || 'Failed to update links.');
      }
    } finally {
      setIsSavingLinks(false);
    }
  };

  // Section 3: Interests
  const handleToggleInterest = (id) => {
    if (selectedInterestIds.includes(id)) {
      setSelectedInterestIds(selectedInterestIds.filter((item) => item !== id));
    } else {
      if (selectedInterestIds.length >= 10) return;
      setSelectedInterestIds([...selectedInterestIds, id]);
    }
  };

  const handleSaveInterests = async (e) => {
    e.preventDefault();
    if (isSavingInterests) return;
    setIsSavingInterests(true);
    setErrorInterests(null);

    try {
      await updateProfile({ interestIds: selectedInterestIds });
      queryClient.invalidateQueries({ queryKey: ['user', userId] });
      notifySuccess('Interests saved successfully');
    } catch (err) {
      setErrorInterests(err.message || 'Failed to update interests.');
    } finally {
      setIsSavingInterests(false);
    }
  };

  // Section 4: Known Skills
  const handleSaveSkills = async (e) => {
    e.preventDefault();
    if (isSavingSkills) return;
    setIsSavingSkills(true);
    setErrorSkills(null);

    try {
      const formatted = skills.map((item) => ({
        skillId: item.skill?.id || item.skillId || item.id,
        level: item.level || 'INTERMEDIATE',
      }));

      await updateSkills(formatted);
      queryClient.invalidateQueries({ queryKey: ['user', userId] });
      notifySuccess('Known skills saved successfully');
    } catch (err) {
      setErrorSkills(err.message || 'Failed to update skills.');
    } finally {
      setIsSavingSkills(false);
    }
  };

  // Section 5: Learning Goals
  const handleSaveGoals = async (e) => {
    e.preventDefault();
    if (isSavingGoals) return;
    setIsSavingGoals(true);
    setErrorGoals(null);

    try {
      const skillIds = learningGoals.map((item) => item.id || item.skillId || item);
      await updateLearningGoals(skillIds);
      queryClient.invalidateQueries({ queryKey: ['user', userId] });
      notifySuccess('Learning goals saved successfully');
    } catch (err) {
      setErrorGoals(err.message || 'Failed to update learning goals.');
    } finally {
      setIsSavingGoals(false);
    }
  };

  // Calculate excluded ids to prevent mutual overlap
  const knownSkillIds = skills.map((s) => s.skill?.id || s.skillId || s.id).filter(Boolean);
  const learningGoalIds = learningGoals.map((g) => g.id || g.skillId || g).filter(Boolean);

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <PageHeader
        title="Edit Profile"
        description="Update your profile one section at a time. Save each section when you’re ready."
        icon="profile"
        action={<Button to={`/users/${userId}`} variant="secondary">View Public Profile <span aria-hidden="true">&nbsp;&rarr;</span></Button>}
      />

      <nav aria-label="Profile sections" className="profile-section-links">
        <a href="#profile-basics">Basic information</a>
        <a href="#profile-links">Links</a>
        <a href="#profile-interests">Interests</a>
        <a href="#profile-skills">Known skills</a>
        <a href="#profile-goals">Learning goals</a>
      </nav>

      {/* SECTION 1: Basic Information */}
      <Card id="profile-basics" className="profile-section">
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
          <CardDescription>Update your public display name, college, and availability.</CardDescription>
        </CardHeader>
        <form onSubmit={handleSaveBasic}>
          <fieldset disabled={isSavingBasic} className="min-w-0">
            <CardContent className="space-y-4">
              {errorBasic && <ErrorBanner error={errorBasic} onRetry={retrySave} />}
              {lookupsError && <ErrorBanner error={lookupsError} onRetry={() => refetchLookups()} />}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="fullName"
                  name="fullName"
                  label="Full Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  maxLength={80}
                  placeholder="Your full name"
                  error={basicFieldErrors.fullName}
                />

                <div className="w-full space-y-1">
                  <label htmlFor="collegeId" className="block text-sm font-medium text-slate-700">
                    College / University
                  </label>
                  <select
                    id="collegeId"
                    aria-invalid={Boolean(basicFieldErrors.collegeId)}
                    aria-describedby={basicFieldErrors.collegeId ? 'college-error' : undefined}
                    disabled={lookupsLoading || Boolean(lookupsError)}
                    value={collegeId}
                    onChange={(e) => setCollegeId(e.target.value)}
                    className="block w-full rounded-lg border border-control-line bg-white px-3 py-2 text-sm text-slate-900 shadow-2xs focus:border-indigo-500 focus-visible:outline-2 focus-visible:outline-indigo-600 focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">{lookupsLoading ? 'Loading colleges…' : lookups?.colleges?.length ? 'Select your college…' : 'No colleges available'}</option>
                    {lookups?.colleges?.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {basicFieldErrors.collegeId && <p id="college-error" role="alert" className="text-xs font-medium text-red-700">{basicFieldErrors.collegeId}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="weeklyHours"
                  name="weeklyHours"
                  type="number"
                  min={1}
                  max={80}
                  label="Weekly Hours Available"
                  hint="How many hours per week can you dedicate to projects or exchanges?"
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(e.target.value)}
                  placeholder="e.g. 15"
                  error={basicFieldErrors.weeklyHours}
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label htmlFor="bio" className="block text-sm font-medium text-slate-700">
                    Bio / About
                  </label>
                  <span className="text-2xs text-slate-700">{bio.length} / 500</span>
                </div>
                <textarea
                  id="bio"
                  rows={3}
                  maxLength={500}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  aria-invalid={Boolean(basicFieldErrors.bio)}
                  aria-describedby={basicFieldErrors.bio ? 'bio-error' : undefined}
                  placeholder="Tell peers about your background, interests, and what you love building..."
                  className="block w-full rounded-lg border border-control-line p-3 text-sm text-slate-900 shadow-2xs focus:border-indigo-500 focus-visible:outline-2 focus-visible:outline-indigo-600 focus:ring-1 focus:ring-indigo-500"
                />
                {basicFieldErrors.bio && <p id="bio-error" role="alert" className="text-xs font-medium text-red-700">{basicFieldErrors.bio}</p>}
              </div>
            </CardContent>
            <CardFooter>
              <div className="ml-auto">
                <Button type="submit" variant="primary" size="md" loading={isSavingBasic}>
                  Save Basic Info
                </Button>
              </div>
            </CardFooter>
          </fieldset>
        </form>
      </Card>

      {/* SECTION 2: Social & Portfolio Links */}
      <Card id="profile-links" className="profile-section">
        <CardHeader>
          <CardTitle>Links</CardTitle>
          <CardDescription>Add links to your GitHub profile, LinkedIn, personal website, or portfolio (up to 4).</CardDescription>
        </CardHeader>
        <form onSubmit={handleSaveLinks} noValidate>
          <fieldset disabled={isSavingLinks} className="min-w-0">
            <CardContent className="space-y-4">
              {errorLinks && <ErrorBanner error={errorLinks} onRetry={retrySave} />}

              {links.length === 0 ? (
                <p className="text-xs text-slate-700 italic">No external links added yet.</p>
              ) : (
                <ul role="list" className="space-y-3">
                  {links.map((link, idx) => (
                    <li key={idx} className="flex flex-col gap-3 sm:flex-row sm:items-start">
                      <div className="sm:w-36 sm:shrink-0">
                        <Select label="Link platform type" value={link.type} error={linkFieldErrors[`links.${idx}.type`]} onChange={(event) => handleLinkChange(idx, 'type', event.target.value)}>
                          {LINK_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                        </Select>
                      </div>
                      <Input label="Link URL" type="url" placeholder="https://..." value={link.url} error={linkFieldErrors[`links.${idx}.url`]} onChange={(event) => handleLinkChange(idx, 'url', event.target.value)} required />
                      <button type="button" onClick={() => handleRemoveLink(idx)} className="shrink-0 self-start rounded p-2 text-sm font-semibold text-slate-700 hover:text-red-700 sm:mt-6" aria-label={`Remove link ${idx + 1}`}>
                        <span aria-hidden="true">✕</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {links.length < 4 && (
                <Button type="button" variant="secondary" size="sm" onClick={handleAddLink}>
                  + Add Link
                </Button>
              )}
            </CardContent>
            <CardFooter>
              <div className="ml-auto">
                <Button type="submit" variant="primary" size="md" loading={isSavingLinks}>
                  Save Links
                </Button>
              </div>
            </CardFooter>
          </fieldset>
        </form>
      </Card>

      {/* SECTION 3: Interests */}
      <Card id="profile-interests" className="profile-section">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Interests</CardTitle>
            <span className="text-xs text-slate-700">{selectedInterestIds.length} / 10 selected</span>
          </div>
          <CardDescription>Select topic areas and technologies you are excited about.</CardDescription>
          {lookupsError && <p className="text-sm text-slate-700">Interests are unavailable. Retry loading profile options above.</p>}
        </CardHeader>
        <form onSubmit={handleSaveInterests}>
          <fieldset disabled={isSavingInterests} className="min-w-0">
            <CardContent>
              {errorInterests && <ErrorBanner error={errorInterests} onRetry={retrySave} className="mb-4" />}

              {lookupsLoading && <p role="status" className="text-sm text-slate-700">Loading interests…</p>}
              {lookups && !lookups.interests?.length && <p className="text-sm text-slate-700">No interests are available.</p>}
              <ul role="list" className="flex flex-wrap gap-2">
                {lookups?.interests?.map((interest) => {
                  const isSelected = selectedInterestIds.includes(interest.id);
                  return (
                    <li key={interest.id}><button
                      aria-pressed={isSelected}
                      type="button"
                      onClick={() => handleToggleInterest(interest.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-semibold'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {interest.name} {isSelected && <span aria-hidden="true">✓</span>}
                    </button></li>
                  );
                })}
              </ul>
            </CardContent>
            <CardFooter>
              <div className="ml-auto">
                <Button type="submit" variant="primary" size="md" loading={isSavingInterests} disabled={!lookups?.interests?.length}>
                  Save Interests
                </Button>
              </div>
            </CardFooter>
          </fieldset>
        </form>
      </Card>

      {/* SECTION 4: Known Skills */}
      <Card id="profile-skills" className="profile-section">
        <CardHeader>
          <CardTitle>Known Skills & Proficiency</CardTitle>
          <CardDescription>
            Add skills you are proficient in and can teach or contribute to projects (up to 30).
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSaveSkills}>
          <fieldset disabled={isSavingSkills} className="min-w-0">
            <CardContent>
              {errorSkills && <ErrorBanner error={errorSkills} onRetry={retrySave} className="mb-4" />}

              <SkillPicker
                label="Select and add skills with proficiency level"
                value={skills}
                onChange={setSkills}
                withLevel={true}
                excludedSkillIds={learningGoalIds}
                maxItems={30}
              />
            </CardContent>
            <CardFooter>
              <div className="ml-auto">
                <Button type="submit" variant="primary" size="md" loading={isSavingSkills}>
                  Save Skills
                </Button>
              </div>
            </CardFooter>
          </fieldset>
        </form>
      </Card>

      {/* SECTION 5: Learning Goals */}
      <Card id="profile-goals" className="profile-section">
        <CardHeader>
          <CardTitle>Learning Goals</CardTitle>
          <CardDescription>
            Skills you want to learn through peer exchanges or upcoming collaborations (up to 15).
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSaveGoals}>
          <fieldset disabled={isSavingGoals} className="min-w-0">
            <CardContent>
              {errorGoals && <ErrorBanner error={errorGoals} onRetry={retrySave} className="mb-4" />}

              <SkillPicker
                label="Select skills you want to learn"
                value={learningGoals}
                onChange={setLearningGoals}
                withLevel={false}
                excludedSkillIds={knownSkillIds}
                maxItems={15}
              />
            </CardContent>
            <CardFooter>
              <div className="ml-auto">
                <Button type="submit" variant="primary" size="md" loading={isSavingGoals}>
                  Save Learning Goals
                </Button>
              </div>
            </CardFooter>
          </fieldset>
        </form>
      </Card>
    </div>
  );
}
