import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { GroupCalendar, MaterialIcon, ModalWrapper, PwaBar } from './SharedUI';

function ProgressRing({ percent }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, percent)) / 100) * c;
  return (
    <div className="relative h-12 w-12 flex items-center justify-center shrink-0">
      <svg className="h-12 w-12 -rotate-90" viewBox="0 0 48 48">
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="4.5"
        />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke="#0B193C"
          strokeWidth="4.5"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-[11px] font-bold font-mono tabular-nums text-primary">
        {percent}%
      </span>
    </div>
  );
}

function GroupSwitcherChip({
  groups,
  myGroupIds = [],
  activeGroup,
  onSelectGroup,
  onSelectAllTeams,
  onAllGroups,
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-accent-cyan-soft text-primary border border-brand-sky/40 text-xs font-semibold hover:bg-brand-sky/20 transition"
      >
        <MaterialIcon name={activeGroup?.icon || 'layers'} className="text-[15px]" />
        <span>{activeGroup?.name || 'All Teams'}</span>
        <MaterialIcon name="expand_more" className="text-[16px]" />
      </button>
      {open && (
        <div
          className="absolute left-0 mt-1.5 w-64 rounded-xl bg-surface-bright border border-outline-variant shadow-lg py-1.5 z-30 max-h-80 overflow-y-auto"
          onMouseLeave={() => setOpen(false)}
        >
          <button
            type="button"
            onClick={() => {
              onSelectAllTeams();
              setOpen(false);
            }}
            className={`w-full text-left px-3.5 py-2 text-xs font-semibold flex items-center justify-between hover:bg-surface-container-low ${
              !activeGroup ? 'text-primary bg-accent-cyan-soft/50' : 'text-on-surface'
            }`}
          >
            <span className="truncate">All Teams (My Team + Study)</span>
            {!activeGroup && (
              <MaterialIcon name="check" className="text-[15px] text-primary" />
            )}
          </button>
          <div className="my-1 border-t border-outline-variant" />
          {groups.map((g) => {
            const isMine = myGroupIds.includes(g.id);
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  onSelectGroup(g.id);
                  setOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2 text-xs font-semibold flex items-center justify-between gap-2 hover:bg-surface-container-low ${
                  g.id === activeGroup?.id ? 'text-primary bg-accent-cyan-soft/50' : 'text-on-surface'
                }`}
              >
                <span className="truncate">{g.name}</span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      isMine
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container-low text-on-surface-variant'
                    }`}
                  >
                    {isMine ? 'My Team' : 'Study'}
                  </span>
                  {g.id === activeGroup?.id && (
                    <MaterialIcon name="check" className="text-[15px] text-primary" />
                  )}
                </span>
              </button>
            );
          })}
          <div className="my-1 border-t border-outline-variant" />
          <button
            type="button"
            onClick={() => {
              onAllGroups();
              setOpen(false);
            }}
            className="w-full text-left px-3.5 py-2 text-xs font-semibold text-on-surface-variant hover:bg-surface-container-low flex items-center gap-1.5"
          >
            <MaterialIcon name="grid_view" className="text-[15px]" />
            All groups overview
          </button>
        </div>
      )}
    </div>
  );
}

