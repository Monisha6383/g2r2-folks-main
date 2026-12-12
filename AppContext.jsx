import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ALL_TEAM_CATALOG,
  INITIAL_BUILDS,
  INITIAL_JOBS,
  INITIAL_MEETUPS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SKILLS,
  INITIAL_STUDENTS,
  INITIAL_SUBMISSIONS,
  INITIAL_TALKS,
  INITIAL_TASKS,
  INITIAL_WIKIS,
  INITIAL_WIKI_PROPOSALS,
} from '../data/seedData';
import { supabase } from '../lib/supabaseClient';
import {
  fetchAllWorkspaceData,
  mapLoginLogFromRow,
  mapStudentFromRow,
  mapTeamFromRow,
} from '../lib/supabaseDb';

const LS_KEYS = {
  role: 'g2r2_auth_role',
  studentId: 'g2r2_student_id',
  leadGroupId: 'g2r2_lead_group_id',
  activeGroupId: 'g2r2_active_group',
  adminToken: 'g2r2_admin_token',
  adminProfile: 'g2r2_admin_profile',
};

function getInitials(name) {
  const parts = String(name || 'U')
    .trim()
    .split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'GF';
}

function buildEmptyState() {
  return {
    teams: ALL_TEAM_CATALOG,
    students: INITIAL_STUDENTS,
    skills: INITIAL_SKILLS,
    tasks: INITIAL_TASKS,
    submissions: INITIAL_SUBMISSIONS,
    builds: INITIAL_BUILDS,
    jobs: INITIAL_JOBS,
    meetups: INITIAL_MEETUPS,
    talks: INITIAL_TALKS,
    wikis: INITIAL_WIKIS,
    wikiProposals: INITIAL_WIKI_PROPOSALS,
    notifications: INITIAL_NOTIFICATIONS,
    loginLogs: [],
    registrationLogs: [],
  };
}

function toLeadEmail(leadName) {
  const slug = String(leadName || 'lead')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  return `${slug || 'lead'}@g2r2.edu`;
}

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function expandRegisterTokens(registerNosText) {
  const tokens = [];
  if (!String(registerNosText || '').trim()) return tokens;
  const rawParts = String(registerNosText)
    .split(/[\s,;]+/)
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);

  rawParts.forEach((part) => {
    const rangeMatch = part.match(/^([A-Z0-9]*?)(\d+)-([A-Z0-9]*?)(\d+)$/);
    if (rangeMatch) {
      const [, p1, s1, p2, s2] = rangeMatch;
      const start = parseInt(s1, 10);
      const end = parseInt(s2, 10);
      const prefix = p1 || p2;
      if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start && end - start <= 200) {
        const padLen = s1.length;
        for (let n = start; n <= end; n += 1) {
          tokens.push(`${prefix}${String(n).padStart(padLen, '0')}`);
        }
        return;
      }
    }
    tokens.push(part);
  });
  return Array.from(new Set(tokens));
}

function readLs(key) {
  try {
    const val = localStorage.getItem(key);
    return val && val !== 'null' && val !== 'undefined' ? val : null;
  } catch {
    return null;
  }
}

