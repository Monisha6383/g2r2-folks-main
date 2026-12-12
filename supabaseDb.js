import { supabase } from './supabaseClient';

export function mapTeamFromRow(row) {
  return {
    id: row.id,
    name: row.name,
    leadId: row.lead_id || '',
    leadName: row.lead_name,
    leadEmail: row.lead_email,
    description: row.description || '',
    icon: row.icon || 'groups',
    progress: row.progress ?? 0,
    archived: Boolean(row.archived),
    createdAt: row.created_at,
  };
}

export function mapStudentFromRow(row) {
  return {
    id: row.id,
    name: row.name,
    initials: row.initials,
    email: row.email,
    registerNo: row.register_no || '',
    college: row.college || 'Member',
    groupIds: Array.isArray(row.group_ids) ? row.group_ids : [],
    status: row.status || 'Active',
    lastActiveDaysAgo: row.last_active_days_ago ?? 0,
    loginCount: row.login_count ?? 0,
    lastLoginAt: row.last_login_at || null,
    createdAt: row.created_at,
  };
}

export function mapLoginLogFromRow(row) {
  return {
    id: row.id,
    studentId: row.student_id,
    name: row.student_name,
    email: row.student_email,
    eventType: row.event_type,
    teams: Array.isArray(row.teams) ? row.teams : [],
    createdAt: row.created_at,
  };
}

export function mapSkillFromRow(row) {
  return {
    id: row.id,
    groupId: row.group_id,
    name: row.name,
    category: row.category || 'Core',
    description: row.description || '',
    status: row.status || 'Active',
    history: Array.isArray(row.history) ? row.history : [],
    createdAt: row.created_at,
  };
}

export function mapJobFromRow(row) {
  return {
    id: row.id,
    groupId: row.group_id,
    title: row.title,
    company: row.company || '',
    location: row.location || '',
    type: row.type || 'Internship',
    link: row.link || '',
    description: row.description || '',
    skills: Array.isArray(row.skills) ? row.skills : [],
    createdAt: row.created_at,
  };
}

export function mapTaskFromRow(row) {
  return {
    id: row.id,
    groupId: row.group_id,
    title: row.title,
    type: row.type || 'Task',
    dueDate: row.due_date || '',
    instructions: row.instructions || '',
    linkedSkills: Array.isArray(row.linked_skills) ? row.linked_skills : [],
    referenceLinks: Array.isArray(row.reference_links) ? row.reference_links : [],
    requireEvidence: row.require_evidence !== false,
    createdBy: row.created_by || 'Team Lead',
    createdAt: row.created_at_label || row.created_at || '',
  };
}

export function mapSubmissionFromRow(row) {
  return {
    id: row.id,
    taskId: row.task_id,
    groupId: row.group_id,
    studentId: row.student_id,
    studentName: row.student_name,
    studentInitials: row.student_initials,
    version: row.version || 'v1',
    status: row.status || 'Submitted',
    link: row.link || '',
    images: Array.isArray(row.images) ? row.images : [],
    notes: row.notes || '',
    leadNote: row.lead_note || '',
    submittedAt: row.submitted_at || '',
    createdAt: row.created_at,
  };
}

export function mapBuildFromRow(row) {
  return {
    id: row.id,
    groupId: row.group_id,
    studentId: row.student_id,
    studentName: row.student_name,
    title: row.title,
    link: row.link || '',
    techStack: row.tech_stack || '',
    date: row.date || '',
    createdAt: row.created_at,
  };
}

export function mapMeetupFromRow(row) {
  return {
    id: row.id,
    groupId: row.group_id,
    teamName: row.team_name,
    leadName: row.lead_name,
    title: row.title,
    description: row.description || '',
    date: row.date,
    time: row.time || '05:00 PM',
    startAt: row.start_at || '',
    endAt: row.end_at || '',
    format: row.format || 'Online',
    location: row.location || '',
    meetingLink: row.meeting_link || '',
    linkEnabled: Boolean(row.link_enabled),
    status: row.status || 'Scheduled',
    notes: row.notes || '',
    rsvps: row.rsvps && typeof row.rsvps === 'object' ? row.rsvps : {},
    attendance: row.attendance && typeof row.attendance === 'object' ? row.attendance : {},
    createdAt: row.created_at,
  };
}

