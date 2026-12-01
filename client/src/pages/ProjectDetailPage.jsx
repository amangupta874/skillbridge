import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getProject, updateProject } from '../api/projects.js';
import { applyToProject, updateApplicationStatus } from '../api/applications.js';
import Avatar from '../components/Avatar.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Badge from '../components/Badge.jsx';
import Button from '../components/Button.jsx';
import Card from '../components/Card.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Modal from '../components/Modal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import SkillBadge from '../components/SkillBadge.jsx';
import Textarea from '../components/Textarea.jsx';
import Spinner from '../components/Spinner.jsx';
import { useToast } from '../components/Toast.jsx';
import { formatLabel } from '../utils/labels.js';
import { projectStatusTransitions } from '../utils/projectStatus.js';
import { applicationSchema } from '../schemas/application.schema.js';
import { fieldErrorsFromApiError } from '../api/client.js';
import PageState from '../components/PageState.jsx';
import usePageTitle from '../utils/usePageTitle.js';

export default function ProjectDetailPage() {
  usePageTitle('Project details');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [pendingStatus, setPendingStatus] = useState(null);
  const [showApplyDialog, setShowApplyDialog] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const { id } = useParams();
  const {
    register: registerApplication,
    handleSubmit: handleApplicationSubmit,
    setError: setApplicationError,
    reset: resetApplication,
    formState: { errors: applicationErrors },
  } = useForm({ resolver: zodResolver(applicationSchema), defaultValues: { message: '' } });
  const { data: project, isLoading, error, refetch } = useQuery({
    queryKey: ['project', id],
    queryFn: () => getProject(id),
    enabled: Boolean(id),
  });
  const changeStatus = useMutation({
    mutationFn: (status) => updateProject(id, { status }),
    onSuccess: async (updatedProject) => {
      setPendingStatus(null);
      toast.success(`Project status changed to ${formatLabel(updatedProject.status)}.`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['project', id] }),
        queryClient.invalidateQueries({ queryKey: ['projects'] }),
      ]);
    },
    onError: (statusError) => {
      toast.error(statusError.message);
    },
  });
  const [applyError, setApplyError] = useState(null);
  const sendApplication = useMutation({
    mutationFn: (message) => applyToProject(id, message),
    onSuccess: async () => {
      setShowApplyDialog(false);
      resetApplication();
      toast.success('Your application was sent.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['project', id] }),
        queryClient.invalidateQueries({ queryKey: ['applications'] }),
      ]);
    },
    onError: (applicationError) => {
      const fieldErrors = fieldErrorsFromApiError(applicationError);
      if (fieldErrors.message) setApplicationError('message', { type: 'server', message: fieldErrors.message });
      else setApplyError(applicationError);
    },
  });
  const withdrawApplication = useMutation({
    mutationFn: () => updateApplicationStatus(project.myApplication.id, 'WITHDRAWN'),
    onSuccess: async () => {
      setConfirmWithdraw(false);
      toast.success('Your application was withdrawn.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['project', id] }),
        queryClient.invalidateQueries({ queryKey: ['applications'] }),
      ]);
    },
    onError: (withdrawError) => {
      toast.error(withdrawError.message);
    },
  });

  if (isLoading) {
    return <PageState title="Project details"><Spinner size="lg" /></PageState>;
  }
  if (error?.status === 404) {
    return <EmptyState heading="h1" title="Project not found" description="This project may have been removed or is not available to you." actionLabel="Browse projects" onAction={() => navigate('/projects')} />;
  }
  if (error) return <PageState title="Project details"><ErrorBanner error={error} onRetry={() => refetch()} /></PageState>;
  if (!project) {
    return <EmptyState heading="h1" title="Project not found" description="This project may have been removed or is not available to you." actionLabel="Browse projects" onAction={() => navigate('/projects')} />;
  }

  const submitApplication = handleApplicationSubmit(({ message }) => {
    if (sendApplication.isPending) return;
    setApplyError(null);
    sendApplication.mutate(message);
  });

  const seatsUsedPercent = Math.min(100, Math.round((project.seatsTaken / project.maxTeamSize) * 100));

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        title={project.title}
        description={project.category.name}
        icon="folder"
        back={<Link to="/projects" className="text-link"><span aria-hidden="true">←</span> Back to projects</Link>}
        action={project.myRole === 'OWNER' && <Button to={`/projects/${project.id}/edit`} variant="secondary">Edit</Button>}
      />
      <div className="project-detail-grid">
        <div className="project-detail-stack">
          <Card as="section" className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <Badge variant={project.status}>{formatLabel(project.status)}</Badge>
              <Badge variant={project.difficulty}>{formatLabel(project.difficulty)}</Badge>
            </div>
            <div>
              <h2 className="text-lg font-bold">About this project</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">{project.description}</p>
            </div>
            <div className="border-t border-line pt-5">
              <h2 className="text-base font-bold">Required skills</h2>
              {project.skills.length ? (
                <ul role="list" className="mt-2 flex flex-wrap gap-2">
                  {project.skills.map((skill) => <li key={skill.id}><SkillBadge skill={skill} level={skill.minLevel} /></li>)}
                </ul>
              ) : <p className="mt-2 text-sm text-slate-700">No required skills listed.</p>}
            </div>
          </Card>
          {(project.hoursPerWeek != null || project.deadline || project.githubUrl || project.demoUrl) && (
            <Card as="section">
              <h2 className="text-lg font-bold">Project details</h2>
              <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                {project.hoursPerWeek != null && <div><dt className="font-semibold">Time needed</dt><dd className="mt-1 text-slate-700">{project.hoursPerWeek} hours per week</dd></div>}
                {project.deadline && <div><dt className="font-semibold">Deadline</dt><dd className="mt-1 text-slate-700">{new Date(project.deadline).toLocaleDateString()}</dd></div>}
                {project.githubUrl && <div><dt className="font-semibold">GitHub</dt><dd className="mt-1"><a className="text-indigo-700 underline" href={project.githubUrl} target="_blank" rel="noreferrer">{project.githubUrl}</a></dd></div>}
                {project.demoUrl && <div><dt className="font-semibold">Demo</dt><dd className="mt-1"><a className="text-indigo-700 underline" href={project.demoUrl} target="_blank" rel="noreferrer">{project.demoUrl}</a></dd></div>}
              </dl>
            </Card>
          )}
        </div>
        <div className="project-detail-stack">
          <Card as="section" className="space-y-4">
            <div>
              <h2 className="text-lg font-bold">Team seats</h2>
              <p className="mt-1 text-sm text-slate-700">{project.seatsTaken} of {project.maxTeamSize} filled · {project.seatsLeft} left</p>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Team seats filled" aria-valuemin="0" aria-valuemax={project.maxTeamSize} aria-valuenow={project.seatsTaken}>
                <div className="h-full rounded-full bg-indigo-600" style={{ width: `${seatsUsedPercent}%` }} />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
              {project.myRole === 'OWNER' ? (
                <>
                  <Button to={`/projects/${project.id}/matches`}>Find teammates</Button>
                  <Button to={`/projects/${project.id}/applications`} variant="secondary">View applications</Button>
                </>
              ) : project.myApplication?.status === 'PENDING' ? (
                <Button variant="secondary" aria-haspopup="dialog" onClick={() => { withdrawApplication.reset(); setConfirmWithdraw(true); }}>Withdraw application</Button>
              ) : ['ACCEPTED', 'REJECTED'].includes(project.myApplication?.status) ? (
                <Badge variant={project.myApplication.status}>{formatLabel(project.myApplication.status)}</Badge>
              ) : project.status === 'OPEN' && !project.isFull ? (
                <Button aria-haspopup="dialog" onClick={() => { setApplyError(null); setShowApplyDialog(true); }}>Apply</Button>
              ) : (
                <p className="text-sm text-slate-700">{project.isFull ? 'This project is full.' : 'This project is not accepting applications.'}</p>
              )}
            </div>
          </Card>
          <Card as="section" className="space-y-4">
            <div>
              <h2 className="text-base font-bold">Project owner</h2>
              <p className="mt-2 flex items-center gap-2 text-sm text-slate-700">
                <Avatar name={project.owner.fullName} />{project.owner.fullName}
              </p>
            </div>
            <div className="border-t border-line pt-4">
              <h2 className="text-base font-bold">Team members</h2>
              {project.members.length ? (
                <ul role="list" className="mt-2 space-y-2">{project.members.map((member) => <li key={member.id} className="flex items-center gap-2 text-sm text-slate-700"><Avatar name={member.fullName} />{member.fullName}</li>)}</ul>
              ) : <p className="mt-2 text-sm text-slate-700">No members have joined yet.</p>}
            </div>
          </Card>
          {project.myRole === 'OWNER' && projectStatusTransitions[project.status].length > 0 && (
            <Card as="section">
              <h2 className="text-base font-bold">Project status</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {projectStatusTransitions[project.status].map((status) => (
                  <Button key={status} variant="secondary" size="sm" disabled={changeStatus.isPending} aria-haspopup="dialog" onClick={() => { changeStatus.reset(); setPendingStatus(status); }}>
                    {formatLabel(status)}
                  </Button>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={Boolean(pendingStatus)}
        title={`Change project status to ${formatLabel(pendingStatus || '')}?`}
        message={pendingStatus === 'ARCHIVED' ? 'Archived projects can no longer be edited.' : `This will move the project to ${formatLabel(pendingStatus || '')}.`}
        confirmLabel={`Set to ${formatLabel(pendingStatus || '')}`}
        danger={pendingStatus === 'ARCHIVED'}
        loading={changeStatus.isPending}
        error={changeStatus.error}
        onCancel={() => { setPendingStatus(null); changeStatus.reset(); }}
        onConfirm={() => changeStatus.mutate(pendingStatus)}
      />
      <Modal open={showApplyDialog} title="Apply to this project" closeDisabled={sendApplication.isPending} onClose={() => setShowApplyDialog(false)}>
        <form className="space-y-4" onSubmit={submitApplication} noValidate>
          <Textarea
            label="Message to the project owner"
            name="message"
            required
            rows={5}
            minLength={10}
            maxLength={500}
            hint="Tell the owner how you can help (10 to 500 characters)."
            error={applicationErrors.message?.message}
            {...registerApplication('message')}
          />
          <ErrorBanner error={applyError} onRetry={submitApplication} />
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="secondary" disabled={sendApplication.isPending} onClick={() => setShowApplyDialog(false)}>Cancel</Button>
            <Button type="submit" loading={sendApplication.isPending}>Send application</Button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={confirmWithdraw}
        title="Withdraw your application?"
        message="The project owner will no longer see your application as pending. You can apply again later."
        confirmLabel="Withdraw application"
        danger
        loading={withdrawApplication.isPending}
        error={withdrawApplication.error}
        onCancel={() => { setConfirmWithdraw(false); withdrawApplication.reset(); }}
        onConfirm={() => withdrawApplication.mutate()}
      />
    </div>
  );
}