export default function StudentModule() {
  const {
    data,
    currentStudent,
    studentGroups,
    activeGroupId,
    activeGroup,
    studentPage,
    setStudentPage,
    studentHubTab,
    setStudentHubTab,
    redirectNotice,
    setRedirectNotice,
    selectGroup,
    clearGroupToOverview,
    markAllNotificationsRead,
    submitTaskEvidence,
    publishBuild,
    deleteBuild,
    rsvpMeetup,
    submitTalkRequest,
    toggleTalkVote,
    rateCompletedTalk,
    submitWikiProposal,
    signOut,
    showToast,
    isOnline,
    canInstall,
    promptInstall,
  } = useApp();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  // My Tasks state
  const [expandedSection, setExpandedSection] = useState(null); // 'tasks' | 'my-builds' | 'team-builds' | null
  const [taskFilter, setTaskFilter] = useState('All'); // 'All' | 'New Task' | 'Completed'
  const [selectedTask, setSelectedTask] = useState(null);
  const [showcaseOpen, setShowcaseOpen] = useState(false);

  // Task submission form
  const [evLink, setEvLink] = useState('');
  const [evNotes, setEvNotes] = useState('');
  const [evImages, setEvImages] = useState([]);

  // Showcase form
  const [buildTitle, setBuildTitle] = useState('');
  const [buildLink, setBuildLink] = useState('');
  const [buildTech, setBuildTech] = useState('');

  // Group Hub states
  const [goingExpandedId, setGoingExpandedId] = useState(null);
  const [talkTopic, setTalkTopic] = useState('');
  const [talkSpeaker, setTalkSpeaker] = useState('');
  const [talkReason, setTalkReason] = useState('');
  const [ratingDrafts, setRatingDrafts] = useState({});
  const [wikiSummary, setWikiSummary] = useState('');
  const [wikiContent, setWikiContent] = useState('');

  const unreadCount = data.notifications.filter((n) => !n.read).length;

  const activeTeamIds = useMemo(
    () => studentGroups.map((g) => g.id),
    [studentGroups]
  );

  const teamNameById = useMemo(() => {
    const map = {};
    studentGroups.forEach((g) => {
      map[g.id] = g.name;
    });
    return map;
  }, [studentGroups]);

  // Derived data across all teams (or filtered if a single team chip is chosen)
  const groupTasks = useMemo(() => {
    return data.tasks
      .filter((t) =>
        activeGroupId ? t.groupId === activeGroupId : activeTeamIds.includes(t.groupId)
      )
      .map((task) => {
        const sub = data.submissions.find(
          (s) => s.taskId === task.id && s.studentId === currentStudent?.id
        );
        const isCompleted = sub?.status === 'Approved';
        return {
          ...task,
          teamName: teamNameById[task.groupId] || task.groupId,
          submission: sub || null,
          studentStatus: isCompleted ? 'Completed' : 'New Task',
        };
      })
      .sort((a, b) => {
        if (a.studentStatus !== b.studentStatus) {
          return a.studentStatus === 'New Task' ? -1 : 1;
        }
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [data.tasks, data.submissions, activeGroupId, activeTeamIds, teamNameById, currentStudent]);

  const filteredTasks = useMemo(() => {
    if (taskFilter === 'All') return groupTasks;
    return groupTasks.filter((t) => t.studentStatus === taskFilter);
  }, [groupTasks, taskFilter]);

  const myBuilds = useMemo(
    () =>
      data.builds.filter(
        (b) =>
          (activeGroupId ? b.groupId === activeGroupId : activeTeamIds.includes(b.groupId)) &&
          b.studentId === currentStudent?.id
      ),
    [data.builds, activeGroupId, activeTeamIds, currentStudent]
  );

  const teamBuilds = useMemo(
    () =>
      data.builds.filter(
        (b) =>
          (activeGroupId ? b.groupId === activeGroupId : activeTeamIds.includes(b.groupId)) &&
          b.studentId !== currentStudent?.id
      ),
    [data.builds, activeGroupId, activeTeamIds, currentStudent]
  );

  const groupJobs = useMemo(
    () =>
      data.jobs.filter((j) =>
        activeGroupId ? j.groupId === activeGroupId : activeTeamIds.includes(j.groupId)
      ),
    [data.jobs, activeGroupId, activeTeamIds]
  );

  const groupMeetups = useMemo(
    () =>
      data.meetups.filter((m) =>
        activeGroupId ? m.groupId === activeGroupId : activeTeamIds.includes(m.groupId)
      ),
    [data.meetups, activeGroupId, activeTeamIds]
  );

  const groupTalks = useMemo(
    () =>
      data.talks.filter((t) =>
        activeGroupId ? t.groupId === activeGroupId : activeTeamIds.includes(t.groupId)
      ),
    [data.talks, activeGroupId, activeTeamIds]
  );

  const activeTalkRequests = useMemo(
    () =>
      groupTalks
        .filter((t) => t.status !== 'Completed')
        .sort((a, b) => b.votes.length - a.votes.length),
    [groupTalks]
  );

  const completedTalks = useMemo(
    () => groupTalks.filter((t) => t.status === 'Completed'),
    [groupTalks]
  );

  const liveWiki = useMemo(() => {
    if (activeGroupId && data.wikis[activeGroupId]) {
      return data.wikis[activeGroupId];
    }
    const allWikiEntries = Object.values(data.wikis || {});
    if (!activeGroupId && allWikiEntries.length > 0) {
      const combined = allWikiEntries.flatMap((w) => w.guidelines || []);
      return {
        revision: 'all-teams',
        updatedBy: 'All Team Leads',
        updatedAt: allWikiEntries[0]?.updatedAt || '2026-12-12',
        guidelines:
          combined.length > 0
            ? combined
            : ['Keep evidence reproducible and cite your sources.'],
      };
    }
    return {
      revision: 'rev-1',
      updatedBy: activeGroup?.leadName || 'Team Leads',
      updatedAt: '2026-12-01',
      guidelines: ['Keep evidence reproducible and cite your sources.'],
    };
  }, [activeGroupId, activeGroup, data.wikis]);

  const groupWikiProposals = useMemo(
    () =>
      data.wikiProposals.filter((w) =>
        activeGroupId ? w.groupId === activeGroupId : activeTeamIds.includes(w.groupId)
      ),
    [data.wikiProposals, activeGroupId, activeTeamIds]
  );

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 5 - evImages.length);
    const items = await Promise.all(
      files.map(
        (file) =>
          new Promise((resolve) => {
            const sizeKb = Math.max(1, Math.round(file.size / 1024));
            if (file.size <= 450 * 1024) {
              const reader = new FileReader();
              reader.onload = () =>
                resolve({
                  name: file.name,
                  sizeKb,
                  previewUrl: typeof reader.result === 'string' ? reader.result : '',
                });
              reader.onerror = () =>
                resolve({ name: file.name, sizeKb, previewUrl: '' });
              reader.readAsDataURL(file);
            } else {
              resolve({
                name: file.name,
                sizeKb,
                previewUrl: '',
              });
            }
          })
      )
    );
    setEvImages((prev) => [...prev, ...items].slice(0, 5));
  };

  const openTaskModal = (task) => {
    setSelectedTask(task);
    setEvLink(task.submission?.link || '');
    setEvNotes(task.submission?.notes || '');
    setEvImages(task.submission?.images || []);
  };

  const handleSubmitEvidence = (e) => {
    e.preventDefault();
    if (!selectedTask) return;
    submitTaskEvidence({
      taskId: selectedTask.id,
      groupId: selectedTask.groupId,
      link: evLink,
      images: evImages,
      notes: evNotes,
    });
    setSelectedTask(null);
  };

  const handlePublishBuild = (e) => {
    e.preventDefault();
    if (!buildTitle.trim()) return;
    publishBuild({ title: buildTitle, link: buildLink, techStack: buildTech });
    setBuildTitle('');
    setBuildLink('');
    setBuildTech('');
    setShowcaseOpen(false);
  };

  const copyMeetingLink = (url) => {
    navigator.clipboard?.writeText(url).catch(() => {});
    showToast('Meeting link copied to clipboard.');
  };

  const navContent = (
    <div className="flex flex-col h-full bg-surface-bright border-r border-outline-variant">
      <div className="p-4 border-b border-outline-variant flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-9 rounded-xl bg-primary text-brand-sky flex items-center justify-center">
            <MaterialIcon name="track_changes" className="text-[20px]" />
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-sm text-on-surface">
                g2r2 folks
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-accent-cyan-soft text-primary">
                Student
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden p-1 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
          aria-label="Close navigation"
        >
          <MaterialIcon name="close" />
        </button>
      </div>

      <div className="p-3 flex-1 space-y-1.5">
        <div className="px-3 py-2 mb-2 rounded-lg bg-accent-cyan-soft/70 border border-brand-sky/30">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-tertiary block">
            Workspace Scope
          </span>
          <span className="text-xs font-semibold text-primary truncate block">
            {activeGroup ? activeGroup.name : 'All Teams Combined'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            clearGroupToOverview(false);
            setMobileNavOpen(false);
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
            studentPage === 'overview'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
          }`}
        >
          <MaterialIcon name="dashboard" className="text-[19px]" />
          Overview
        </button>

        <button
          type="button"
          onClick={() => {
            setStudentPage('tasks');
            setMobileNavOpen(false);
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
            studentPage === 'tasks'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
          }`}
        >
          <MaterialIcon name="task_alt" className="text-[19px]" />
          My Tasks
        </button>

        <button
          type="button"
          onClick={() => {
            setStudentPage('hub');
            setMobileNavOpen(false);
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
            studentPage === 'hub'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
          }`}
        >
          <MaterialIcon name="forum" className="text-[19px]" />
          Group Hub
        </button>
      </div>

      <div className="p-3 border-t border-outline-variant space-y-2.5">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <div className="h-9 w-9 rounded-full bg-primary-container text-white text-xs font-bold flex items-center justify-center shrink-0">
            {currentStudent?.initials}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-on-surface truncate">
              {currentStudent?.name}
            </p>
            <p className="text-[11px] text-on-surface-variant truncate">
              {currentStudent?.college}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={signOut}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-error hover:bg-error-container/50 transition"
        >
          <MaterialIcon name="logout" className="text-[16px]" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-primary/40 backdrop-blur-[1px]"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="w-64 h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {navContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Mobile / Status Bar */}
        <header className="sticky top-0 z-20 bg-surface/95 backdrop-blur border-b border-outline-variant px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-outline-variant bg-surface-bright text-on-surface"
              aria-label="Open menu"
            >
              <MaterialIcon name="menu" />
            </button>
            <span className="lg:hidden font-display font-bold text-sm text-primary">
              g2r2 folks
            </span>
          </div>
          <PwaBar isOnline={isOnline} canInstall={canInstall} onInstall={promptInstall} />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* SCREEN 2A: OVERVIEW (MY GROUPS) */}
          {studentPage === 'overview' && (
            <div className="space-y-6 animate-surface-enter">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
                    All Teams
                  </h1>
                  <p className="text-sm text-on-surface-variant mt-1">
                    Access tasks, builds, jobs, meetups, and talks across every team
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 relative">
                  <button
                    type="button"
                    onClick={() => selectGroup(null, 'tasks')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition"
                  >
                    <MaterialIcon name="layers" className="text-[17px]" />
                    Open All Teams Combined
                  </button>
                  {/* Notifications Bell */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setNotifOpen((o) => !o)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-bright border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container-low transition"
                    >
                      <MaterialIcon name="notifications" className="text-[18px]" />
                      <span className="hidden sm:inline">Notifications</span>
                      {unreadCount > 0 && (
                        <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-brand-orange text-white text-[11px] font-bold inline-flex items-center justify-center tabular-nums">
                          {unreadCount}
                        </span>
                      )}
                    </button>

                    {notifOpen && (
                      <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl bg-surface-bright border border-outline-variant shadow-xl p-4 z-30">
                        <div className="flex items-center justify-between pb-2.5 border-b border-outline-variant">
                          <span className="font-headline text-sm font-semibold text-on-surface">
                            Recent Updates
                          </span>
                          <button
                            type="button"
                            onClick={markAllNotificationsRead}
                            className="text-xs font-semibold text-primary hover:underline"
                          >
                            Mark all read
                          </button>
                        </div>
                        <div className="divide-y divide-outline-variant max-h-64 overflow-y-auto">
                          {data.notifications.length === 0 ? (
                            <p className="py-4 text-center text-xs text-on-surface-variant">
                              No notifications yet.
                            </p>
                          ) : (
                            data.notifications.map((n) => (
                              <div
                                key={n.id}
                                className={`py-2.5 flex gap-2.5 ${n.read ? 'opacity-65' : ''}`}
                              >
                                <span className="h-7 w-7 rounded-lg bg-accent-cyan-soft text-primary flex items-center justify-center shrink-0">
                                  <MaterialIcon name={n.icon} className="text-[16px]" />
                                </span>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold text-on-surface">
                                      {n.title}
                                    </span>
                                    <span className="text-[10px] text-outline">{n.time}</span>
                                  </div>
                                  <p className="text-xs text-on-surface-variant mt-0.5">
                                    {n.body}
                                  </p>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {redirectNotice && (
                <div className="rounded-xl border border-amber-300 bg-warning-container px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-on-warning-container">
                    <MaterialIcon name="info" className="text-[18px]" />
                    Pick a group to continue
                  </div>
                  <button
                    type="button"
                    onClick={() => setRedirectNotice(false)}
                    className="text-xs font-semibold text-on-warning-container underline"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {studentGroups.length === 0 ? (
                <div className="rounded-2xl bg-surface-bright border border-outline-variant p-10 text-center max-w-lg mx-auto my-8">
                  <div className="h-14 w-14 rounded-2xl bg-surface-container-low text-outline mx-auto flex items-center justify-center mb-4">
                    <MaterialIcon name="group_add" className="text-[30px]" />
                  </div>
                  <h2 className="font-headline text-lg font-bold text-on-surface">
                    You&apos;re not in any group yet
                  </h2>
                  <p className="text-sm text-on-surface-variant mt-2">
                    Ask your Team Lead or Admin for an invite link or group code to join a
                    cohort.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {studentGroups.map((group) => {
                    const memberCount = data.students.filter((s) =>
                      s.groupIds.includes(group.id)
                    ).length;
                    const nextMeetup = data.meetups
                      .filter((m) => m.groupId === group.id && m.status === 'Scheduled')
                      .sort((a, b) => a.date.localeCompare(b.date))[0];
                    const pendingTalks = data.talks.filter(
                      (t) => t.groupId === group.id && t.status === 'Pending'
                    ).length;

                    const isMyTeam = (currentStudent?.groupIds || []).includes(group.id);
                    return (
                      <button
                        key={group.id}
                        type="button"
                        onClick={() => selectGroup(group.id, 'tasks')}
                        className="text-left rounded-2xl bg-surface-bright border border-outline-variant p-5 shadow-subtle hover:border-primary/40 hover:shadow-md transition group flex flex-col justify-between gap-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <span className="h-11 w-11 rounded-xl bg-accent-cyan-soft text-primary flex items-center justify-center shrink-0">
                              <MaterialIcon name={group.icon} className="text-[22px]" />
                            </span>
                            <div>
                              <h2 className="font-headline text-lg font-bold text-on-surface group-hover:text-primary">
                                {group.name}
                              </h2>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-xs text-on-surface-variant tabular-nums">
                                  {memberCount} members
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                    isMyTeam
                                      ? 'bg-primary text-on-primary'
                                      : 'bg-surface-container-low text-on-surface-variant'
                                  }`}
                                >
                                  {isMyTeam ? 'My Team' : 'Other Team · Study'}
                                </span>
                              </div>
                            </div>
                          </div>
                          <ProgressRing percent={group.progress} />
                        </div>

                        <div className="pt-3 border-t border-outline-variant flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-on-surface-variant font-medium tabular-nums">
                            {nextMeetup
                              ? `Next meetup: Dec ${nextMeetup.date.slice(8)} · ${nextMeetup.time}`
                              : 'No upcoming meetups'}
                          </span>
                          <div className="flex items-center gap-2">
                            {pendingTalks > 0 ? (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-secondary-container text-on-secondary-container tabular-nums">
                                {pendingTalks} new talk requests
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-success-container text-on-success-container">
                                All caught up
                              </span>
                            )}
                            <span className="font-semibold text-primary group-hover:translate-x-0.5 transition">
                              Open →
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SCREEN 2B: TEAM WORKSPACE (MY TASKS) */}
          {studentPage === 'tasks' && (
            <div className="space-y-6 animate-surface-enter">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
                      My Tasks
                    </h1>
                    <GroupSwitcherChip
                      groups={studentGroups}
                      myGroupIds={currentStudent?.groupIds || []}
                      activeGroup={activeGroup}
                      onSelectGroup={(id) => selectGroup(id, 'tasks')}
                      onSelectAllTeams={() => selectGroup(null, 'tasks')}
                      onAllGroups={() => clearGroupToOverview(false)}
                    />
                  </div>
                  <p className="text-sm text-on-surface-variant">
                    Assigned tasks, evidence submissions, and team builds across {activeGroup ? activeGroup.name : 'all teams'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowcaseOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition shadow-subtle"
                >
                  <MaterialIcon name="rocket_launch" className="text-[18px]" />
                  Showcase
                </button>
              </div>

              {/* 3 Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedSection((s) => (s === 'tasks' ? null : 'tasks'))
                  }
                  className={`text-left rounded-2xl bg-surface-bright border p-5 shadow-subtle transition ${
                    expandedSection === 'tasks'
                      ? 'border-primary ring-2 ring-primary/15'
                      : 'border-outline-variant hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="h-10 w-10 rounded-xl bg-accent-cyan-soft text-primary flex items-center justify-center">
                      <MaterialIcon name="assignment" />
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-surface-container-low text-on-surface-variant tabular-nums">
                      {groupTasks.filter((t) => t.type === 'Task').length} Tasks ·{' '}
                      {groupTasks.filter((t) => t.type === 'Test').length} Test
                    </span>
                  </div>
                  <div className="mt-4">
                    <span className="font-mono text-2xl font-bold text-on-surface tabular-nums">
                      {groupTasks.length}
                    </span>
                    <h3 className="font-headline text-base font-semibold text-on-surface mt-0.5">
                      Assigned Tasks &amp; Tests
                    </h3>
                    <p className="text-xs text-on-surface-variant mt-1">
                      Lead-assigned briefs &amp; evidence
                    </p>
                  </div>
                  <div className="mt-3 text-xs font-semibold text-primary">
                    {expandedSection === 'tasks' ? 'Hide list ↑' : 'View list →'}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setExpandedSection((s) => (s === 'my-builds' ? null : 'my-builds'))
                  }
                  className={`text-left rounded-2xl bg-surface-bright border p-5 shadow-subtle transition ${
                    expandedSection === 'my-builds'
                      ? 'border-primary ring-2 ring-primary/15'
                      : 'border-outline-variant hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="h-10 w-10 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center">
                      <MaterialIcon name="rocket_launch" />
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-secondary-container text-on-secondary-container">
                      My Builds
                    </span>
                  </div>
                  <div className="mt-4">
                    <span className="font-mono text-2xl font-bold text-on-surface tabular-nums">
                      {myBuilds.length}
                    </span>
                    <h3 className="font-headline text-base font-semibold text-on-surface mt-0.5">
                      Your Recent Updates
                    </h3>
                    <p className="text-xs text-on-surface-variant mt-1">
                      Independent builds you showcased
                    </p>
                  </div>
                  <div className="mt-3 text-xs font-semibold text-primary">
                    {expandedSection === 'my-builds' ? 'Hide list ↑' : 'View list →'}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setExpandedSection((s) => (s === 'team-builds' ? null : 'team-builds'))
                  }
                  className={`text-left rounded-2xl bg-surface-bright border p-5 shadow-subtle transition ${
                    expandedSection === 'team-builds'
                      ? 'border-primary ring-2 ring-primary/15'
                      : 'border-outline-variant hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="h-10 w-10 rounded-xl bg-success-container text-on-success-container flex items-center justify-center">
                      <MaterialIcon name="groups" />
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-success-container text-on-success-container">
                      Teammates
                    </span>
                  </div>
                  <div className="mt-4">
                    <span className="font-mono text-2xl font-bold text-on-surface tabular-nums">
                      {teamBuilds.length}
                    </span>
                    <h3 className="font-headline text-base font-semibold text-on-surface mt-0.5">
                      Team Published Projects
                    </h3>
                    <p className="text-xs text-on-surface-variant mt-1">
                      Projects shared by your team
                    </p>
                  </div>
                  <div className="mt-3 text-xs font-semibold text-primary">
                    {expandedSection === 'team-builds' ? 'Hide list ↑' : 'View list →'}
                  </div>
                </button>
              </div>

              {/* Expanded Section: Assigned Tasks & Tests */}
              {expandedSection === 'tasks' && (
                <section className="rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-4 animate-surface-enter">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-headline text-lg font-bold text-on-surface">
                        Assigned Tasks &amp; Tests
                      </h2>
                      <div className="inline-flex rounded-lg bg-surface-container-low p-1 border border-outline-variant">
                        {['All', 'New Task', 'Completed'].map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setTaskFilter(f)}
                            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                              taskFilter === f
                                ? 'bg-primary text-on-primary'
                                : 'text-on-surface-variant hover:text-on-surface'
                            }`}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedSection(null)}
                      className="h-8 w-8 rounded-full bg-error-container text-on-error-container inline-flex items-center justify-center"
                      aria-label="Close list"
                    >
                      <MaterialIcon name="close" className="text-[17px]" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    {filteredTasks.map((task) => {
                      const isDone = task.studentStatus === 'Completed';
                      return (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => openTaskModal(task)}
                          className="w-full text-left rounded-xl border border-outline-variant bg-surface p-4 hover:border-primary/40 transition flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  (currentStudent?.groupIds || []).includes(task.groupId)
                                    ? 'bg-primary text-on-primary'
                                    : 'bg-surface-container-low text-on-surface-variant'
                                }`}
                              >
                                {task.teamName}{' '}
                                {(currentStudent?.groupIds || []).includes(task.groupId)
                                  ? '· My Team'
                                  : '· Study'}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  task.type === 'Test'
                                    ? 'bg-secondary-container text-on-secondary-container'
                                    : 'bg-accent-cyan-soft text-primary'
                                }`}
                              >
                                {task.type}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  isDone
                                    ? 'bg-success-container text-on-success-container'
                                    : 'bg-warning-container text-on-warning-container'
                                }`}
                              >
                                {task.studentStatus}
                              </span>
                              {task.submission?.status === 'Submitted' && (
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-surface-container text-primary">
                                  Evidence Submitted ({task.submission.version})
                                </span>
                              )}
                              {task.submission?.status === 'Needs changes' && (
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-error-container text-on-error-container">
                                  Needs changes
                                </span>
                              )}
                            </div>
                            <h3 className="font-headline text-sm font-bold text-on-surface">
                              {task.title}
                            </h3>
                            <div className="flex flex-wrap gap-1.5">
                              {task.linkedSkills.map((sk) => (
                                <span
                                  key={sk}
                                  className="px-2 py-0.5 rounded bg-surface-container-low text-[11px] text-on-surface-variant"
                                >
                                  {sk}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-xs font-mono text-on-surface-variant block tabular-nums">
                              Due {task.dueDate}
                            </span>
                            <span className="text-xs font-semibold text-primary mt-1 inline-block">
                              {isDone ? 'View details →' : 'Submit evidence →'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Expanded Section: Your Recent Updates */}
              {expandedSection === 'my-builds' && (
                <section className="rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3 animate-surface-enter">
                  <div className="flex items-center justify-between">
                    <h2 className="font-headline text-lg font-bold text-on-surface">
                      Your Recent Updates
                    </h2>
                    <button
                      type="button"
                      onClick={() => setExpandedSection(null)}
                      className="h-8 w-8 rounded-full bg-error-container text-on-error-container inline-flex items-center justify-center"
                      aria-label="Close list"
                    >
                      <MaterialIcon name="close" className="text-[17px]" />
                    </button>
                  </div>
                  {myBuilds.length === 0 ? (
                    <p className="text-sm text-on-surface-variant">
                      No builds showcased yet. Click &quot;Showcase&quot; to share your first build.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {myBuilds.map((b) => (
                        <div
                          key={b.id}
                          className="rounded-xl border border-outline-variant bg-surface p-4 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <h3 className="font-headline text-sm font-bold text-on-surface">
                              {b.title}
                            </h3>
                            <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                              {b.techStack} · {b.date}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            {b.link && (
                              <a
                                href={b.link}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs font-semibold text-primary hover:underline"
                              >
                                Link ↗
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => deleteBuild(b.id)}
                              className="text-xs font-semibold text-error hover:underline"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* Expanded Section: Team Published Projects */}
              {expandedSection === 'team-builds' && (
                <section className="rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3 animate-surface-enter">
                  <div className="flex items-center justify-between">
                    <h2 className="font-headline text-lg font-bold text-on-surface">
                      Team Published Projects
                    </h2>
                    <button
                      type="button"
                      onClick={() => setExpandedSection(null)}
                      className="h-8 w-8 rounded-full bg-error-container text-on-error-container inline-flex items-center justify-center"
                      aria-label="Close list"
                    >
                      <MaterialIcon name="close" className="text-[17px]" />
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {teamBuilds.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-xl border border-outline-variant bg-surface p-4 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                            <span className="font-semibold text-on-surface">
                              {b.studentName}
                            </span>
                            <span>·</span>
                            <span className="tabular-nums">{b.date}</span>
                          </div>
                          <h3 className="font-headline text-sm font-bold text-on-surface mt-0.5">
                            {b.title}
                          </h3>
                          <p className="text-xs text-on-surface-variant mt-0.5">
                            {b.techStack}
                          </p>
                        </div>
                        {b.link && (
                          <a
                            href={b.link}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-accent-cyan-soft text-primary text-xs font-semibold hover:bg-brand-sky/30"
                          >
                            View Build ↗
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Trending in your field (fed by Lead Jobs module) */}
              {groupJobs.length > 0 && (
                <section className="rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-headline text-base font-bold text-on-surface">
                        Trending in your field
                      </h2>
                      <p className="text-xs text-on-surface-variant">
                        Live roles curated by Team Leads in {activeGroup ? activeGroup.name : 'all teams'}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-accent-cyan-soft text-primary tabular-nums">
                      {groupJobs.length} roles
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {groupJobs.map((job) => (
                      <div
                        key={job.id}
                        className="rounded-xl border border-outline-variant bg-surface p-3.5 flex flex-col justify-between gap-2.5"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-secondary">
                              {job.company}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-surface-container-low text-on-surface-variant">
                              {job.type}
                            </span>
                          </div>
                          <h3 className="font-headline text-sm font-bold text-on-surface mt-1">
                            {job.title}
                          </h3>
                          <div className="flex flex-wrap gap-1 mt-2">
                            {job.skills.slice(0, 3).map((sk) => (
                              <span
                                key={sk}
                                className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-accent-cyan-soft text-primary"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>
                        <a
                          href={job.link}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          Apply link →
                        </a>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* SCREEN 2C: GROUP HUB */}
          {studentPage === 'hub' && (
            <div className="space-y-6 animate-surface-enter">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="font-headline text-2xl sm:text-3xl font-bold text-on-surface">
                      Group Hub
                    </h1>
                    <GroupSwitcherChip
                      groups={studentGroups}
                      myGroupIds={currentStudent?.groupIds || []}
                      activeGroup={activeGroup}
                      onSelectGroup={(id) => selectGroup(id, 'hub')}
                      onSelectAllTeams={() => selectGroup(null, 'hub')}
                      onAllGroups={() => clearGroupToOverview(false)}
                    />
                  </div>
                  <p className="text-sm text-on-surface-variant">
                    Meetups, RSVPs, attendance history &amp; talk requests across {activeGroup ? activeGroup.name : 'all teams'}
                  </p>
                </div>

                {/* 3 Tabs */}
                <div className="inline-flex rounded-xl bg-surface-container-low p-1 border border-outline-variant">
                  {[
                    { id: 'meetups', label: 'Meetups', icon: 'calendar_month' },
                    { id: 'talks', label: 'Talk Requests', icon: 'campaign' },
                    { id: 'wiki', label: 'Wiki', icon: 'menu_book' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStudentHubTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                        studentHubTab === tab.id
                          ? 'bg-primary text-on-primary shadow-sm'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      <MaterialIcon name={tab.icon} className="text-[16px]" />
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* TAB 1: MEETUPS */}
              {studentHubTab === 'meetups' && (
                <div className="space-y-6">
                  <GroupCalendar
                    meetups={groupMeetups}
                    talks={groupTalks}
                    onCopyLink={copyMeetingLink}
                  />

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Upcoming Meetups Cards */}
                    <div className="space-y-3">
                      <h2 className="font-headline text-base font-bold text-on-surface">
                        Upcoming Meetups
                      </h2>
                      {groupMeetups
                        .filter((m) => m.status === 'Scheduled')
                        .map((m) => {
                          const myRsvp = m.rsvps?.[currentStudent?.id] || '';
                          const goingIds = Object.entries(m.rsvps || {})
                            .filter(([, v]) => v === 'Going')
                            .map(([id]) => id);
                          const goingMembers = data.students.filter((s) =>
                            goingIds.includes(s.id)
                          );

                          return (
                            <div
                              key={m.id}
                              className="rounded-xl bg-surface-bright border border-outline-variant p-4 space-y-3 shadow-subtle"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-100 text-purple-800">
                                  {m.status}
                                </span>
                                <span className="text-xs font-mono text-on-surface-variant tabular-nums">
                                  {m.date} · {m.time}
                                </span>
                              </div>
                              <div>
                                <h3 className="font-headline text-base font-bold text-on-surface">
                                  {m.title}
                                </h3>
                                <p className="text-xs text-on-surface-variant mt-1">
                                  {m.description}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-on-surface-variant">
                                <span>{m.location}</span>
                                {m.meetingLink && (
                                  <button
                                    type="button"
                                    onClick={() => copyMeetingLink(m.meetingLink)}
                                    className="font-semibold text-primary hover:underline"
                                  >
                                    Copy meeting link
                                  </button>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant">
                                <div className="flex flex-wrap gap-1.5">
                                  {['Going', 'Maybe', 'Not going'].map((choice) => (
                                    <button
                                      key={choice}
                                      type="button"
                                      onClick={() => rsvpMeetup(m.id, choice)}
                                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                                        myRsvp === choice
                                          ? 'bg-primary text-on-primary border-primary'
                                          : 'bg-surface border-outline-variant text-on-surface-variant hover:text-on-surface'
                                      }`}
                                    >
                                      {choice}
                                    </button>
                                  ))}
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setGoingExpandedId((id) => (id === m.id ? null : m.id))
                                  }
                                  className="text-xs font-semibold text-primary hover:underline tabular-nums"
                                >
                                  {goingIds.length} going
                                </button>
                              </div>

                              {goingExpandedId === m.id && (
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  {goingMembers.map((mem) => (
                                    <span
                                      key={mem.id}
                                      className="px-2 py-0.5 rounded-full bg-surface-container-low text-[11px] font-medium text-on-surface"
                                    >
                                      {mem.name}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                    </div>

                    {/* Attendance History (Read-only) */}
                    <div className="space-y-3">
                      <h2 className="font-headline text-base font-bold text-on-surface">
                        Attendance History
                      </h2>
                      <div className="rounded-xl bg-surface-bright border border-outline-variant divide-y divide-outline-variant">
                        {groupMeetups.map((m) => {
                          const att = m.attendance?.[currentStudent?.id] || 'Not marked yet';
                          const pillClass =
                            att === 'Present'
                              ? 'bg-success-container text-on-success-container'
                              : att === 'Absent'
                              ? 'bg-error-container text-on-error-container'
                              : 'bg-surface-container-low text-on-surface-variant';
                          return (
                            <div
                              key={m.id}
                              className="p-3.5 flex items-center justify-between gap-3"
                            >
                              <div>
                                <p className="text-sm font-semibold text-on-surface">
                                  {m.title}
                                </p>
                                <p className="text-xs text-on-surface-variant font-mono tabular-nums">
                                  {m.date} · {m.time}
                                </p>
                              </div>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0 ${pillClass}`}
                              >
                                {att}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: TALK REQUESTS */}
              {studentHubTab === 'talks' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!talkTopic.trim() || !talkReason.trim()) return;
                      submitTalkRequest({
                        topic: talkTopic,
                        preferredSpeaker: talkSpeaker,
                        reason: talkReason,
                      });
                      setTalkTopic('');
                      setTalkSpeaker('');
                      setTalkReason('');
                    }}
                    className="lg:col-span-5 rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3.5 h-fit"
                  >
                    <h2 className="font-headline text-base font-bold text-on-surface">
                      Request a Talk
                    </h2>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface mb-1">
                        Topic
                      </label>
                      <input
                        type="text"
                        required
                        value={talkTopic}
                        onChange={(e) => setTalkTopic(e.target.value)}
                        placeholder="e.g., WebSockets & Conflict Resolution"
                        className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface mb-1">
                        Preferred Speaker (optional)
                      </label>
                      <input
                        type="text"
                        value={talkSpeaker}
                        onChange={(e) => setTalkSpeaker(e.target.value)}
                        placeholder="Team Lead, peer, or guest"
                        className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface mb-1">
                        Why this talk matters
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={talkReason}
                        onChange={(e) => setTalkReason(e.target.value)}
                        placeholder="How will this help the group's current builds?"
                        className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full rounded-lg bg-primary text-on-primary py-2.5 text-sm font-semibold hover:bg-primary-container transition"
                    >
                      Submit Talk Request
                    </button>
                  </form>

                  <div className="lg:col-span-7 space-y-4">
                    <h2 className="font-headline text-base font-bold text-on-surface">
                      Active Talk Requests (Sorted by Votes)
                    </h2>
                    {activeTalkRequests.map((t) => {
                      const voted = t.votes.includes(currentStudent?.id);
                      const statusStyle =
                        t.status === 'Scheduled'
                          ? 'bg-success-container text-on-success-container'
                          : t.status === 'Lead approved'
                          ? 'bg-accent-cyan-soft text-primary'
                          : t.status === 'Rejected'
                          ? 'bg-error-container text-on-error-container'
                          : 'bg-warning-container text-on-warning-container';
                      return (
                        <div
                          key={t.id}
                          className="rounded-xl bg-surface-bright border border-outline-variant p-4 flex gap-3.5"
                        >
                          <button
                            type="button"
                            onClick={() => toggleTalkVote(t.id)}
                            className={`h-14 w-12 rounded-xl border flex flex-col items-center justify-center shrink-0 transition ${
                              voted
                                ? 'bg-primary text-on-primary border-primary'
                                : 'bg-surface border-outline-variant text-on-surface-variant hover:border-primary/50'
                            }`}
                          >
                            <MaterialIcon name="arrow_upward" className="text-[17px]" />
                            <span className="text-xs font-bold font-mono tabular-nums">
                              {t.votes.length}
                            </span>
                          </button>

                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${statusStyle}`}
                              >
                                {t.status}
                              </span>
                              {t.scheduledDate && (
                                <span className="text-xs font-mono text-on-surface-variant tabular-nums">
                                  {t.scheduledDate} · {t.scheduledTime}
                                </span>
                              )}
                            </div>
                            <h3 className="font-headline text-sm font-bold text-on-surface">
                              {t.topic}
                            </h3>
                            <p className="text-xs text-on-surface-variant">{t.reason}</p>
                            <p className="text-[11px] text-outline">
                              Requested by {t.requesterName} · Speaker: {t.preferredSpeaker}
                            </p>
                            {t.leadNote && (
                              <p className="text-xs bg-surface-container-low rounded-lg px-2.5 py-1.5 text-on-surface">
                                <span className="font-semibold">Lead note: </span>
                                {t.leadNote}
                              </p>
                            )}
                            {t.adminDeclineReason && (
                              <p className="text-xs bg-error-container/60 rounded-lg px-2.5 py-1.5 text-on-error-container">
                                <span className="font-semibold">Admin feedback: </span>
                                {t.adminDeclineReason}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {/* Completed talks: 1-5 rating without showing public average */}
                    {completedTalks.length > 0 && (
                      <div className="pt-2 space-y-2.5">
                        <h3 className="font-headline text-sm font-bold text-on-surface">
                          Rate Completed Sessions
                        </h3>
                        {completedTalks.map((ct) => {
                          const myRating = ct.ratings?.[currentStudent?.id];
                          const draft = ratingDrafts[ct.id] || {
                            stars: myRating?.stars || 5,
                            comment: myRating?.comment || '',
                          };
                          return (
                            <div
                              key={ct.id}
                              className="rounded-xl bg-surface-bright border border-outline-variant p-4 space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-semibold text-on-surface">
                                  {ct.topic}
                                </p>
                                <span className="text-xs font-mono text-outline tabular-nums">
                                  {ct.scheduledDate}
                                </span>
                              </div>
                              {myRating ? (
                                <p className="text-xs text-success font-semibold">
                                  Your rating: {myRating.stars}/5{' '}
                                  {myRating.comment ? `— "${myRating.comment}"` : ''}
                                </p>
                              ) : (
                                <div className="flex flex-wrap items-center gap-2">
                                  <div className="flex items-center gap-0.5">
                                    {[1, 2, 3, 4, 5].map((n) => (
                                      <button
                                        key={n}
                                        type="button"
                                        onClick={() =>
                                          setRatingDrafts((prev) => ({
                                            ...prev,
                                            [ct.id]: { ...draft, stars: n },
                                          }))
                                        }
                                        className="text-amber-500"
                                      >
                                        <MaterialIcon
                                          name="star"
                                          filled={n <= draft.stars}
                                          className="text-[19px]"
                                        />
                                      </button>
                                    ))}
                                  </div>
                                  <input
                                    type="text"
                                    value={draft.comment}
                                    onChange={(e) =>
                                      setRatingDrafts((prev) => ({
                                        ...prev,
                                        [ct.id]: { ...draft, comment: e.target.value },
                                      }))
                                    }
                                    placeholder="Optional 1-line feedback..."
                                    className="flex-1 min-w-[160px] rounded-lg border border-outline-variant bg-surface px-2.5 py-1 text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      rateCompletedTalk(ct.id, draft.stars, draft.comment)
                                    }
                                    className="px-3 py-1 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                                  >
                                    Submit
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: WIKI */}
              {studentHubTab === 'wiki' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-6 space-y-5">
                    <div className="rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-headline text-base font-bold text-on-surface">
                          Live Group Wiki
                        </h2>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-accent-cyan-soft text-primary">
                          {liveWiki.revision}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant">
                        Updated by {liveWiki.updatedBy}
                      </p>
                      <ol className="list-decimal pl-5 space-y-2 text-sm text-on-surface">
                        {liveWiki.guidelines.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ol>
                    </div>

                    <div className="rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3">
                      <h3 className="font-headline text-base font-bold text-on-surface">
                        Wiki Proposals
                      </h3>
                      {groupWikiProposals.map((wp) => (
                        <div
                          key={wp.id}
                          className="rounded-xl border border-outline-variant bg-surface p-3.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-on-surface">
                              {wp.summary}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                                wp.status === 'approved'
                                  ? 'bg-success-container text-on-success-container'
                                  : wp.status === 'rejected'
                                  ? 'bg-error-container text-on-error-container'
                                  : 'bg-warning-container text-on-warning-container'
                              }`}
                            >
                              {wp.status}
                            </span>
                          </div>
                          <p className="text-[11px] text-outline">
                            By {wp.authorName} · base {wp.baseRevision}
                          </p>
                          {wp.leadNote && (
                            <p className="text-xs text-on-surface-variant">
                              Lead note: {wp.leadNote}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!wikiSummary.trim() || !wikiContent.trim()) return;
                      submitWikiProposal({
                        summary: wikiSummary,
                        contentText: wikiContent,
                      });
                      setWikiSummary('');
                      setWikiContent('');
                    }}
                    className="lg:col-span-6 rounded-2xl bg-surface-bright border border-outline-variant p-5 space-y-3.5 h-fit"
                  >
                    <h2 className="font-headline text-base font-bold text-on-surface">
                      Propose a Wiki Edit
                    </h2>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface mb-1">
                        Summary of Change *
                      </label>
                      <input
                        type="text"
                        required
                        value={wikiSummary}
                        onChange={(e) => setWikiSummary(e.target.value)}
                        placeholder="e.g., Add accessibility check to PR guidelines"
                        className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface mb-1">
                        Proposed Wiki Content * (one guideline per line)
                      </label>
                      <textarea
                        rows={7}
                        required
                        value={wikiContent}
                        onChange={(e) => setWikiContent(e.target.value)}
                        placeholder={liveWiki.guidelines.join('\n')}
                        className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full rounded-lg bg-primary text-on-primary py-2.5 text-sm font-semibold hover:bg-primary-container transition"
                    >
                      Submit Wiki Proposal
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* TASK DETAIL MODAL */}
      <ModalWrapper
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTask(null)}
        title={selectedTask?.title || ''}
        subtitle={selectedTask ? `Due ${selectedTask.dueDate}` : ''}
        maxWidth="max-w-xl"
      >
        {selectedTask && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-accent-cyan-soft text-primary">
                {selectedTask.type}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  selectedTask.studentStatus === 'Completed'
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-warning-container text-on-warning-container'
                }`}
              >
                {selectedTask.studentStatus}
              </span>
            </div>

            <div className="rounded-xl border border-outline-variant bg-surface p-4 space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-outline">
                Project Brief from Team Lead
              </h4>
              <p className="text-sm text-on-surface">{selectedTask.instructions}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {selectedTask.linkedSkills.map((sk) => (
                  <span
                    key={sk}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-accent-cyan-soft text-primary"
                  >
                    {sk}
                  </span>
                ))}
              </div>
              {selectedTask.referenceLinks?.length > 0 && (
                <div className="pt-1">
                  {selectedTask.referenceLinks.map((url) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-primary hover:underline block truncate"
                    >
                      Reference: {url}
                    </a>
                  ))}
                </div>
              )}
            </div>

            {selectedTask.studentStatus === 'Completed' ? (
              <div className="rounded-xl bg-success-container text-on-success-container p-4 text-xs font-semibold space-y-1">
                <p>Completed — Read-only. Approved tasks cannot be edited.</p>
                {selectedTask.submission?.link && (
                  <p className="font-normal">
                    Submitted link: {selectedTask.submission.link}
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmitEvidence} className="space-y-3">
                <h4 className="font-headline text-sm font-bold text-on-surface">
                  Submit Project Evidence
                </h4>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Project / GitHub / Live Demo Link
                  </label>
                  <input
                    type="url"
                    required
                    value={evLink}
                    onChange={(e) => setEvLink(e.target.value)}
                    placeholder="https://github.com/..."
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Evidence Image (PNG, JPG, WEBP — up to 5)
                  </label>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    onChange={handleImageUpload}
                    className="block w-full text-xs text-on-surface-variant file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-accent-cyan-soft file:text-primary"
                  />
                  {evImages.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {evImages.map((img, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-outline-variant bg-surface px-2.5 py-1.5 text-[11px] flex items-center gap-2"
                        >
                          {img.previewUrl && (
                            <img
                              src={img.previewUrl}
                              alt={img.name}
                              className="h-7 w-7 rounded object-cover"
                            />
                          )}
                          <span className="truncate max-w-[120px]">{img.name}</span>
                          <span className="text-outline font-mono">{img.sizeKb}KB</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Notes (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={evNotes}
                    onChange={(e) => setEvNotes(e.target.value)}
                    placeholder="What did you build or verify?"
                    className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-primary text-on-primary py-2.5 text-sm font-semibold hover:bg-primary-container transition"
                >
                  Submit Evidence
                </button>
              </form>
            )}
          </div>
        )}
      </ModalWrapper>

      {/* SHOWCASE YOUR BUILD MODAL */}
      <ModalWrapper
        open={showcaseOpen}
        onClose={() => setShowcaseOpen(false)}
        title="Showcase Your Build"
        subtitle="Share an independent project with your cohort"
      >
        <form onSubmit={handlePublishBuild} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Title With Description
            </label>
            <input
              type="text"
              required
              value={buildTitle}
              onChange={(e) => setBuildTitle(e.target.value)}
              placeholder="e.g., Offline Flashcards PWA with IndexedDB Sync"
              className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              GitHub Link / Live Demo Link
            </label>
            <input
              type="url"
              required
              value={buildLink}
              onChange={(e) => setBuildLink(e.target.value)}
              placeholder="https://github.com/..."
              className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Technologies Used
            </label>
            <input
              type="text"
              required
              value={buildTech}
              onChange={(e) => setBuildTech(e.target.value)}
              placeholder="React · Tailwind · Service Workers"
              className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowcaseOpen(false)}
              className="px-4 py-2 rounded-lg border border-outline-variant text-xs font-semibold text-on-surface-variant"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold"
            >
              Publish
            </button>
          </div>
        </form>
      </ModalWrapper>
    </div>
  );
}