function readJsonLs(key) {
  const raw = readLs(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [data, setData] = useState(buildEmptyState);
  const [dbLoading, setDbLoading] = useState(true);
  const [dbSyncing, setDbSyncing] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);
  const [dbError, setDbError] = useState('');

  const [authRole, setAuthRole] = useState(() => readLs(LS_KEYS.role));
  const [currentStudentId, setCurrentStudentId] = useState(() =>
    readLs(LS_KEYS.studentId)
  );
  const [adminToken, setAdminToken] = useState(() => readLs(LS_KEYS.adminToken));
  const [adminProfile, setAdminProfile] = useState(() =>
    readJsonLs(LS_KEYS.adminProfile)
  );
  const [activeGroupId, setActiveGroupId] = useState(() => {
    try {
      const urlParam = new URLSearchParams(window.location.search).get('group');
      return urlParam || readLs(LS_KEYS.activeGroupId);
    } catch {
      return null;
    }
  });

  const [studentPage, setStudentPage] = useState('overview');
  const [studentHubTab, setStudentHubTab] = useState('meetups');
  const [redirectNotice, setRedirectNotice] = useState(false);

  const [leadGroupId, setLeadGroupId] = useState(() =>
    readLs(LS_KEYS.leadGroupId)
  );
  const [leadPage, setLeadPage] = useState('dashboard');
  const [leadMeetupsTab, setLeadMeetupsTab] = useState('meetups');

  const [adminPage, setAdminPage] = useState('teams');
  const [adminHubTab, setAdminHubTab] = useState('calendar');

  const [toast, setToast] = useState(null);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  const showToast = useCallback((message, tone = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  }, []);

  const refreshData = useCallback(
    async (silent = true) => {
      try {
        setDbSyncing(true);
        setDbError('');
        const fresh = await fetchAllWorkspaceData();
        setData(fresh);
        setDbConnected(true);
        if (!silent) {
          showToast('Database synced with Supabase.');
        }
        return fresh;
      } catch (err) {
        const msg = err?.message || 'Unable to sync with Supabase database.';
        setDbConnected(false);
        setDbError(msg);
        if (!silent) {
          showToast(msg, 'error');
        }
        return null;
      } finally {
        setDbLoading(false);
        setDbSyncing(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    refreshData(true);
  }, [refreshData]);

  // Persist auth pointers in localStorage
  useEffect(() => {
    try {
      if (authRole) localStorage.setItem(LS_KEYS.role, authRole);
      else localStorage.removeItem(LS_KEYS.role);
    } catch {
      // ignore
    }
  }, [authRole]);

  useEffect(() => {
    try {
      if (currentStudentId) localStorage.setItem(LS_KEYS.studentId, currentStudentId);
      else localStorage.removeItem(LS_KEYS.studentId);
    } catch {
      // ignore
    }
  }, [currentStudentId]);

  useEffect(() => {
    try {
      if (leadGroupId) localStorage.setItem(LS_KEYS.leadGroupId, leadGroupId);
      else localStorage.removeItem(LS_KEYS.leadGroupId);
    } catch {
      // ignore
    }
  }, [leadGroupId]);

  useEffect(() => {
    try {
      if (adminToken) localStorage.setItem(LS_KEYS.adminToken, adminToken);
      else localStorage.removeItem(LS_KEYS.adminToken);
    } catch {
      // ignore
    }
  }, [adminToken]);

  useEffect(() => {
    try {
      if (adminProfile) {
        localStorage.setItem(LS_KEYS.adminProfile, JSON.stringify(adminProfile));
      } else {
        localStorage.removeItem(LS_KEYS.adminProfile);
      }
    } catch {
      // ignore
    }
  }, [adminProfile]);

  useEffect(() => {
    try {
      if (activeGroupId) {
        localStorage.setItem(LS_KEYS.activeGroupId, activeGroupId);
        const url = new URL(window.location.href);
        url.searchParams.set('group', activeGroupId);
        window.history.replaceState({}, '', url.toString());
      } else {
        localStorage.removeItem(LS_KEYS.activeGroupId);
        const url = new URL(window.location.href);
        url.searchParams.delete('group');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // ignore
    }
  }, [activeGroupId]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  const promptInstall = async () => {
    if (!deferredPrompt) {
      showToast('Use browser menu → "Install app" or "Add to Home Screen".', 'info');
      return;
    }
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice?.outcome === 'accepted') {
      showToast('g2r2 folks installed as a standalone app.');
    }
    setDeferredPrompt(null);
  };

  const currentStudent = useMemo(
    () => data.students.find((s) => s.id === currentStudentId) || null,
    [data.students, currentStudentId]
  );

  const studentGroups = useMemo(
    () => data.teams.filter((t) => !t.archived),
    [data.teams]
  );

  const fallbackTeamId = useMemo(
    () =>
      activeGroupId ||
      currentStudent?.groupIds?.[0] ||
      data.teams.find((t) => !t.archived)?.id ||
      null,
    [activeGroupId, currentStudent, data.teams]
  );

  const activeGroup = useMemo(
    () => data.teams.find((t) => t.id === activeGroupId && !t.archived) || null,
    [data.teams, activeGroupId]
  );

  const leadGroup = useMemo(
    () => data.teams.find((t) => t.id === leadGroupId && !t.archived) || null,
    [data.teams, leadGroupId]
  );

  // If a student session is restored but they were deleted/suspended in DB, sign out cleanly
  useEffect(() => {
    if (!dbLoading && authRole === 'student' && currentStudentId && !currentStudent && dbConnected) {
      setAuthRole(null);
      setCurrentStudentId(null);
      setActiveGroupId(null);
    }
  }, [dbLoading, authRole, currentStudentId, currentStudent, dbConnected]);

  // Auth Actions (backed by Supabase RPCs)
  const registerStudent = async ({
    fullName,
    email,
    password,
    primaryTeamId,
    secondaryTeamId,
  }) => {
    const id = `stu-${Date.now()}`;
    const groupIds = [];
    if (primaryTeamId) groupIds.push(primaryTeamId);
    if (secondaryTeamId && secondaryTeamId !== 'none' && secondaryTeamId !== primaryTeamId) {
      groupIds.push(secondaryTeamId);
    }
    const cleanSlug = fullName.toLowerCase().replace(/[^a-z0-9]+/g, '.') || 'student';
    const studentEmail =
      String(email || '').trim().toLowerCase() || `${cleanSlug}@g2r2.edu`;

    const { data: res, error } = await supabase.rpc('app_register_student', {
      p_id: id,
      p_name: fullName.trim(),
      p_initials: getInitials(fullName),
      p_email: studentEmail,
      p_password: password || '',
      p_group_ids: groupIds,
    });

    if (error || !res?.ok) {
      const msg = error?.message || res?.error || 'Could not create student account.';
      return { ok: false, error: msg };
    }

    const mapped = mapStudentFromRow(res.student);
    const logEntry = mapLoginLogFromRow({
      id: `reg-${Date.now()}`,
      student_id: mapped.id,
      student_name: mapped.name,
      student_email: mapped.email,
      event_type: 'signup',
      teams: mapped.groupIds,
      created_at: new Date().toISOString(),
    });

    setData((prev) => ({
      ...prev,
      students: [mapped, ...prev.students.filter((s) => s.id !== mapped.id)],
      loginLogs: [logEntry, ...prev.loginLogs],
      registrationLogs: [logEntry, ...prev.registrationLogs],
    }));
    setCurrentStudentId(mapped.id);
    setAuthRole('student');
    setActiveGroupId(null);
    setStudentPage('tasks');
    await refreshData(true);
    showToast('Account saved to database and logged in Admin Portal.');
    return { ok: true, student: mapped };
  };

  const signInWithCredentials = async (identifierInput, passwordInput) => {
    const ident = String(identifierInput || '').trim().toLowerCase();
    const pass = String(passwordInput || '');
    if (!ident || !pass) {
      return { ok: false, error: 'Please enter your email and password.' };
    }

    const { data: res, error } = await supabase.rpc('app_sign_in', {
      p_identifier: ident,
      p_password: pass,
    });

    if (error) {
      return {
        ok: false,
        error: error.message || 'Database connection error while signing in.',
      };
    }

    if (!res?.ok) {
      return {
        ok: false,
        error: res?.error || 'Invalid credentials. Check your email and password.',
      };
    }

    if (res.role === 'admin') {
      setAdminToken(res.adminToken);
      setAdminProfile(res.admin);
      setAuthRole('admin');
      setAdminPage('teams');
      await refreshData(true);
      showToast(`Signed in as ${res.admin?.name || 'Program Admin'}.`);
      return { ok: true, role: 'admin' };
    }

    if (res.role === 'lead') {
      setAuthRole('lead');
      setLeadGroupId(res.teamId);
      setLeadPage('dashboard');
      await refreshData(true);
      showToast(`Signed in to ${res.teamName}.`);
      return { ok: true, role: 'lead' };
    }

    if (res.role === 'student') {
      const mapped = mapStudentFromRow(res.student);
      setCurrentStudentId(mapped.id);
      setAuthRole('student');
      setActiveGroupId(null);
      setStudentPage('tasks');
      await refreshData(true);
      showToast(`Welcome back, ${mapped.name}.`);
      return { ok: true, role: 'student' };
    }

    return { ok: false, error: 'Invalid credentials.' };
  };

  const signOut = () => {
    const tokenToRevoke = adminToken;
    try {
      localStorage.removeItem(LS_KEYS.role);
      localStorage.removeItem(LS_KEYS.studentId);
      localStorage.removeItem(LS_KEYS.leadGroupId);
      localStorage.removeItem(LS_KEYS.activeGroupId);
      localStorage.removeItem(LS_KEYS.adminToken);
      localStorage.removeItem(LS_KEYS.adminProfile);
    } catch {
      // ignore
    }
    setAuthRole(null);
    setAdminToken(null);
    setAdminProfile(null);
    setCurrentStudentId(null);
    setLeadGroupId(null);
    setActiveGroupId(null);
    setStudentPage('overview');
    setLeadPage('dashboard');
    setAdminPage('teams');

    if (tokenToRevoke) {
      Promise.resolve(
        supabase.rpc('app_admin_sign_out', { p_admin_token: tokenToRevoke })
      ).catch(() => {});
    }
  };

  // Student Workspace Navigation
  const selectGroup = (groupId, targetPage = 'tasks') => {
    setActiveGroupId(groupId);
    setStudentPage(targetPage);
    setRedirectNotice(false);
  };

  const clearGroupToOverview = (withRedirectBanner = false) => {
    setActiveGroupId(null);
    setStudentPage('overview');
    setRedirectNotice(withRedirectBanner);
  };

  const markAllNotificationsRead = async () => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    await supabase.from('notifications').update({ read: true }).neq('read', true);
  };

  const submitTaskEvidence = async ({ taskId, groupId, link, images, notes }) => {
    if (!currentStudent) return;
    const taskObj = data.tasks.find((t) => t.id === taskId);
    const targetGroupId = groupId || taskObj?.groupId || fallbackTeamId;
    if (!targetGroupId) return;
    const existing = data.submissions.find(
      (s) => s.taskId === taskId && s.studentId === currentStudent.id
    );
    const nextVer = existing
      ? `v${parseInt(existing.version.replace('v', ''), 10) + 1}`
      : 'v1';
    const subId = existing ? existing.id : `sub-${Date.now()}`;
    const today = todayIsoDate();

    const dbPayload = {
      id: subId,
      task_id: taskId,
      group_id: targetGroupId,
      student_id: currentStudent.id,
      student_name: currentStudent.name,
      student_initials: currentStudent.initials,
      version: nextVer,
      status: 'Submitted',
      link: link || '',
      images: images || [],
      notes: notes || '',
      lead_note: '',
      submitted_at: today,
    };

    const { error } = await supabase.from('submissions').upsert(dbPayload);
    if (error) {
      showToast(`Failed to save submission: ${error.message}`, 'error');
      return;
    }

    const newSub = {
      id: subId,
      taskId,
      groupId: targetGroupId,
      studentId: currentStudent.id,
      studentName: currentStudent.name,
      studentInitials: currentStudent.initials,
      version: nextVer,
      status: 'Submitted',
      link: link || '',
      images: images || [],
      notes: notes || '',
      leadNote: '',
      submittedAt: today,
    };

    setData((prev) => ({
      ...prev,
      submissions: existing
        ? prev.submissions.map((s) => (s.id === existing.id ? newSub : s))
        : [newSub, ...prev.submissions],
    }));
    showToast('Evidence saved to database for Team Lead & Admin review.');
  };

  const publishBuild = async ({ title, link, techStack, groupId }) => {
    const targetGroupId = groupId || fallbackTeamId;
    if (!targetGroupId || !currentStudent) return;
    const id = `build-${Date.now()}`;
    const today = todayIsoDate();
    const { error } = await supabase.from('builds').insert({
      id,
      group_id: targetGroupId,
      student_id: currentStudent.id,
      student_name: currentStudent.name,
      title,
      link: link || '',
      tech_stack: techStack || '',
      date: today,
    });
    if (error) {
      showToast(`Failed to publish build: ${error.message}`, 'error');
      return;
    }
    const item = {
      id,
      groupId: targetGroupId,
      studentId: currentStudent.id,
      studentName: currentStudent.name,
      title,
      link: link || '',
      techStack: techStack || '',
      date: today,
    };
    setData((prev) => ({ ...prev, builds: [item, ...prev.builds] }));
    showToast('Build published to database & team showcase.');
  };

  const deleteBuild = async (buildId) => {
    const { error } = await supabase.from('builds').delete().eq('id', buildId);
    if (error) {
      showToast(`Failed to delete build: ${error.message}`, 'error');
      return;
    }
    setData((prev) => ({
      ...prev,
      builds: prev.builds.filter((b) => b.id !== buildId),
    }));
    showToast('Build removed from your showcase.', 'info');
  };

  const rsvpMeetup = async (meetupId, status) => {
    if (!currentStudent) return;
    const target = data.meetups.find((m) => m.id === meetupId);
    if (!target) return;
    const nextRsvps = { ...(target.rsvps || {}), [currentStudent.id]: status };
    const { error } = await supabase
      .from('meetups')
      .update({ rsvps: nextRsvps })
      .eq('id', meetupId);
    if (error) {
      showToast(`Failed to update RSVP: ${error.message}`, 'error');
      return;
    }
    setData((prev) => ({
      ...prev,
      meetups: prev.meetups.map((m) =>
        m.id === meetupId ? { ...m, rsvps: nextRsvps } : m
      ),
    }));
    showToast(`RSVP updated: ${status}`);
  };

  const submitTalkRequest = async ({ topic, preferredSpeaker, reason, groupId }) => {
    const targetGroupId = groupId || fallbackTeamId;
    const targetGroup = data.teams.find((t) => t.id === targetGroupId);
    if (!targetGroup || !currentStudent) return;
    const id = `talk-${Date.now()}`;
    const requestedAt = `${todayIsoDate()} · Just now`;
    const newTalk = {
      id,
      groupId: targetGroup.id,
      teamName: targetGroup.name,
      requesterId: currentStudent.id,
      requesterName: currentStudent.name,
      topic,
      preferredSpeaker: preferredSpeaker || 'Open to Lead suggestion',
      reason,
      status: 'Pending',
      votes: [currentStudent.id],
      proposedDate: '',
      scheduledDate: '',
      scheduledTime: '',
      meetingLink: '',
      leadNote: '',
      adminDeclineReason: '',
      requestedAt,
      ratings: {},
    };
    const { error } = await supabase.from('talks').insert({
      id,
      group_id: newTalk.groupId,
      team_name: newTalk.teamName,
      requester_id: newTalk.requesterId,
      requester_name: newTalk.requesterName,
      topic: newTalk.topic,
      preferred_speaker: newTalk.preferredSpeaker,
      reason: newTalk.reason,
      status: newTalk.status,
      votes: newTalk.votes,
      proposed_date: '',
      scheduled_date: '',
      scheduled_time: '',
      meeting_link: '',
      lead_note: '',
      admin_decline_reason: '',
      requested_at: requestedAt,
      ratings: {},
    });
    if (error) {
      showToast(`Failed to submit talk request: ${error.message}`, 'error');
      return;
    }
    setData((prev) => ({ ...prev, talks: [newTalk, ...prev.talks] }));
    showToast('Talk request saved and submitted to your Team Lead.');
  };

  const toggleTalkVote = async (talkId) => {
    if (!currentStudent) return;
    const target = data.talks.find((t) => t.id === talkId);
    if (!target) return;
    const has = target.votes.includes(currentStudent.id);
    const nextVotes = has
      ? target.votes.filter((id) => id !== currentStudent.id)
      : [...target.votes, currentStudent.id];

    const { error } = await supabase
      .from('talks')
      .update({ votes: nextVotes })
      .eq('id', talkId);
    if (error) {
      showToast(`Failed to update vote: ${error.message}`, 'error');
      return;
    }
    setData((prev) => ({
      ...prev,
      talks: prev.talks.map((t) => (t.id === talkId ? { ...t, votes: nextVotes } : t)),
    }));
  };

  const rateCompletedTalk = async (talkId, stars, comment) => {
    if (!currentStudent) return;
    const target = data.talks.find((t) => t.id === talkId);
    if (!target) return;
    const nextRatings = {
      ...(target.ratings || {}),
      [currentStudent.id]: { stars, comment },
    };
    const { error } = await supabase
      .from('talks')
      .update({ ratings: nextRatings })
      .eq('id', talkId);
    if (error) {
      showToast(`Failed to save rating: ${error.message}`, 'error');
      return;
    }
    setData((prev) => ({
      ...prev,
      talks: prev.talks.map((t) =>
        t.id === talkId ? { ...t, ratings: nextRatings } : t
      ),
    }));
    showToast('Thank you for rating this session.');
  };

  const submitWikiProposal = async ({ summary, contentText, groupId }) => {
    const targetGroupId = groupId || fallbackTeamId;
    if (!targetGroupId || !currentStudent) return;
    const currentWiki = data.wikis[targetGroupId] || { revision: 'rev-1' };
    const proposedGuidelines = contentText
      .split('\n')
      .map((line) => line.replace(/^\d+[\).\s]+/, '').trim())
      .filter(Boolean);
    const id = `wp-${Date.now()}`;
    const today = todayIsoDate();
    const proposal = {
      id,
      groupId: targetGroupId,
      authorId: currentStudent.id,
      authorName: currentStudent.name,
      baseRevision: currentWiki.revision,
      summary,
      proposedGuidelines,
      status: 'pending',
      leadNote: '',
      createdAt: today,
    };
    const { error } = await supabase.from('wiki_proposals').insert({
      id,
      group_id: proposal.groupId,
      author_id: proposal.authorId,
      author_name: proposal.authorName,
      base_revision: proposal.baseRevision,
      summary: proposal.summary,
      proposed_guidelines: proposal.proposedGuidelines,
      status: 'pending',
      lead_note: '',
      created_at_label: today,
    });
    if (error) {
      showToast(`Failed to submit wiki proposal: ${error.message}`, 'error');
      return;
    }
    setData((prev) => ({
      ...prev,
      wikiProposals: [proposal, ...prev.wikiProposals],
    }));
    showToast('Wiki edit proposal saved for Lead & Admin visibility.');
  };

  // Lead Actions
  const syncSkillsFromTags = async (prevSkills, groupId, tags) => {
    const existingNames = new Set(
      prevSkills.filter((s) => s.groupId === groupId).map((s) => s.name.toLowerCase())
    );
    const added = [];
    tags.forEach((rawTag) => {
      const clean = rawTag.trim();
      if (!clean || existingNames.has(clean.toLowerCase())) return;
      existingNames.add(clean.toLowerCase());
      added.push({
        id: `sk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        groupId,
        name: clean,
        category: 'Synced from Jobs',
        description: `Automatically synced from job role tags in ${groupId}.`,
        status: 'Active',
        history: [`Synced from Jobs module on ${todayIsoDate()}`],
      });
    });

    if (added.length > 0) {
      await supabase.from('skills').insert(
        added.map((s) => ({
          id: s.id,
          group_id: s.groupId,
          name: s.name,
          category: s.category,
          description: s.description,
          status: s.status,
          history: s.history,
        }))
      );
    }
    return added;
  };

  const saveJob = async (jobInput, editingId = null) => {
    if (!leadGroupId) return;
    const normalizedTags = Array.from(
      new Set(
        String(jobInput.skillsText || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );
    const jobId = editingId || `job-${Date.now()}`;
    const payload = {
      id: jobId,
      groupId: leadGroupId,
      title: jobInput.title,
      company: jobInput.company,
      location: jobInput.location,
      type: jobInput.type,
      link: jobInput.link,
      description: jobInput.description,
      skills: normalizedTags,
    };

    const { error } = await supabase.from('jobs').upsert({
      id: payload.id,
      group_id: payload.groupId,
      title: payload.title,
      company: payload.company,
      location: payload.location,
      type: payload.type,
      link: payload.link,
      description: payload.description,
      skills: payload.skills,
    });

    if (error) {
      showToast(`Failed to save job: ${error.message}`, 'error');
      return;
    }

    const addedSkills = await syncSkillsFromTags(data.skills, leadGroupId, normalizedTags);

    setData((prev) => ({
      ...prev,
      jobs: editingId
        ? prev.jobs.map((j) => (j.id === editingId ? payload : j))
        : [payload, ...prev.jobs],
      skills: addedSkills.length ? [...prev.skills, ...addedSkills] : prev.skills,
    }));
    showToast(editingId ? 'Job post updated & skills synced.' : 'Job post added & skills synced.');
  };

  const deleteJob = async (jobId) => {
    const { error } = await supabase.from('jobs').delete().eq('id', jobId);
    if (error) {
      showToast(`Failed to delete job: ${error.message}`, 'error');
      return;
    }
    setData((prev) => ({ ...prev, jobs: prev.jobs.filter((j) => j.id !== jobId) }));
    showToast('Job post deleted.', 'info');
  };

  const addSkill = async ({ name, category, description }) => {
    if (!leadGroupId) return;
    const id = `sk-${Date.now()}`;
    const item = {
      id,
      groupId: leadGroupId,
      name: name.trim(),
      category: category.trim() || 'Core',
      description: description.trim(),
      status: 'Active',
      history: [`Added to group catalog on ${todayIsoDate()}`],
    };
    const { error } = await supabase.from('skills').insert({
      id: item.id,
      group_id: item.groupId,
      name: item.name,
      category: item.category,
      description: item.description,
      status: item.status,
      history: item.history,
    });
    if (error) {
      showToast(`Failed to add skill: ${error.message}`, 'error');
      return;
    }
    setData((prev) => ({ ...prev, skills: [item, ...prev.skills] }));
    showToast(`Skill "${item.name}" added.`);
  };

  const renameSkill = async (skillId, newName) => {
    if (!newName.trim()) return;
    const target = data.skills.find((s) => s.id === skillId);
    if (!target) return;
    const nextHistory = [
      `Renamed from "${target.name}" on ${todayIsoDate()}`,
      ...(target.history || []),
    ];
    const { error } = await supabase
      .from('skills')
      .update({ name: newName.trim(), history: nextHistory })
      .eq('id', skillId);
    if (error) {
      showToast(`Failed to rename skill: ${error.message}`, 'error');
      return;
    }
    setData((prev) => ({
      ...prev,
      skills: prev.skills.map((s) =>
        s.id === skillId ? { ...s, name: newName.trim(), history: nextHistory } : s
      ),
    }));
    showToast('Skill renamed.');
  };

  const createTask = async (taskInput) => {
    if (!leadGroupId) return;
    const id = `task-${Date.now()}`;
    const today = todayIsoDate();
    const item = {
      id,
      groupId: leadGroupId,
      title: taskInput.title,
      type: taskInput.type,
      dueDate: taskInput.dueDate,
      instructions: taskInput.instructions,
      linkedSkills: taskInput.linkedSkills,
      referenceLinks: [],
      requireEvidence: taskInput.requireEvidence,
      createdBy: leadGroup?.leadName || 'Team Lead',
      createdAt: today,
    };
    const { error } = await supabase.from('tasks').insert({
      id: item.id,
      group_id: item.groupId,
      title: item.title,
      type: item.type,
      due_date: item.dueDate,
      instructions: item.instructions,
      linked_skills: item.linkedSkills,
      reference_links: item.referenceLinks,
      require_evidence: item.requireEvidence,
      created_by: item.createdBy,
      created_at_label: today,
    });
    if (error) {
      showToast(`Failed to create task: ${error.message}`, 'error');
      return;
    }
    setData((prev) => ({ ...prev, tasks: [item, ...prev.tasks] }));
    showToast(`${taskInput.type} published to team workspace.`);
  };

  const reviewSubmission = async (submissionId, status, leadNote) => {
    const { error } = await supabase
      .from('submissions')
      .update({ status, lead_note: leadNote })
      .eq('id', submissionId);
    if (error) {
      showToast(`Failed to review submission: ${error.message}`, 'error');
      return;
    }
    setData((prev) => ({
      ...prev,
      submissions: prev.submissions.map((s) =>
        s.id === submissionId ? { ...s, status, leadNote } : s
      ),
    }));
    showToast(`Submission marked as ${status}.`);
  };

  const scheduleMeetup = async ({ title, location, date, time, meetingLink }) => {
    if (!leadGroupId) return;
    const id = `meet-${Date.now()}`;
    const format = meetingLink ? 'Online' : 'In-person';
    const item = {
      id,
      groupId: leadGroupId,
      teamName: leadGroup?.name || 'Team',
      leadName: leadGroup?.leadName || 'Team Lead',
      title,
      description: `Cohort meetup led by ${leadGroup?.leadName || 'Team Lead'}.`,
      date,
      time: time || '05:00 PM',
      startAt: `${date}T17:00:00`,
      endAt: `${date}T18:00:00`,
      format,
      location: location || 'Online Room',
      meetingLink: meetingLink || '',
      linkEnabled: Boolean(meetingLink),
      status: 'Scheduled',
      notes: '',
      rsvps: {},
      attendance: {},
    };
    const { error } = await supabase.from('meetups').insert({
      id: item.id,
      group_id: item.groupId,
      team_name: item.teamName,
      lead_name: item.leadName,
      title: item.title,
      description: item.description,
      date: item.date,
      time: item.time,
      start_at: item.startAt,
      end_at: item.endAt,
      format: item.format,
      location: item.location,
      meeting_link: item.meetingLink,
      link_enabled: item.linkEnabled,
      status: item.status,
      notes: item.notes,
      rsvps: {},
      attendance: {},
    });
    if (error) {
      showToast(`Failed to schedule meetup: ${error.message}`, 'error');
      return;
    }
    setData((prev) => ({ ...prev, meetups: [item, ...prev.meetups] }));
    showToast('Meetup scheduled on calendar.');
  };

  const updateMeetup = async (meetupId, patch) => {
    const dbPatch = {};
    if ('linkEnabled' in patch) dbPatch.link_enabled = patch.linkEnabled;
    if ('meetingLink' in patch) dbPatch.meeting_link = patch.meetingLink;
    if ('attendance' in patch) dbPatch.attendance = patch.attendance;
    if ('notes' in patch) dbPatch.notes = patch.notes;
    if ('status' in patch) dbPatch.status = patch.status;
    if ('rsvps' in patch) dbPatch.rsvps = patch.rsvps;

    const { error } = await supabase
      .from('meetups')
      .update(dbPatch)
      .eq('id', meetupId);
    if (error) {
      showToast(`Failed to update meetup: ${error.message}`, 'error');
      return;
    }
    setData((prev) => ({
      ...prev,
      meetups: prev.meetups.map((m) => (m.id === meetupId ? { ...m, ...patch } : m)),
    }));
    showToast('Meetup updated.');
  };

  const cancelMeetup = async (meetupId) => {
    const { error } = await supabase.from('meetups').delete().eq('id', meetupId);
    if (error) {
      showToast(`Failed to cancel meetup: ${error.message}`, 'error');
      return;
    }
    setData((prev) => ({
      ...prev,
      meetups: prev.meetups.filter((m) => m.id !== meetupId),
    }));
    showToast('Meetup cancelled.', 'info');
  };

  const createLeadTalk = async ({ topic, preferredSpeaker, reason, proposedDate }) => {
    if (!leadGroupId) return;
    const id = `talk-${Date.now()}`;
    const requestedAt = `${todayIsoDate()} · Just now`;
    const item = {
      id,
      groupId: leadGroupId,
      teamName: leadGroup?.name || 'Team',
      requesterId: 'lead',
      requesterName: `${leadGroup?.leadName || 'Team Lead'} (Lead)`,
      topic,
      preferredSpeaker: preferredSpeaker || leadGroup?.leadName || 'Team Lead',
      reason,
      status: 'Lead approved',
      votes: [],
      proposedDate,
      scheduledDate: proposedDate,
      scheduledTime: '06:00 PM',
      meetingLink: '',
      leadNote: 'Proposed by Team Lead for Admin confirmation.',
      adminDeclineReason: '',
      requestedAt,
      ratings: {},
    };
    const { error } = await supabase.from('talks').insert({
      id: item.id,
      group_id: item.groupId,
      team_name: item.teamName,
      requester_id: item.requesterId,
      requester_name: item.requesterName,
      topic: item.topic,
      preferred_speaker: item.preferredSpeaker,
      reason: item.reason,
      status: item.status,
      votes: [],
      proposed_date: item.proposedDate,
      scheduled_date: item.scheduledDate,
      scheduled_time: item.scheduledTime,
      meeting_link: '',
      lead_note: item.leadNote,
      admin_decline_reason: '',
      requested_at: requestedAt,
      ratings: {},
    });
    if (error) {
      showToast(`Failed to create talk: ${error.message}`, 'error');
      return;
    }
    setData((prev) => ({ ...prev, talks: [item, ...prev.talks] }));
    showToast('Talk sent to Admin Hub for final confirmation.');
  };

  const reviewTalkRequest = async (talkId, decision, proposedDate, leadNote) => {
    const patch =
      decision === 'approve'
        ? {
            status: 'Lead approved',
            proposed_date: proposedDate,
            scheduled_date: proposedDate,
            scheduled_time: '06:00 PM',
            lead_note: leadNote,
          }
        : { status: 'Rejected', lead_note: leadNote };

    const { error } = await supabase.from('talks').update(patch).eq('id', talkId);
    if (error) {
      showToast(`Failed to review talk request: ${error.message}`, 'error');
      return;
    }

    setData((prev) => ({
      ...prev,
      talks: prev.talks.map((t) => {
        if (t.id !== talkId) return t;
        if (decision === 'approve') {
          return {
            ...t,
            status: 'Lead approved',
            proposedDate,
            scheduledDate: proposedDate,
            scheduledTime: t.scheduledTime || '06:00 PM',
            leadNote,
          };
        }
        return { ...t, status: 'Rejected', leadNote };
      }),
    }));
    showToast(
      decision === 'approve'
        ? 'Approved and forwarded to Admin Hub TalkUps.'
        : 'Talk request rejected.',
      decision === 'approve' ? 'success' : 'info'
    );
  };

  const reviewWikiProposal = async (proposalId, decision, leadNote) => {
    const target = data.wikiProposals.find((p) => p.id === proposalId);
    if (!target) return;

    const { error: wpError } = await supabase
      .from('wiki_proposals')
      .update({ status: decision, lead_note: leadNote })
      .eq('id', proposalId);

    if (wpError) {
      showToast(`Failed to update proposal: ${wpError.message}`, 'error');
      return;
    }

    let updatedWiki = null;
    if (decision === 'approved') {
      const current = data.wikis[target.groupId] || { revision: 'rev-0', guidelines: [] };
      const revNum = parseInt(current.revision.replace('rev-', ''), 10) || 1;
      const nextRev = `rev-${revNum + 1}`;
      const updatedBy = `${leadGroup?.leadName || 'Team Lead'} (Lead)`;
      const updatedAt = todayIsoDate();

      const { error: wikiError } = await supabase.from('wikis').upsert({
        group_id: target.groupId,
        revision: nextRev,
        updated_by: updatedBy,
        updated_at: updatedAt,
        guidelines: target.proposedGuidelines,
      });

      if (wikiError) {
        showToast(`Failed to publish wiki: ${wikiError.message}`, 'error');
        return;
      }

      updatedWiki = {
        revision: nextRev,
        updatedBy,
        updatedAt,
        guidelines: target.proposedGuidelines,
      };
    }

    setData((prev) => ({
      ...prev,
      wikis: updatedWiki ? { ...prev.wikis, [target.groupId]: updatedWiki } : prev.wikis,
      wikiProposals: prev.wikiProposals.map((p) =>
        p.id === proposalId ? { ...p, status: decision, leadNote } : p
      ),
    }));
    showToast(
      decision === 'approved' ? 'Wiki proposal published as live revision.' : 'Wiki proposal rejected.',
      decision === 'approved' ? 'success' : 'info'
    );
  };

  const addStudentsBatchToTeam = async ({
    teamId,
    studentIds = [],
    registerNosText = '',
    newName = '',
    newRegisterNo = '',
    newEmail = '',
    asAdmin = false,
  }) => {
    const targetIds = new Set(studentIds);
    const uniqueRegs = expandRegisterTokens(registerNosText);
    let addedCount = 0;

    const createOrAssignOne = async ({ id, name, initials, email, registerNo }) => {
      if (asAdmin) {
        const { data: res, error } = await supabase.rpc('app_admin_add_student', {
          p_admin_token: adminToken,
          p_id: id,
          p_name: name,
          p_initials: initials,
          p_email: email,
          p_team_id: teamId || '',
          p_temp_password: registerNo || 'student123',
          p_register_no: registerNo || null,
        });
        return !error && Boolean(res?.ok);
      }
      const { data: res, error } = await supabase.rpc('app_lead_add_student', {
        p_team_id: teamId,
        p_id: id,
        p_name: name,
        p_initials: initials,
        p_email: email,
        p_register_no: registerNo || null,
      });
      return !error && Boolean(res?.ok);
    };

    if (teamId) {
      for (const sid of targetIds) {
        const stu = data.students.find((s) => s.id === sid);
        if (!stu || stu.groupIds.includes(teamId)) continue;
        const { error } = await supabase
          .from('students')
          .update({ group_ids: [...stu.groupIds, teamId] })
          .eq('id', stu.id);
        if (!error) addedCount += 1;
      }
    }

    for (const reg of uniqueRegs) {
      const existing = data.students.find(
        (s) =>
          (s.registerNo && s.registerNo.toUpperCase() === reg) ||
          s.email.toLowerCase() === reg.toLowerCase()
      );
      if (existing) {
        if (teamId && !targetIds.has(existing.id) && !existing.groupIds.includes(teamId)) {
          const { error } = await supabase
            .from('students')
            .update({ group_ids: [...existing.groupIds, teamId] })
            .eq('id', existing.id);
          if (!error) addedCount += 1;
        }
      } else {
        const ok = await createOrAssignOne({
          id: `stu-${reg.toLowerCase()}-${Date.now()}`,
          name: `Student ${reg}`,
          initials: reg.slice(-2).toUpperCase(),
          email: `${reg.toLowerCase()}@g2r2.edu`,
          registerNo: reg,
        });
        if (ok) addedCount += 1;
      }
    }

    if (newName.trim() || newRegisterNo.trim() || newEmail.trim()) {
      const cleanReg = newRegisterNo.trim().toUpperCase();
      const cleanName =
        newName.trim() || (cleanReg ? `Student ${cleanReg}` : 'Student');
      const cleanEmail =
        newEmail.trim().toLowerCase() ||
        (cleanReg ? `${cleanReg.toLowerCase()}@g2r2.edu` : '');

      const ok = await createOrAssignOne({
        id: `stu-${Date.now()}`,
        name: cleanName,
        initials: cleanReg ? cleanReg.slice(-2) : getInitials(cleanName),
        email: cleanEmail,
        registerNo: cleanReg || null,
      });
      if (ok) addedCount += 1;
      else showToast('Could not add student. Check register number or email.', 'error');
    }

    await refreshData(true);
    const teamLabel = data.teams.find((t) => t.id === teamId)?.name || 'roster';
    if (addedCount > 0) {
      showToast(
        `Added ${addedCount} student${addedCount === 1 ? '' : 's'} to ${teamLabel}.`
      );
      return { ok: true, count: addedCount };
    }
    showToast('Selected students are already in this team.', 'info');
    return { ok: true, count: 0 };
  };

  const leadAddStudentsToTeam = async (payload) => {
    if (!leadGroupId) return { ok: false, error: 'No active team.' };
    return addStudentsBatchToTeam({ ...payload, teamId: leadGroupId, asAdmin: false });
  };

  const adminAddStudents = async (payload) =>
    addStudentsBatchToTeam({ ...payload, asAdmin: true });

  const leadRemoveStudentFromTeam = async (studentId) => {
    if (!leadGroupId) return;
    const stu = data.students.find((s) => s.id === studentId);
    if (!stu) return;
    const nextGroupIds = stu.groupIds.filter((id) => id !== leadGroupId);
    const { error } = await supabase
      .from('students')
      .update({ group_ids: nextGroupIds })
      .eq('id', studentId);
    if (error) {
      showToast(`Failed to remove student: ${error.message}`, 'error');
      return;
    }
    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, groupIds: nextGroupIds } : s
      ),
    }));
    showToast(`Removed ${stu.name} from ${leadGroup?.name || 'team'}.`, 'info');
  };

  // Admin Actions
  const addTeam = async ({ name, leadName, temporaryPassword, description }) => {
    const id = `team-${Date.now()}`;
    const leadId = `lead-${Date.now()}`;
    const leadEmail = toLeadEmail(leadName);

    const { data: res, error } = await supabase.rpc('app_create_team_with_lead', {
      p_admin_token: adminToken,
      p_id: id,
      p_name: name,
      p_lead_id: leadId,
      p_lead_name: leadName,
      p_lead_email: leadEmail,
      p_temp_password: temporaryPassword || 'lead123',
      p_description: description || '',
    });

    if (error || !res?.ok) {
      showToast(error?.message || 'Failed to create team in database.', 'error');
      return;
    }

    const mapped = mapTeamFromRow(res.team);
    setData((prev) => ({ ...prev, teams: [mapped, ...prev.teams] }));
    showToast(`Team "${name}" created. Lead login: ${leadEmail}`);
  };

  const updateTeam = async (teamId, patch) => {
    const existing = data.teams.find((t) => t.id === teamId);
    const nextLeadName = patch.leadName ?? existing?.leadName ?? '';
    const nextLeadEmail = patch.leadName
      ? toLeadEmail(nextLeadName)
      : existing?.leadEmail ?? '';

    const { data: res, error } = await supabase.rpc('app_update_team_with_lead', {
      p_admin_token: adminToken,
      p_team_id: teamId,
      p_name: patch.name ?? existing?.name ?? '',
      p_lead_name: nextLeadName,
      p_lead_email: nextLeadEmail,
      p_temp_password: patch.temporaryPassword || '',
      p_description: patch.description ?? existing?.description ?? '',
    });

    if (error || !res?.ok) {
      showToast(error?.message || 'Failed to update team.', 'error');
      return;
    }

    const mapped = mapTeamFromRow(res.team);
    setData((prev) => ({
      ...prev,
      teams: prev.teams.map((t) => (t.id === teamId ? mapped : t)),
    }));
    showToast('Team details updated in database.');
  };

  const archiveTeam = async (teamId) => {
    const { error } = await supabase
      .from('teams')
      .update({ archived: true })
      .eq('id', teamId);
    if (error) {
      showToast(`Failed to archive team: ${error.message}`, 'error');
      return;
    }
    setData((prev) => ({
      ...prev,
      teams: prev.teams.map((t) => (t.id === teamId ? { ...t, archived: true } : t)),
    }));
    showToast('Team archived.', 'info');
  };

  const addStudentToTeam = async (teamId, { name, email, password }) => {
    const id = `stu-${Date.now()}`;
    const { data: res, error } = await supabase.rpc('app_admin_add_student', {
      p_admin_token: adminToken,
      p_id: id,
      p_name: name.trim(),
      p_initials: getInitials(name),
      p_email: email.trim().toLowerCase(),
      p_team_id: teamId || '',
      p_temp_password: password || 'student123',
    });

    if (error || !res?.ok) {
      showToast(error?.message || 'Failed to add student.', 'error');
      return;
    }

    const mapped = mapStudentFromRow(res.student);
    setData((prev) => {
      const exists = prev.students.some((s) => s.id === mapped.id);
      return {
        ...prev,
        students: exists
          ? prev.students.map((s) => (s.id === mapped.id ? mapped : s))
          : [mapped, ...prev.students],
      };
    });
    showToast(
      res.created
        ? `Added ${mapped.name} (initial password: ${password || 'student123'}).`
        : `Assigned ${mapped.name} to team roster.`
    );
  };

  const transferStudent = async (studentId, fromTeamId, toTeamId) => {
    const target = data.students.find((s) => s.id === studentId);
    if (!target) return;
    const filtered = target.groupIds.filter((id) => id !== fromTeamId);
    const nextGroupIds = filtered.includes(toTeamId)
      ? filtered
      : [...filtered, toTeamId];

    const { error } = await supabase
      .from('students')
      .update({ group_ids: nextGroupIds })
      .eq('id', studentId);

    if (error) {
      showToast(`Failed to transfer student: ${error.message}`, 'error');
      return;
    }

    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, groupIds: nextGroupIds } : s
      ),
    }));
    showToast('Student transferred to destination team.');
  };

  const removeStudentFromTeam = async (studentId, teamId) => {
    const target = data.students.find((s) => s.id === studentId);
    if (!target) return;
    const nextGroupIds = target.groupIds.filter((id) => id !== teamId);

    const { error } = await supabase
      .from('students')
      .update({ group_ids: nextGroupIds })
      .eq('id', studentId);

    if (error) {
      showToast(`Failed to remove student from team: ${error.message}`, 'error');
      return;
    }

    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, groupIds: nextGroupIds } : s
      ),
    }));
    showToast('Student removed from team.', 'info');
  };

  const updateStudentAccess = async (studentId, { name, college, status, groupIds }) => {
    const { data: res, error } = await supabase.rpc('app_admin_update_student', {
      p_admin_token: adminToken,
      p_student_id: studentId,
      p_name: name,
      p_college: college,
      p_status: status,
      p_group_ids: groupIds,
    });
    if (error || !res?.ok) {
      showToast(error?.message || res?.error || 'Failed to update student.', 'error');
      return false;
    }
    const mapped = mapStudentFromRow(res.student);
    setData((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === studentId ? mapped : s)),
    }));
    showToast(`Updated access & profile for ${mapped.name}.`);
    return true;
  };

  const resetStudentPassword = async (studentId, newPassword) => {
    const { data: res, error } = await supabase.rpc(
      'app_admin_reset_student_password',
      {
        p_admin_token: adminToken,
        p_student_id: studentId,
        p_new_password: newPassword,
      }
    );
    if (error || !res?.ok) {
      showToast(
        error?.message || res?.error || 'Failed to reset student password.',
        'error'
      );
      return false;
    }
    showToast('Student password updated.');
    return true;
  };

  const deleteStudentAccount = async (studentId) => {
    const { data: res, error } = await supabase.rpc('app_admin_delete_student', {
      p_admin_token: adminToken,
      p_student_id: studentId,
    });
    if (error || !res?.ok) {
      showToast(error?.message || 'Failed to delete student.', 'error');
      return false;
    }
    setData((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== studentId),
      loginLogs: prev.loginLogs.filter((l) => l.studentId !== studentId),
      registrationLogs: prev.registrationLogs.filter((l) => l.studentId !== studentId),
      submissions: prev.submissions.filter((s) => s.studentId !== studentId),
      builds: prev.builds.filter((b) => b.studentId !== studentId),
    }));
    showToast('Student account removed from database.', 'info');
    return true;
  };

  const updateAdminProfile = async ({
    name,
    title,
    email,
    currentPassword = '',
    newPassword = '',
  }) => {
    const { data: res, error } = await supabase.rpc('app_admin_update_profile', {
      p_admin_token: adminToken,
      p_name: name,
      p_title: title,
      p_email: email,
      p_current_password: currentPassword || null,
      p_new_password: newPassword || null,
    });
    if (error || !res?.ok) {
      const msg = error?.message || res?.error || 'Failed to update admin profile.';
      showToast(msg, 'error');
      return { ok: false, error: msg };
    }
    setAdminProfile(res.admin);
    showToast('Admin profile updated.');
    return { ok: true, admin: res.admin };
  };

  const acceptTalkUp = async (talkId) => {
    const target = data.talks.find((t) => t.id === talkId);
    if (!target) return;
    const scheduledDate = target.scheduledDate || target.proposedDate || todayIsoDate();
    const scheduledTime = target.scheduledTime || '06:00 PM';
    const meetingLink = target.meetingLink || 'https://meet.google.com/g2r2-talkup-live';

    const { error } = await supabase
      .from('talks')
      .update({
        status: 'Scheduled',
        scheduled_date: scheduledDate,
        scheduled_time: scheduledTime,
        meeting_link: meetingLink,
      })
      .eq('id', talkId);

    if (error) {
      showToast(`Failed to accept TalkUp: ${error.message}`, 'error');
      return;
    }

    setData((prev) => ({
      ...prev,
      talks: prev.talks.map((t) =>
        t.id === talkId
          ? {
              ...t,
              status: 'Scheduled',
              scheduledDate,
              scheduledTime,
              meetingLink,
            }
          : t
      ),
    }));
    showToast('TalkUp accepted and added to cohort calendar.');
  };

  const declineTalkUp = async (talkId, reason) => {
    const { error } = await supabase
      .from('talks')
      .update({ status: 'Rejected', admin_decline_reason: reason })
      .eq('id', talkId);

    if (error) {
      showToast(`Failed to decline TalkUp: ${error.message}`, 'error');
      return;
    }

    setData((prev) => ({
      ...prev,
      talks: prev.talks.map((t) =>
        t.id === talkId
          ? { ...t, status: 'Rejected', adminDeclineReason: reason }
          : t
      ),
    }));
    showToast('TalkUp declined with feedback sent to student.', 'info');
  };

  const clearAllData = async () => {
    const { error } = await supabase.rpc('app_clear_workspace_data', {
      p_admin_token: adminToken,
    });
    if (error) {
      showToast(`Failed to clear database: ${error.message}`, 'error');
      return;
    }
    setData(buildEmptyState());
    setCurrentStudentId(null);
    setActiveGroupId(null);
    setLeadGroupId(null);
    showToast('All workspace data cleared from database.', 'info');
  };

  const value = {
    data,
    dbLoading,
    dbSyncing,
    dbConnected,
    dbError,
    refreshData,
    authRole,
    setAuthRole,
    adminProfile,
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
    leadGroupId,
    setLeadGroupId,
    leadGroup,
    leadPage,
    setLeadPage,
    leadMeetupsTab,
    setLeadMeetupsTab,
    adminPage,
    setAdminPage,
    adminHubTab,
    setAdminHubTab,
    toast,
    showToast,
    isOnline,
    canInstall: Boolean(deferredPrompt),
    promptInstall,
    registerStudent,
    signInWithCredentials,
    signOut,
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
    saveJob,
    deleteJob,
    addSkill,
    renameSkill,
    createTask,
    reviewSubmission,
    scheduleMeetup,
    updateMeetup,
    cancelMeetup,
    createLeadTalk,
    reviewTalkRequest,
    reviewWikiProposal,
    leadAddStudentsToTeam,
    leadRemoveStudentFromTeam,
    addTeam,
    updateTeam,
    archiveTeam,
    addStudentToTeam,
    adminAddStudents,
    transferStudent,
    removeStudentFromTeam,
    updateStudentAccess,
    resetStudentPassword,
    deleteStudentAccount,
    updateAdminProfile,
    acceptTalkUp,
    declineTalkUp,
    clearAllData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
