import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { MaterialIcon, ModalWrapper } from './SharedUI';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function AdminModule() {
  const {
    data,
    adminProfile,
    adminPage,
    setAdminPage,
    adminHubTab,
    setAdminHubTab,
    addTeam,
    updateTeam,
    archiveTeam,
    adminAddStudents,
    transferStudent,
    removeStudentFromTeam,
    updateAdminProfile,
    acceptTalkUp,
    declineTalkUp,
    signOut,
    clearAllData,
  } = useApp();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Students & Teams state
  const [teamSearch, setTeamSearch] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState(null);
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [teamForm, setTeamForm] = useState({
    name: '',
    leadName: '',
    temporaryPassword: '',
    description: '',
  });
  const [showTempPass, setShowTempPass] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [addStudentOpen, setAddStudentOpen] = useState(false);
  const [addStudentTeamId, setAddStudentTeamId] = useState('');
  const [studentPickerSearch, setStudentPickerSearch] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [registerNosText, setRegisterNosText] = useState('');
  const [studentForm, setStudentForm] = useState({
    registerNo: '',
    name: '',
    email: '',
  });
  const [addingStudents, setAddingStudents] = useState(false);
  const [transferTarget, setTransferTarget] = useState(null);
  const [transferDestId, setTransferDestId] = useState('');
  const [removeTarget, setRemoveTarget] = useState(null);
  const [profileStudent, setProfileStudent] = useState(null);

  // Hub state
  const [hubSearch, setHubSearch] = useState('');
  const [calYear, setCalYear] = useState(2026);
  const [calMonth, setCalMonth] = useState(11);
  const [selectedCalDate, setSelectedCalDate] = useState(null);
  const [declineTarget, setDeclineTarget] = useState(null);
  const [declineReason, setDeclineReason] = useState('');

  // Admin Profile Edit state
  const [adminProfileOpen, setAdminProfileOpen] = useState(false);
  const [adminForm, setAdminForm] = useState({
    name: '',
    title: '',
    email: '',
    currentPassword: '',
    newPassword: '',
  });
  const [adminProfileError, setAdminProfileError] = useState('');
  const [savingAdminProfile, setSavingAdminProfile] = useState(false);

  const openAdminProfileEdit = () => {
    setAdminForm({
      name: adminProfile?.name || 'Program Admin',
      title: adminProfile?.title || 'Program Director',
      email: adminProfile?.email || 'admin@g2r2.edu',
      currentPassword: '',
      newPassword: '',
    });
    setAdminProfileError('');
    setAdminProfileOpen(true);
  };

  const adminInitials = useMemo(() => {
    const parts = String(adminProfile?.name || 'Program Admin')
      .trim()
      .split(/\s+/);
    return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'PA';
  }, [adminProfile]);

  const activeTeams = useMemo(
    () => data.teams.filter((t) => !t.archived),
    [data.teams]
  );

  const pendingTalkUps = useMemo(
    () => data.talks.filter((t) => t.status === 'Lead approved'),
    [data.talks]
  );

  const upcomingMeetups = useMemo(
    () =>
      data.meetups
        .filter((m) => m.status === 'Scheduled')
        .sort((a, b) => a.date.localeCompare(b.date)),
    [data.meetups]
  );

  const filteredTeams = useMemo(() => {
    const q = teamSearch.trim().toLowerCase();
    if (!q) return activeTeams;
    return activeTeams.filter((t) => {
      const roster = data.students.filter((s) => s.groupIds.includes(t.id));
      return (
        t.name.toLowerCase().includes(q) ||
        t.leadName.toLowerCase().includes(q) ||
        roster.some((s) => s.name.toLowerCase().includes(q))
      );
    });
  }, [activeTeams, data.students, teamSearch]);

  const selectedTeam = activeTeams.find((t) => t.id === selectedTeamId) || null;

  const targetAddTeamId = selectedTeam ? selectedTeam.id : addStudentTeamId;

  const availableStudentsToAdd = useMemo(() => {
    const q = studentPickerSearch.trim().toLowerCase();
    return data.students
      .filter((s) => !targetAddTeamId || !s.groupIds.includes(targetAddTeamId))
      .filter((s) => {
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          (s.registerNo || '').toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.registerNo || a.name).localeCompare(b.registerNo || b.name));
  }, [data.students, targetAddTeamId, studentPickerSearch]);

  const openAddStudentModal = (presetTeamId = '') => {
    setAddStudentTeamId(presetTeamId);
    setStudentPickerSearch('');
    setSelectedStudentIds([]);
    setRegisterNosText('');
    setStudentForm({ registerNo: '', name: '', email: '' });
    setAddStudentOpen(true);
  };

  const filteredTalkUps = useMemo(() => {
    const q = hubSearch.trim().toLowerCase();
    return pendingTalkUps.filter((t) => {
      if (!q) return true;
      return (
        t.topic.toLowerCase().includes(q) ||
        t.requesterName.toLowerCase().includes(q) ||
        t.teamName.toLowerCase().includes(q)
      );
    });
  }, [pendingTalkUps, hubSearch]);

  const filteredMeetups = useMemo(() => {
    const q = hubSearch.trim().toLowerCase();
    return upcomingMeetups.filter((m) => {
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.teamName.toLowerCase().includes(q) ||
        m.leadName.toLowerCase().includes(q)
      );
    });
  }, [upcomingMeetups, hubSearch]);

  // Calendar event aggregation (TalkUps in tangerine, Meetups in violet)
  const calendarMap = useMemo(() => {
    const map = {};
    data.talks
      .filter((t) => t.status === 'Lead approved' || t.status === 'Scheduled')
      .forEach((t) => {
        const d = t.scheduledDate || t.proposedDate;
        if (!d) return;
        if (!map[d]) map[d] = { talks: [], meetups: [] };
        map[d].talks.push(t);
      });
    upcomingMeetups.forEach((m) => {
      if (!map[m.date]) map[m.date] = { talks: [], meetups: [] };
      map[m.date].meetups.push(m);
    });
    return map;
  }, [data.talks, upcomingMeetups]);

  const openAddTeam = () => {
    setEditingTeam(null);
    setShowTempPass(false);
    setTeamForm({
      name: '',
      leadName: '',
      temporaryPassword: '',
      description: '',
    });
    setTeamModalOpen(true);
  };

  const openEditTeam = (team) => {
    setEditingTeam(team);
    setShowTempPass(false);
    setTeamForm({
      name: team.name,
      leadName: team.leadName,
      temporaryPassword: team.temporaryPassword || '',
      description: team.description,
    });
    setTeamModalOpen(true);
  };

  const navContent = (
    <div className="flex flex-col h-full bg-white border-r border-admin-outline-variant">
      <div className="p-4 border-b border-admin-outline-variant flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-9 rounded-xl bg-admin-primary text-white flex items-center justify-center">
            <MaterialIcon name="school" className="text-[20px]" />
          </span>
          <div>
            <span className="font-admin-headline font-bold text-sm text-admin-ink block leading-none">
              G2R2 Folks
            </span>
            <span className="text-[11px] font-semibold text-admin-ink-variant">
              Admin Portal
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden p-1 rounded-lg text-admin-ink-variant"
          aria-label="Close navigation"
        >
          <MaterialIcon name="close" />
        </button>
      </div>

      {/* Only 2 navigation items matching Stitch Admin Portal */}
      <div className="p-3 flex-1 space-y-1.5">
        <button
          type="button"
          onClick={() => {
            setAdminPage('teams');
            setSelectedTeamId(null);
            setMobileNavOpen(false);
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
            adminPage === 'teams'
              ? 'bg-admin-primary text-white shadow-sm'
              : 'text-admin-ink-variant hover:bg-admin-surface-low hover:text-admin-ink'
          }`}
        >
          <MaterialIcon name="groups" className="text-[19px]" />
          Students &amp; Teams
        </button>

        <button
          type="button"
          onClick={() => {
            setAdminPage('hub');
            setMobileNavOpen(false);
          }}
          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold transition ${
            adminPage === 'hub'
              ? 'bg-admin-primary text-white shadow-sm'
              : 'text-admin-ink-variant hover:bg-admin-surface-low hover:text-admin-ink'
          }`}
        >
          <span className="inline-flex items-center gap-2.5">
            <MaterialIcon name="hub" className="text-[19px]" />
            Hub
          </span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${
              adminPage === 'hub'
                ? 'bg-white/20 text-white'
                : 'bg-admin-secondary text-white'
            }`}
          >
            {pendingTalkUps.length}
          </span>
        </button>
      </div>

      <div className="p-3 border-t border-admin-outline-variant space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-admin-surface-low transition">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-full bg-admin-inverse text-white text-xs font-bold flex items-center justify-center shrink-0">
              {adminInitials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-admin-ink truncate">
                {adminProfile?.name || 'Program Admin'}
              </p>
              <p className="text-[11px] text-admin-ink-variant truncate">
                {adminProfile?.title || 'Program Director'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openAdminProfileEdit}
            className="p-1.5 rounded-lg text-admin-ink-variant hover:text-admin-primary hover:bg-white transition shrink-0"
            title="Edit admin profile"
            aria-label="Edit admin profile"
          >
            <MaterialIcon name="edit" className="text-[16px]" />
          </button>
        </div>

        <button
          type="button"
          onClick={clearAllData}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-admin-outline-variant text-[11px] font-semibold text-admin-ink-variant hover:bg-admin-surface-low transition"
        >
          <MaterialIcon name="delete_sweep" className="text-[15px]" />
          Clear All Data
        </button>

        <button
          type="button"
          onClick={signOut}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-error hover:bg-error-container/50 transition"
        >
          <MaterialIcon name="logout" className="text-[16px]" />
          Sign out
        </button>
      </div>
    </div>
  );

  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const firstDayOffset = new Date(calYear, calMonth, 1).getDay();

  return (
    <div className="min-h-screen bg-admin-surface text-admin-ink flex">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {navContent}
      </aside>

      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-admin-ink/40"
          onClick={() => setMobileNavOpen(false)}
        >
          <div className="w-64 h-full" onClick={(e) => e.stopPropagation()}>
            {navContent}
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-20 bg-admin-surface/95 backdrop-blur border-b border-admin-outline-variant px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="p-1.5 rounded-lg border border-admin-outline-variant bg-white text-admin-ink"
              aria-label="Open menu"
            >
              <MaterialIcon name="menu" />
            </button>
            <span className="font-admin-headline font-bold text-sm text-admin-ink">
              G2R2 Folks Admin
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* SCREEN B: STUDENTS & TEAMS */}
          {adminPage === 'teams' && (
            <div className="space-y-6 animate-surface-enter">
              {!selectedTeam ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h1 className="font-admin-headline text-2xl sm:text-3xl font-bold text-admin-ink">
                        Students &amp; Teams
                      </h1>
                      <p className="text-sm text-admin-ink-variant mt-1">
                        Create squads, assign team leads, and manage student rosters
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openAddStudentModal(activeTeams[0]?.id || '')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-admin-outline-variant bg-white text-admin-ink text-sm font-semibold hover:bg-admin-surface-low transition shadow-admin-card"
                      >
                        <MaterialIcon name="person_add" className="text-[18px]" />
                        Add Student
                      </button>
                      <button
                        type="button"
                        onClick={openAddTeam}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-admin-primary text-white text-sm font-semibold hover:bg-admin-primary-container transition shadow-admin-card"
                      >
                        <MaterialIcon name="add" className="text-[18px]" />
                        Add New Team
                      </button>
                    </div>
                  </div>

                  <div className="relative max-w-md">
                    <MaterialIcon
                      name="search"
                      className="text-[18px] text-admin-outline absolute left-3 top-1/2 -translate-y-1/2"
                    />
                    <input
                      type="search"
                      value={teamSearch}
                      onChange={(e) => setTeamSearch(e.target.value)}
                      placeholder="Search teams, leaders, or students"
                      className="w-full rounded-lg border border-admin-outline-variant bg-white pl-9 pr-3 py-2 text-sm"
                    />
                  </div>

                  {filteredTeams.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-admin-outline-variant p-10 text-center space-y-3 shadow-admin-card">
                      <div className="h-12 w-12 rounded-xl bg-admin-surface-low text-admin-navy mx-auto flex items-center justify-center">
                        <MaterialIcon name="groups" className="text-[26px]" />
                      </div>
                      <h2 className="font-admin-headline text-base font-bold text-admin-ink">
                        No teams yet
                      </h2>
                      <p className="text-xs text-admin-ink-variant max-w-sm mx-auto">
                        Create your first team and assign a Team Lead with a temporary
                        password to get started.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredTeams.map((team) => {
                        const roster = data.students.filter((s) =>
                          s.groupIds.includes(team.id)
                        );
                        return (
                          <div
                            key={team.id}
                            className="rounded-2xl bg-white border border-admin-outline-variant p-5 shadow-admin-card flex flex-col justify-between gap-4"
                          >
                            <div className="space-y-3">
                              <div>
                                <h2 className="font-admin-headline text-base font-bold text-admin-ink">
                                  {team.name}
                                </h2>
                                <p className="text-xs text-admin-ink-variant mt-1 line-clamp-2">
                                  {team.description}
                                </p>
                              </div>

                              <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                                <div>
                                  <span className="text-admin-outline block text-[11px]">
                                    Team lead
                                  </span>
                                  <span className="font-semibold text-admin-ink">
                                    {team.leadName}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-admin-outline block text-[11px]">
                                    Students
                                  </span>
                                  <span className="font-semibold text-admin-ink tabular-nums">
                                    {roster.length} enrolled
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="pt-3 border-t border-admin-outline-variant flex items-center justify-between gap-2 text-xs">
                              <button
                                type="button"
                                onClick={() => setSelectedTeamId(team.id)}
                                className="font-semibold text-admin-primary hover:underline"
                              >
                                View roster
                              </button>
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => openEditTeam(team)}
                                  className="font-semibold text-admin-ink-variant hover:text-admin-ink"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setArchiveTarget(team)}
                                  className="font-semibold text-error hover:underline"
                                >
                                  Archive
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                /* TEAM DETAIL / ROSTER VIEW */
                (() => {
                  const roster = data.students.filter((s) =>
                    s.groupIds.includes(selectedTeam.id)
                  );
                  const tasksCount = data.tasks.filter(
                    (t) => t.groupId === selectedTeam.id
                  ).length;
                  const meetupsCount = data.meetups.filter(
                    (m) => m.groupId === selectedTeam.id
                  ).length;
                  const talkUpsCount = data.talks.filter(
                    (t) => t.groupId === selectedTeam.id
                  ).length;

                  return (
                    <div className="space-y-6 animate-surface-enter">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedTeamId(null)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-admin-primary hover:underline"
                        >
                          ← All teams
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditTeam(selectedTeam)}
                            className="px-3.5 py-2 rounded-lg border border-admin-outline-variant bg-white text-xs font-semibold text-admin-ink"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => openAddStudentModal(selectedTeam.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-admin-primary text-white text-xs font-semibold hover:bg-admin-primary-container"
                          >
                            <MaterialIcon name="person_add" className="text-[16px]" />
                            Add student
                          </button>
                        </div>
                      </div>

                      {/* Team Summary Card */}
                      <div className="rounded-2xl bg-white border border-admin-outline-variant p-6 shadow-admin-card space-y-5">
                        <div className="flex flex-wrap items-start gap-4">
                          <div className="space-y-1 flex-1 min-w-0">
                            <h1 className="font-admin-headline text-xl sm:text-2xl font-bold text-admin-ink">
                              {selectedTeam.name}
                            </h1>
                            <p className="text-sm text-admin-ink-variant">
                              {selectedTeam.description}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-admin-outline-variant">
                          <div className="rounded-xl bg-admin-surface-low p-3">
                            <span className="text-[11px] text-admin-ink-variant block">
                              Team lead
                            </span>
                            <span className="text-sm font-bold text-admin-ink">
                              {selectedTeam.leadName}
                            </span>
                          </div>
                          <div className="rounded-xl bg-admin-surface-low p-3">
                            <span className="text-[11px] text-admin-ink-variant block">
                              Assigned tasks
                            </span>
                            <span className="font-admin-mono text-lg font-bold text-admin-ink tabular-nums">
                              {tasksCount}
                            </span>
                          </div>
                          <div className="rounded-xl bg-admin-surface-low p-3">
                            <span className="text-[11px] text-admin-ink-variant block">
                              No. of meetups
                            </span>
                            <span className="font-admin-mono text-lg font-bold text-admin-ink tabular-nums">
                              {meetupsCount}
                            </span>
                          </div>
                          <div className="rounded-xl bg-admin-surface-low p-3">
                            <span className="text-[11px] text-admin-ink-variant block">
                              No. of TalkUps
                            </span>
                            <span className="font-admin-mono text-lg font-bold text-admin-ink tabular-nums">
                              {talkUpsCount}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Student Roster Grid */}
                      <div className="space-y-3">
                        <div>
                          <h2 className="font-admin-headline text-lg font-bold text-admin-ink">
                            Student roster ({roster.length} students)
                          </h2>
                          <p className="text-xs text-admin-ink-variant">
                            Tap a student card to view details
                          </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {roster.map((stu) => (
                            <div
                              key={stu.id}
                              onClick={() => setProfileStudent(stu)}
                              className="cursor-pointer rounded-2xl bg-white border border-admin-outline-variant p-4 shadow-admin-card hover:border-admin-primary/50 transition space-y-3"
                            >
                              <div className="flex items-center gap-3">
                                <span className="h-10 w-10 rounded-full bg-admin-navy text-white text-xs font-bold flex items-center justify-center shrink-0">
                                  {stu.initials}
                                </span>
                                <div className="min-w-0">
                                  <h3 className="text-sm font-bold text-admin-ink truncate">
                                    {stu.name}
                                  </h3>
                                  <p className="text-xs text-admin-ink-variant truncate font-admin-mono">
                                    {stu.email}
                                  </p>
                                </div>
                              </div>

                              <div
                                className="pt-2 border-t border-admin-outline-variant flex items-center justify-between text-xs"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => setProfileStudent(stu)}
                                  className="font-semibold text-admin-primary hover:underline"
                                >
                                  View profile
                                </button>
                                <div className="flex items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const other = activeTeams.find(
                                        (t) => t.id !== selectedTeam.id
                                      );
                                      setTransferTarget(stu);
                                      setTransferDestId(other?.id || '');
                                    }}
                                    className="font-semibold text-admin-ink-variant hover:text-admin-ink"
                                  >
                                    Transfer
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setRemoveTarget(stu)}
                                    className="font-semibold text-error hover:underline"
                                  >
                                    Remove
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()
              )}
            </div>
          )}

          {/* SCREEN C: HUB */}
          {adminPage === 'hub' && (
            <div className="space-y-6 animate-surface-enter">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-admin-headline text-2xl sm:text-3xl font-bold text-admin-ink">
                    Hub
                  </h1>
                  <p className="text-sm text-admin-ink-variant mt-1">
                    Calendar overview, TalkUp approvals, and meetup notifications
                  </p>
                </div>

                <div className="relative w-full sm:w-72">
                  <MaterialIcon
                    name="search"
                    className="text-[18px] text-admin-outline absolute left-3 top-1/2 -translate-y-1/2"
                  />
                  <input
                    type="search"
                    value={hubSearch}
                    onChange={(e) => setHubSearch(e.target.value)}
                    placeholder="Search TalkUps or Meetups"
                    className="w-full rounded-lg border border-admin-outline-variant bg-white pl-9 pr-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* 3-Tab Segmented Control */}
              <div className="inline-flex rounded-xl bg-admin-surface-low p-1 border border-admin-outline-variant">
                {[
                  { id: 'calendar', label: 'Calendar' },
                  { id: 'talkups', label: `TalkUps (${pendingTalkUps.length} pending)` },
                  { id: 'meetups', label: `Meetups (${upcomingMeetups.length} upcoming)` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAdminHubTab(tab.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                      adminHubTab === tab.id
                        ? 'bg-admin-primary text-white shadow-sm'
                        : 'text-admin-ink-variant hover:text-admin-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* TAB 1: CALENDAR */}
              {adminHubTab === 'calendar' && (
                <div className="space-y-5">
                  <div className="rounded-2xl bg-white border border-admin-outline-variant p-5 shadow-admin-card">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-admin-outline-variant">
                      <div className="flex items-center gap-4">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-admin-ink">
                          <span className="h-2.5 w-2.5 rounded-sm bg-admin-primary" />
                          TalkUp
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-admin-ink">
                          <span className="h-2.5 w-2.5 rounded-sm bg-admin-secondary" />
                          Meetup
                        </span>
                      </div>

                      <div className="inline-flex items-center gap-1 rounded-lg border border-admin-outline-variant bg-admin-surface px-2 py-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (calMonth === 0) {
                              setCalMonth(11);
                              setCalYear((y) => y - 1);
                            } else setCalMonth((m) => m - 1);
                          }}
                          className="p-0.5 rounded hover:bg-admin-surface-low"
                        >
                          <MaterialIcon name="chevron_left" className="text-[18px]" />
                        </button>
                        <span className="text-xs font-semibold px-2 tabular-nums min-w-[110px] text-center">
                          {MONTH_NAMES[calMonth]} {calYear}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (calMonth === 11) {
                              setCalMonth(0);
                              setCalYear((y) => y + 1);
                            } else setCalMonth((m) => m + 1);
                          }}
                          className="p-0.5 rounded hover:bg-admin-surface-low"
                        >
                          <MaterialIcon name="chevron_right" className="text-[18px]" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-admin-outline uppercase mt-4 mb-1">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                        <div key={d} className="py-1">
                          {d}
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1.5">
                      {Array.from({ length: firstDayOffset }).map((_, idx) => (
                        <div key={`e-${idx}`} className="h-20 rounded-lg bg-admin-surface/60" />
                      ))}
                      {Array.from({ length: daysInMonth }).map((_, idx) => {
                        const day = idx + 1;
                        const iso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(
                          day
                        ).padStart(2, '0')}`;
                        const ev = calendarMap[iso];
                        const isSelected = selectedCalDate === iso;
                        return (
                          <button
                            key={iso}
                            type="button"
                            onClick={() => setSelectedCalDate(iso)}
                            className={`h-20 rounded-lg border p-1.5 text-left flex flex-col justify-between transition ${
                              isSelected
                                ? 'border-admin-primary ring-2 ring-admin-primary/25 bg-admin-surface-low'
                                : 'border-admin-outline-variant bg-white hover:bg-admin-surface-low/60'
                            }`}
                          >
                            <span className="text-xs font-semibold tabular-nums">
                              {day}
                            </span>
                            <div className="space-y-0.5 w-full overflow-hidden">
                              {ev?.talks?.length > 0 && (
                                <span className="block truncate px-1.5 py-0.5 rounded text-[9px] font-semibold bg-admin-primary/10 text-admin-primary">
                                  {ev.talks.length} TalkUp{ev.talks.length > 1 ? 's' : ''}
                                </span>
                              )}
                              {ev?.meetups?.slice(0, 1).map((m) => (
                                <span
                                  key={m.id}
                                  className="block truncate px-1.5 py-0.5 rounded text-[9px] font-semibold bg-admin-secondary/10 text-admin-secondary"
                                >
                                  {m.title}
                                </span>
                              ))}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Date Filtered Results */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-admin-headline text-base font-bold text-admin-ink">
                        {selectedCalDate
                          ? `Events on ${selectedCalDate}`
                          : 'Select a date above to filter TalkUps & Meetups'}
                      </h2>
                      {selectedCalDate && (
                        <button
                          type="button"
                          onClick={() => setSelectedCalDate(null)}
                          className="px-3 py-1 rounded-lg border border-admin-outline-variant bg-white text-xs font-semibold text-admin-primary"
                        >
                          Show all
                        </button>
                      )}
                    </div>

                    {selectedCalDate && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {(calendarMap[selectedCalDate]?.talks || []).map((t) => (
                          <div
                            key={t.id}
                            className="rounded-xl bg-white border border-admin-primary/30 p-4 space-y-2 shadow-admin-card"
                          >
                            <div className="flex items-center justify-between">
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-admin-primary/10 text-admin-primary">
                                TalkUp · {t.status}
                              </span>
                              <span className="text-xs font-admin-mono text-admin-ink-variant">
                                {t.teamName}
                              </span>
                            </div>
                            <h3 className="text-sm font-bold text-admin-ink">{t.topic}</h3>
                            <p className="text-xs text-admin-ink-variant">{t.reason}</p>
                            {t.status === 'Lead approved' && (
                              <div className="flex gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => acceptTalkUp(t.id)}
                                  className="px-3 py-1.5 rounded-lg bg-admin-primary text-white text-xs font-semibold"
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeclineTarget(t);
                                    setDeclineReason('');
                                  }}
                                  className="px-3 py-1.5 rounded-lg border border-error text-error text-xs font-semibold"
                                >
                                  Decline
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                        {(calendarMap[selectedCalDate]?.meetups || []).map((m) => (
                          <div
                            key={m.id}
                            className="rounded-xl bg-white border border-admin-secondary/30 p-4 space-y-2 shadow-admin-card"
                          >
                            <div className="flex items-center justify-between">
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-admin-secondary/10 text-admin-secondary">
                                Meetup · Upcoming
                              </span>
                              <span className="text-xs font-admin-mono text-admin-ink-variant">
                                {m.time}
                              </span>
                            </div>
                            <h3 className="text-sm font-bold text-admin-ink">{m.title}</h3>
                            <p className="text-xs text-admin-ink-variant">
                              {m.teamName} · Lead: {m.leadName}
                            </p>
                          </div>
                        ))}
                        {!calendarMap[selectedCalDate]?.talks?.length &&
                          !calendarMap[selectedCalDate]?.meetups?.length && (
                            <p className="text-xs text-admin-ink-variant">
                              No TalkUps or Meetups on {selectedCalDate}.
                            </p>
                          )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: TALKUPS */}
              {adminHubTab === 'talkups' && (
                <div className="space-y-3">
                  {filteredTalkUps.length === 0 ? (
                    <div className="rounded-2xl bg-white border border-admin-outline-variant p-8 text-center text-sm text-admin-ink-variant">
                      No pending TalkUp approvals right now.
                    </div>
                  ) : (
                    filteredTalkUps.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-2xl bg-white border border-admin-outline-variant p-5 shadow-admin-card flex flex-wrap items-start justify-between gap-4"
                      >
                        <div className="space-y-1.5 flex-1 min-w-[240px]">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-admin-ink">
                              {t.requesterName}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-admin-navy-container text-admin-on-navy">
                              {t.teamName}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-warning-container text-on-warning-container">
                              Pending
                            </span>
                          </div>
                          <h3 className="font-admin-headline text-base font-bold text-admin-ink">
                            {t.topic}
                          </h3>
                          <p className="text-xs text-admin-ink-variant">{t.reason}</p>
                          <p className="text-[11px] font-admin-mono text-admin-outline tabular-nums">
                            Requested: {t.requestedAt}
                            {t.proposedDate ? ` · Proposed Date: ${t.proposedDate}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setDeclineTarget(t);
                              setDeclineReason('');
                            }}
                            className="px-3.5 py-2 rounded-lg border border-error text-error text-xs font-semibold hover:bg-error-container/40 transition"
                          >
                            Decline
                          </button>
                          <button
                            type="button"
                            onClick={() => acceptTalkUp(t.id)}
                            className="px-4 py-2 rounded-lg bg-admin-primary text-white text-xs font-semibold hover:bg-admin-primary-container transition"
                          >
                            Accept
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 3: MEETUPS */}
              {adminHubTab === 'meetups' && (
                <div className="space-y-4">
                  <p className="text-xs font-semibold text-admin-ink-variant">
                    Upcoming meeting notifications — join if you want
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredMeetups.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-2xl bg-white border border-admin-outline-variant p-5 shadow-admin-card flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-admin-secondary text-white">
                              Upcoming
                            </span>
                            <span className="text-xs font-admin-mono text-admin-ink-variant tabular-nums">
                              {m.date} · {m.time}
                            </span>
                          </div>
                          <h3 className="font-admin-headline text-base font-bold text-admin-ink">
                            {m.title}
                          </h3>
                          <p className="text-xs text-admin-ink-variant">
                            {m.teamName} · Lead: {m.leadName}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-admin-ink">
                            <span className="px-2 py-0.5 rounded bg-admin-surface-low font-semibold">
                              {m.format}
                            </span>
                            <span className="text-admin-ink-variant truncate">
                              {m.meetingLink || m.location}
                            </span>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-admin-outline-variant flex items-center justify-between gap-2">
                          <span className="text-[11px] text-admin-outline">
                            Optional to join
                          </span>
                          {m.meetingLink ? (
                            <a
                              href={m.meetingLink}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3.5 py-1.5 rounded-lg bg-admin-secondary text-white text-xs font-semibold hover:opacity-90"
                            >
                              Join meeting
                            </a>
                          ) : (
                            <span className="text-xs font-semibold text-admin-ink-variant">
                              In-person ({m.location})
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ADD / EDIT TEAM MODAL */}
      <ModalWrapper
        open={teamModalOpen}
        onClose={() => setTeamModalOpen(false)}
        title={editingTeam ? 'Edit Team' : 'Add New Team'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (editingTeam) updateTeam(editingTeam.id, teamForm);
            else addTeam(teamForm);
            setTeamModalOpen(false);
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">Team name</label>
            <input
              type="text"
              required
              value={teamForm.name}
              onChange={(e) => setTeamForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Team lead</label>
            <input
              type="text"
              required
              value={teamForm.leadName}
              onChange={(e) => setTeamForm((p) => ({ ...p, leadName: e.target.value }))}
              placeholder="e.g., Lead Full Name"
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Temporary password {editingTeam ? '(leave blank to keep current)' : '*'}
            </label>
            <div className="relative">
              <input
                type={showTempPass ? 'text' : 'password'}
                required={!editingTeam}
                minLength={4}
                value={teamForm.temporaryPassword}
                onChange={(e) =>
                  setTeamForm((p) => ({ ...p, temporaryPassword: e.target.value }))
                }
                placeholder="Assign temporary password for Team Lead"
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 pr-10 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowTempPass((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-admin-ink-variant hover:text-admin-ink"
                aria-label="Toggle temporary password visibility"
              >
                <MaterialIcon
                  name={showTempPass ? 'visibility_off' : 'visibility'}
                  className="text-[18px]"
                />
              </button>
            </div>
            {teamForm.leadName.trim() && (
              <p className="text-[11px] text-admin-ink-variant mt-1 font-admin-mono">
                Lead sign-in email:{' '}
                {teamForm.leadName
                  .trim()
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, '.')
                  .replace(/^\.+|\.+$/g, '') || 'lead'}
                @g2r2.edu
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea
              rows={2}
              required
              value={teamForm.description}
              onChange={(e) =>
                setTeamForm((p) => ({ ...p, description: e.target.value }))
              }
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTeamModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-admin-outline-variant text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-admin-primary text-white text-xs font-semibold"
            >
              {editingTeam ? 'Save Changes' : 'Create Team'}
            </button>
          </div>
        </form>
      </ModalWrapper>

      {/* ARCHIVE TEAM MODAL */}
      <ModalWrapper
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        title="Archive Team"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-admin-ink-variant">
          Archive <strong>{archiveTarget?.name}</strong>? It will be hidden from active
          cohorts.
        </p>
        <div className="flex justify-end gap-2 mt-4">
          <button
            type="button"
            onClick={() => setArchiveTarget(null)}
            className="px-4 py-2 rounded-lg border border-admin-outline-variant text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              archiveTeam(archiveTarget.id);
              setArchiveTarget(null);
            }}
            className="px-4 py-2 rounded-lg bg-error text-white text-xs font-semibold"
          >
            Archive Team
          </button>
        </div>
      </ModalWrapper>

      {/* ADD STUDENT MODAL */}
      <ModalWrapper
        open={addStudentOpen}
        onClose={() => setAddStudentOpen(false)}
        title="Add Students"
        subtitle={
          activeTeams.find((t) => t.id === targetAddTeamId)?.name ||
          'Assign to a team or create new student accounts'
        }
        maxWidth="max-w-2xl"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (addingStudents) return;
            setAddingStudents(true);
            try {
              await adminAddStudents({
                teamId: targetAddTeamId,
                studentIds: selectedStudentIds,
                registerNosText,
                newName: studentForm.name,
                newRegisterNo: studentForm.registerNo,
                newEmail: studentForm.email,
              });
              setAddStudentOpen(false);
            } finally {
              setAddingStudents(false);
            }
          }}
          className="space-y-4 max-h-[75vh] overflow-y-auto pr-1"
        >
          {!selectedTeam && (
            <div>
              <label className="block text-xs font-semibold mb-1">Assign to Team</label>
              <select
                value={addStudentTeamId}
                onChange={(e) => {
                  setAddStudentTeamId(e.target.value);
                  setSelectedStudentIds([]);
                }}
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
              >
                <option value="">No team (create/keep unassigned)</option>
                {activeTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Option 1: Register numbers or range */}
          <div className="rounded-xl border border-admin-outline-variant bg-admin-surface p-3.5 space-y-2">
            <label className="block text-xs font-semibold">
              Add by Register Numbers or Range (e.g. 26PCA101-26PCA110 or 26PCA101, 26PCA105)
            </label>
            <textarea
              rows={2}
              value={registerNosText}
              onChange={(e) => setRegisterNosText(e.target.value)}
              placeholder="26PCA101-26PCA106 or 26PCA101, 26PCA102"
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-xs font-admin-mono"
            />
          </div>

          {/* Option 2: Multi-select existing students */}
          {targetAddTeamId && (
            <div className="rounded-xl border border-admin-outline-variant bg-admin-surface p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold">
                  Or Pick Existing Students ({selectedStudentIds.length} selected)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedStudentIds(
                        availableStudentsToAdd
                          .filter((s) => s.groupIds.length === 0)
                          .map((s) => s.id)
                      )
                    }
                    className="text-[11px] font-semibold text-admin-primary hover:underline"
                  >
                    Select all unassigned
                  </button>
                  {selectedStudentIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedStudentIds([])}
                      className="text-[11px] font-semibold text-admin-ink-variant hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <input
                type="search"
                value={studentPickerSearch}
                onChange={(e) => setStudentPickerSearch(e.target.value)}
                placeholder="Search by register no (26PCA...) or name..."
                className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-1.5 text-xs"
              />

              <div className="max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                {availableStudentsToAdd.length === 0 ? (
                  <p className="text-xs text-admin-ink-variant col-span-2 py-2">
                    No matching students available to add.
                  </p>
                ) : (
                  availableStudentsToAdd.map((stu) => {
                    const checked = selectedStudentIds.includes(stu.id);
                    return (
                      <label
                        key={stu.id}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer transition ${
                          checked
                            ? 'border-admin-primary bg-admin-primary/10 text-admin-primary font-semibold'
                            : 'border-admin-outline-variant bg-white text-admin-ink'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedStudentIds((prev) =>
                              checked ? prev.filter((id) => id !== stu.id) : [...prev, stu.id]
                            )
                          }
                        />
                        <span className="font-admin-mono font-semibold">
                          {stu.registerNo || stu.name}
                        </span>
                        <span className="text-[11px] text-admin-ink-variant truncate">
                          {stu.groupIds.length > 0 ? `(${stu.groupIds.length} team)` : ''}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Option 3: Create a new student */}
          <div className="rounded-xl border border-admin-outline-variant bg-admin-surface p-3.5 space-y-2">
            <span className="block text-xs font-semibold">
              Or Add a New Student (Register No. becomes initial password)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={studentForm.registerNo}
                onChange={(e) =>
                  setStudentForm((p) => ({ ...p, registerNo: e.target.value }))
                }
                placeholder="Register No (e.g. 26PCA163)"
                className="rounded-lg border border-admin-outline-variant bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={studentForm.name}
                onChange={(e) =>
                  setStudentForm((p) => ({ ...p, name: e.target.value }))
                }
                placeholder="Full Name (optional)"
                className="rounded-lg border border-admin-outline-variant bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="email"
                value={studentForm.email}
                onChange={(e) =>
                  setStudentForm((p) => ({ ...p, email: e.target.value }))
                }
                placeholder="Email (optional)"
                className="rounded-lg border border-admin-outline-variant bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setAddStudentOpen(false)}
              className="px-4 py-2 rounded-lg border border-admin-outline-variant text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={addingStudents}
              className="px-4 py-2 rounded-lg bg-admin-primary text-white text-xs font-semibold disabled:opacity-60"
            >
              {addingStudents ? 'Adding...' : 'Add Students'}
            </button>
          </div>
        </form>
      </ModalWrapper>

      {/* TRANSFER STUDENT MODAL */}
      <ModalWrapper
        open={Boolean(transferTarget)}
        onClose={() => setTransferTarget(null)}
        title="Transfer Student"
        subtitle={transferTarget?.name}
        maxWidth="max-w-sm"
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Destination team</label>
            <select
              value={transferDestId}
              onChange={(e) => setTransferDestId(e.target.value)}
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            >
              {activeTeams
                .filter((t) => t.id !== selectedTeam?.id)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setTransferTarget(null)}
              className="px-4 py-2 rounded-lg border border-admin-outline-variant text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (transferTarget && selectedTeam && transferDestId) {
                  transferStudent(transferTarget.id, selectedTeam.id, transferDestId);
                }
                setTransferTarget(null);
              }}
              className="px-4 py-2 rounded-lg bg-admin-primary text-white text-xs font-semibold"
            >
              Transfer
            </button>
          </div>
        </div>
      </ModalWrapper>

      {/* REMOVE STUDENT MODAL */}
      <ModalWrapper
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        title="Remove Student"
        maxWidth="max-w-sm"
      >
        <p className="text-sm text-admin-ink-variant">
          Remove <strong>{removeTarget?.name}</strong> from{' '}
          <strong>{selectedTeam?.name}</strong>?
        </p>
        <div className="flex justify-end gap-2 mt-4">
          <button
            type="button"
            onClick={() => setRemoveTarget(null)}
            className="px-4 py-2 rounded-lg border border-admin-outline-variant text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (removeTarget && selectedTeam) {
                removeStudentFromTeam(removeTarget.id, selectedTeam.id);
              }
              setRemoveTarget(null);
            }}
            className="px-4 py-2 rounded-lg bg-error text-white text-xs font-semibold"
          >
            Remove
          </button>
        </div>
      </ModalWrapper>

      {/* STUDENT PROFILE MODAL */}
      <ModalWrapper
        open={Boolean(profileStudent)}
        onClose={() => setProfileStudent(null)}
        title={profileStudent?.name || ''}
        subtitle={profileStudent?.email}
        maxWidth="max-w-xl"
      >
        {profileStudent && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-admin-navy-container text-admin-on-navy">
                Student
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-admin-surface-low text-admin-ink">
                Active Group:{' '}
                {selectedTeam?.name ||
                  activeTeams.find((t) => profileStudent.groupIds.includes(t.id))
                    ?.name ||
                  'Unassigned'}
              </span>
            </div>

            {(() => {
              const stuTalks = data.talks.filter(
                (t) => t.requesterId === profileStudent.id
              ).length;
              const stuWikis = data.wikiProposals.filter(
                (w) => w.authorId === profileStudent.id
              ).length;
              const stuSubs = data.submissions.filter(
                (s) => s.studentId === profileStudent.id
              );

              return (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-admin-surface-low p-3">
                      <span className="font-admin-mono text-xl font-bold block tabular-nums">
                        {stuTalks}
                      </span>
                      <span className="text-xs text-admin-ink-variant">
                        Talk Requests
                      </span>
                    </div>
                    <div className="rounded-xl bg-admin-surface-low p-3">
                      <span className="font-admin-mono text-xl font-bold block tabular-nums">
                        {stuWikis}
                      </span>
                      <span className="text-xs text-admin-ink-variant">
                        Wiki Proposals
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-admin-headline text-sm font-bold text-admin-ink">
                      Assigned Tasks ({stuSubs.length})
                    </h4>
                    {stuSubs.length === 0 ? (
                      <p className="text-xs text-admin-ink-variant">
                        No task submissions recorded yet.
                      </p>
                    ) : (
                      stuSubs.map((sub) => {
                        const taskObj = data.tasks.find((t) => t.id === sub.taskId);
                        return (
                          <div
                            key={sub.id}
                            className="rounded-xl border border-admin-outline-variant bg-admin-surface p-3 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div>
                              <p className="text-sm font-semibold text-admin-ink">
                                {taskObj?.title || 'Task'}
                              </p>
                              {sub.link && (
                                <a
                                  href={sub.link}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-xs text-admin-primary hover:underline block"
                                >
                                  {sub.link}
                                </a>
                              )}
                            </div>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                sub.status === 'Approved'
                                  ? 'bg-success-container text-on-success-container'
                                  : 'bg-warning-container text-on-warning-container'
                              }`}
                            >
                              {sub.status}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </ModalWrapper>

      {/* DECLINE TALKUP MODAL */}
      <ModalWrapper
        open={Boolean(declineTarget)}
        onClose={() => setDeclineTarget(null)}
        title="Decline TalkUp"
        subtitle={declineTarget?.topic}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!declineReason.trim()) return;
            declineTalkUp(declineTarget.id, declineReason.trim());
            setDeclineTarget(null);
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">
              Reason for declining (visible to student) *
            </label>
            <textarea
              rows={3}
              required
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Explain why this TalkUp cannot be scheduled right now..."
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeclineTarget(null)}
              className="px-4 py-2 rounded-lg border border-admin-outline-variant text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-error text-white text-xs font-semibold"
            >
              Confirm Decline
            </button>
          </div>
        </form>
      </ModalWrapper>

      {/* EDIT ADMIN PROFILE MODAL */}
      <ModalWrapper
        open={adminProfileOpen}
        onClose={() => setAdminProfileOpen(false)}
        title="Edit Admin Profile"
        subtitle={adminProfile?.email || 'admin@g2r2.edu'}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (savingAdminProfile) return;
            setAdminProfileError('');
            setSavingAdminProfile(true);
            try {
              const res = await updateAdminProfile(adminForm);
              if (!res?.ok) {
                setAdminProfileError(res?.error || 'Could not update profile.');
              } else {
                setAdminProfileOpen(false);
              }
            } finally {
              setSavingAdminProfile(false);
            }
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={adminForm.name}
              onChange={(e) => setAdminForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Role / Title *</label>
            <input
              type="text"
              required
              value={adminForm.title}
              onChange={(e) => setAdminForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g., Program Director"
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Admin Sign-In Email *</label>
            <input
              type="email"
              required
              value={adminForm.email}
              onChange={(e) => setAdminForm((p) => ({ ...p, email: e.target.value }))}
              className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-sm"
            />
          </div>

          <div className="pt-2 border-t border-admin-outline-variant space-y-2.5">
            <span className="block text-xs font-semibold text-admin-ink">
              Change Password (optional)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  value={adminForm.currentPassword}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, currentPassword: e.target.value }))
                  }
                  placeholder="Required if changing password"
                  className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  New Password (min 6 chars)
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={adminForm.newPassword}
                  onChange={(e) =>
                    setAdminForm((p) => ({ ...p, newPassword: e.target.value }))
                  }
                  placeholder="Leave blank to keep current"
                  className="w-full rounded-lg border border-admin-outline-variant bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>

          {adminProfileError && (
            <div className="rounded-lg bg-error-container text-on-error-container px-3 py-2 text-xs font-medium">
              {adminProfileError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAdminProfileOpen(false)}
              className="px-4 py-2 rounded-lg border border-admin-outline-variant text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingAdminProfile}
              className="px-4 py-2 rounded-lg bg-admin-primary text-white text-xs font-semibold disabled:opacity-60"
            >
              {savingAdminProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </ModalWrapper>
    </div>
  );
}