export function mapTalkFromRow(row) {
  return {
    id: row.id,
    groupId: row.group_id,
    teamName: row.team_name,
    requesterId: row.requester_id,
    requesterName: row.requester_name,
    topic: row.topic,
    preferredSpeaker: row.preferred_speaker || '',
    reason: row.reason || '',
    status: row.status || 'Pending',
    votes: Array.isArray(row.votes) ? row.votes : [],
    proposedDate: row.proposed_date || '',
    scheduledDate: row.scheduled_date || '',
    scheduledTime: row.scheduled_time || '',
    meetingLink: row.meeting_link || '',
    leadNote: row.lead_note || '',
    adminDeclineReason: row.admin_decline_reason || '',
    requestedAt: row.requested_at || '',
    ratings: row.ratings && typeof row.ratings === 'object' ? row.ratings : {},
    createdAt: row.created_at,
  };
}

export function mapWikiProposalFromRow(row) {
  return {
    id: row.id,
    groupId: row.group_id,
    authorId: row.author_id,
    authorName: row.author_name,
    baseRevision: row.base_revision || 'rev-1',
    summary: row.summary,
    proposedGuidelines: Array.isArray(row.proposed_guidelines) ? row.proposed_guidelines : [],
    status: row.status || 'pending',
    leadNote: row.lead_note || '',
    createdAt: row.created_at_label || row.created_at || '',
  };
}

export function mapNotificationFromRow(row) {
  return {
    id: row.id,
    title: row.title,
    body: row.body || '',
    read: Boolean(row.read),
    createdAt: row.created_at_label || row.created_at || '',
  };
}

export async function fetchAllWorkspaceData() {
  const [
    teamsRes,
    studentsRes,
    logsRes,
    skillsRes,
    jobsRes,
    tasksRes,
    submissionsRes,
    buildsRes,
    meetupsRes,
    talksRes,
    wikisRes,
    wikiProposalsRes,
    notificationsRes,
  ] = await Promise.all([
    supabase.from('teams').select('*').order('created_at', { ascending: false }),
    supabase.from('students').select('*').order('created_at', { ascending: false }),
    supabase
      .from('student_login_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200),
    supabase.from('skills').select('*').order('created_at', { ascending: false }),
    supabase.from('jobs').select('*').order('created_at', { ascending: false }),
    supabase.from('tasks').select('*').order('created_at', { ascending: false }),
    supabase.from('submissions').select('*').order('created_at', { ascending: false }),
    supabase.from('builds').select('*').order('created_at', { ascending: false }),
    supabase.from('meetups').select('*').order('created_at', { ascending: false }),
    supabase.from('talks').select('*').order('created_at', { ascending: false }),
    supabase.from('wikis').select('*'),
    supabase.from('wiki_proposals').select('*').order('created_at', { ascending: false }),
    supabase.from('notifications').select('*').order('created_at', { ascending: false }),
  ]);

  const errors = [
    teamsRes.error,
    studentsRes.error,
    logsRes.error,
    skillsRes.error,
    jobsRes.error,
    tasksRes.error,
    submissionsRes.error,
    buildsRes.error,
    meetupsRes.error,
    talksRes.error,
    wikisRes.error,
    wikiProposalsRes.error,
    notificationsRes.error,
  ].filter(Boolean);

  if (errors.length > 0) {
    throw new Error(errors[0].message || 'Failed to load data from Supabase.');
  }

  const wikisMap = {};
  (wikisRes.data || []).forEach((w) => {
    wikisMap[w.group_id] = {
      revision: w.revision || 'rev-1',
      updatedBy: w.updated_by || 'Team Lead',
      updatedAt: w.updated_at || '',
      guidelines: Array.isArray(w.guidelines) ? w.guidelines : [],
    };
  });

  const logs = (logsRes.data || []).map(mapLoginLogFromRow);

  return {
    teams: (teamsRes.data || []).map(mapTeamFromRow),
    students: (studentsRes.data || []).map(mapStudentFromRow),
    loginLogs: logs,
    registrationLogs: logs,
    skills: (skillsRes.data || []).map(mapSkillFromRow),
    jobs: (jobsRes.data || []).map(mapJobFromRow),
    tasks: (tasksRes.data || []).map(mapTaskFromRow),
    submissions: (submissionsRes.data || []).map(mapSubmissionFromRow),
    builds: (buildsRes.data || []).map(mapBuildFromRow),
    meetups: (meetupsRes.data || []).map(mapMeetupFromRow),
    talks: (talksRes.data || []).map(mapTalkFromRow),
    wikis: wikisMap,
    wikiProposals: (wikiProposalsRes.data || []).map(mapWikiProposalFromRow),
    notifications: (notificationsRes.data || []).map(mapNotificationFromRow),
  };
}
