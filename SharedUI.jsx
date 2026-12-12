import React, { useMemo, useState } from 'react';

export function MaterialIcon({ name, className = '', filled = false }) {
  return (
    <span
      className={`material-symbols-outlined ${filled ? 'filled' : ''} ${className}`}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}

export function ModalWrapper({ open, onClose, title, subtitle, maxWidth = 'max-w-lg', children }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-primary/40 backdrop-blur-[2px] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl bg-surface-bright border border-outline-variant shadow-xl animate-surface-enter`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-outline-variant bg-surface">
          <div>
            <h3 className="font-headline text-lg font-semibold text-on-surface">{title}</h3>
            {subtitle && <p className="text-xs text-on-surface-variant mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-full bg-error-container text-on-error-container hover:opacity-90 inline-flex items-center justify-center shrink-0 transition"
            aria-label="Close modal"
          >
            <MaterialIcon name="close" className="text-[18px]" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function ToastBanner({ toast }) {
  if (!toast) return null;
  const toneClasses =
    toast.tone === 'info'
      ? 'bg-primary text-on-primary border-primary-container'
      : 'bg-success text-white border-teal-800';
  return (
    <div className="fixed bottom-4 right-4 z-[60] max-w-sm animate-surface-enter">
      <div
        className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium ${toneClasses}`}
      >
        <MaterialIcon
          name={toast.tone === 'info' ? 'info' : 'check_circle'}
          className="text-[19px]"
        />
        <span>{toast.message}</span>
      </div>
    </div>
  );
}

export function PwaBar({ isOnline, canInstall, onInstall }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
          isOnline
            ? 'bg-success-container text-on-success-container border-teal-200'
            : 'bg-warning-container text-on-warning-container border-amber-300'
        }`}
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${isOnline ? 'bg-success' : 'bg-warning'}`}
        />
        {isOnline ? 'PWA Ready' : 'Offline Mode'}
      </span>
      {canInstall && (
        <button
          type="button"
          onClick={onInstall}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-accent-cyan-soft text-primary border border-brand-sky/50 hover:bg-brand-sky/25 transition"
        >
          <MaterialIcon name="install_desktop" className="text-[14px]" />
          Install App
        </button>
      )}
    </div>
  );
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function GroupCalendar({
  meetups,
  talks,
  isLead = false,
  onCopyLink,
  onAddMeetupForDate,
  onUpdateMeetup,
  onCancelMeetup,
}) {
  const [viewMode, setViewMode] = useState('calendar'); // 'calendar' | 'meetups' | 'talks'
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(11); // 0-indexed -> 11 = December 2026
  const [selectedDate, setSelectedDate] = useState('2026-12-12');
  const [editingNotesId, setEditingNotesId] = useState(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [editingLinkId, setEditingLinkId] = useState(null);
  const [linkDraft, setLinkDraft] = useState('');

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOffset = new Date(year, month, 1).getDay();

  const eventsByDate = useMemo(() => {
    const map = {};
    meetups.forEach((m) => {
      if (!map[m.date]) map[m.date] = { meetups: [], talks: [] };
      map[m.date].meetups.push(m);
    });
    talks
      .filter((t) => t.status === 'Scheduled' || t.status === 'Completed')
      .forEach((t) => {
        const d = t.scheduledDate || t.proposedDate;
        if (!d) return;
        if (!map[d]) map[d] = { meetups: [], talks: [] };
        map[d].talks.push(t);
      });
    return map;
  }, [meetups, talks]);

  const changeMonth = (delta) => {
    let m = month + delta;
    let y = year;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    setMonth(m);
    setYear(y);
  };

  const selectedEvents = eventsByDate[selectedDate] || { meetups: [], talks: [] };

  // Demo time window check: allow join if linkEnabled and within 15 min of startAt or simulated Dec 10/12 active demo
  const isJoinWindowOpen = (m) => {
    if (!m.meetingLink || m.linkEnabled === false) return false;
    const now = new Date();
    const start = new Date(m.startAt);
    const end = new Date(m.endAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return true;
    const fifteenMinBefore = new Date(start.getTime() - 15 * 60 * 1000);
    return now >= fifteenMinBefore && now <= end;
  };

  const upcomingMeetups = [...meetups].sort((a, b) => a.date.localeCompare(b.date));
  const calendarTalks = talks
    .filter((t) => t.status === 'Scheduled' || t.status === 'Completed')
    .sort((a, b) => (a.scheduledDate || '').localeCompare(b.scheduledDate || ''));

  return (
    <div className="rounded-xl bg-surface-bright border border-outline-variant shadow-subtle p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-outline-variant">
        <div>
          <h3 className="font-headline text-base font-semibold text-on-surface">
            Group Calendar
          </h3>
          <div className="flex items-center gap-3 mt-1 text-xs text-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-purple-600" />
              Meetups
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-success" />
              Talks
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Segmented 3-option control bar */}
          <div className="inline-flex rounded-lg bg-surface-container-low p-1 border border-outline-variant">
            {[
              { id: 'calendar', label: 'Calendar' },
              { id: 'meetups', label: 'Meetups' },
              { id: 'talks', label: 'Talks' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setViewMode(opt.id)}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition ${
                  viewMode === opt.id
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {viewMode === 'calendar' && (
            <div className="inline-flex items-center gap-1 rounded-lg border border-outline-variant bg-surface px-2 py-1">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                className="p-0.5 rounded hover:bg-surface-container text-on-surface-variant"
                aria-label="Previous month"
              >
                <MaterialIcon name="chevron_left" className="text-[18px]" />
              </button>
              <span className="text-xs font-semibold text-on-surface px-1.5 tabular-nums min-w-[106px] text-center">
                {MONTH_NAMES[month]} {year}
              </span>
              <button
                type="button"
                onClick={() => changeMonth(1)}
                className="p-0.5 rounded hover:bg-surface-container text-on-surface-variant"
                aria-label="Next month"
              >
                <MaterialIcon name="chevron_right" className="text-[18px]" />
              </button>
            </div>
          )}
        </div>
      </div>

      {viewMode === 'calendar' && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-outline uppercase tracking-wide">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstDayOffset }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-14 sm:h-16 rounded-lg bg-surface/50" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const iso = `${year}-${pad2(month + 1)}-${pad2(day)}`;
              const ev = eventsByDate[iso];
              const hasMeetup = (ev?.meetups?.length || 0) > 0;
              const hasTalk = (ev?.talks?.length || 0) > 0;
              const isSelected = selectedDate === iso;

              // Strictly purple for Meetups & green for Talks
              let cellBg = 'bg-surface hover:bg-surface-container-low border-outline-variant';
              if (hasTalk && !hasMeetup) {
                cellBg = 'bg-success-container/70 border-teal-300 hover:bg-success-container';
              } else if (hasMeetup && !hasTalk) {
                cellBg = 'bg-purple-50 border-purple-200 hover:bg-purple-100';
              } else if (hasMeetup && hasTalk) {
                cellBg =
                  'bg-gradient-to-br from-purple-100 to-emerald-100 border-purple-300';
              }

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  className={`h-14 sm:h-16 rounded-lg border p-1.5 text-left flex flex-col justify-between transition ${cellBg} ${
                    isSelected ? 'ring-2 ring-primary ring-offset-1' : ''
                  }`}
                >
                  <span className="text-xs font-semibold tabular-nums text-on-surface">
                    {day}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {hasMeetup && (
                      <span className="inline-flex items-center px-1 py-0.5 rounded text-[9px] font-semibold bg-purple-600 text-white leading-none">
                        {ev.meetups.length}M
                      </span>
                    )}
                    {hasTalk && (
                      <span className="inline-flex items-center px-1 py-0.5 rounded text-[9px] font-semibold bg-success text-white leading-none">
                        {ev.talks.length}T
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Events on <Date> detail panel */}
          <div className="rounded-xl border border-outline-variant bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h4 className="font-headline text-sm font-semibold text-on-surface tabular-nums">
                Events on {selectedDate}
              </h4>
              {isLead && onAddMeetupForDate && (
                <button
                  type="button"
                  onClick={() => onAddMeetupForDate(selectedDate)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-primary text-on-primary hover:bg-primary-container transition"
                >
                  <MaterialIcon name="add" className="text-[15px]" />
                  Add meetup on this date
                </button>
              )}
            </div>

            {selectedEvents.meetups.length === 0 && selectedEvents.talks.length === 0 ? (
              <p className="text-xs text-on-surface-variant">
                No meetups or talks scheduled on this date.
              </p>
            ) : (
              <div className="space-y-3">
                {selectedEvents.meetups.map((m) => {
                  const joinReady = isJoinWindowOpen(m);
                  return (
                    <div
                      key={m.id}
                      className="rounded-lg border border-purple-200 bg-purple-50/70 p-3 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-600 text-white">
                            Meetup · {m.status}
                          </span>
                          <span className="text-xs font-mono text-on-surface-variant tabular-nums">
                            {m.time}
                          </span>
                        </div>
                        <span className="text-xs text-on-surface-variant">{m.location}</span>
                      </div>
                      <p className="text-sm font-semibold text-on-surface">{m.title}</p>
                      {m.description && (
                        <p className="text-xs text-on-surface-variant">{m.description}</p>
                      )}

                      {m.meetingLink && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <a
                            href={joinReady ? m.meetingLink : undefined}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => {
                              if (!joinReady) e.preventDefault();
                            }}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                              joinReady
                                ? 'bg-primary text-on-primary hover:bg-primary-container'
                                : 'bg-surface-container text-outline cursor-not-allowed'
                            }`}
                          >
                            <MaterialIcon name="videocam" className="text-[15px]" />
                            {joinReady
                              ? 'Join meeting'
                              : 'Link opens 15 minutes before start'}
                          </a>
                          <button
                            type="button"
                            onClick={() => onCopyLink?.(m.meetingLink)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-outline-variant bg-surface-bright text-on-surface hover:bg-surface-container-low"
                          >
                            <MaterialIcon name="content_copy" className="text-[14px]" />
                            Copy link
                          </button>
                        </div>
                      )}

                      {m.status === 'Completed' && m.notes && (
                        <div className="rounded-md bg-surface-bright border border-purple-200 p-2.5 text-xs text-on-surface">
                          <span className="font-semibold">Meeting Notes: </span>
                          {m.notes}
                        </div>
                      )}

                      {isLead && (
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-purple-200/70">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLinkId(m.id);
                              setLinkDraft(m.meetingLink || '');
                            }}
                            className="text-xs font-semibold text-primary hover:underline"
                          >
                            {m.meetingLink ? 'Update Link' : 'Enable Link'}
                          </button>
                          {m.meetingLink && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateMeetup?.(m.id, { linkEnabled: !m.linkEnabled })
                              }
                              className="text-xs font-semibold text-on-surface-variant hover:underline"
                            >
                              {m.linkEnabled ? 'Disable' : 'Enable'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNotesId(m.id);
                              setNotesDraft(m.notes || '');
                            }}
                            className="text-xs font-semibold text-tertiary hover:underline"
                          >
                            {m.notes ? 'Edit Notes' : 'Add Notes'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onCancelMeetup?.(m.id)}
                            className="text-xs font-semibold text-error hover:underline ml-auto"
                          >
                            Cancel Meetup
                          </button>
                        </div>
                      )}

                      {isLead && editingLinkId === m.id && (
                        <div className="flex gap-2 pt-1">
                          <input
                            type="url"
                            value={linkDraft}
                            onChange={(e) => setLinkDraft(e.target.value)}
                            placeholder="https://meet.google.com/..."
                            className="flex-1 rounded-lg border border-outline-variant bg-surface-bright px-2.5 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateMeetup?.(m.id, {
                                meetingLink: linkDraft,
                                linkEnabled: Boolean(linkDraft),
                              });
                              setEditingLinkId(null);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                          >
                            Save
                          </button>
                        </div>
                      )}

                      {isLead && editingNotesId === m.id && (
                        <div className="space-y-2 pt-1">
                          <textarea
                            rows={2}
                            value={notesDraft}
                            onChange={(e) => setNotesDraft(e.target.value)}
                            placeholder="Key takeaways and action items..."
                            className="w-full rounded-lg border border-outline-variant bg-surface-bright px-2.5 py-1.5 text-xs"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingNotesId(null)}
                              className="px-2.5 py-1 rounded-lg text-xs text-on-surface-variant"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateMeetup?.(m.id, { notes: notesDraft });
                                setEditingNotesId(null);
                              }}
                              className="px-3 py-1 rounded-lg bg-primary text-on-primary text-xs font-semibold"
                            >
                              Save Notes
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {selectedEvents.talks.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-lg border border-teal-200 bg-success-container/60 p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-success text-white">
                        Talk · {t.status}
                      </span>
                      <span className="text-xs font-mono text-on-success-container tabular-nums">
                        {t.scheduledTime || '06:00 PM'}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-on-surface">{t.topic}</p>
                    <p className="text-xs text-on-surface-variant">
                      Speaker: {t.preferredSpeaker} · Requested by {t.requesterName}
                    </p>
                    {t.notes && (
                      <p className="text-xs text-on-success-container bg-surface-bright/80 rounded p-2">
                        {t.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {viewMode === 'meetups' && (
        <div className="mt-4 space-y-2.5">
          {upcomingMeetups.map((m) => (
            <div
              key={m.id}
              className="rounded-lg border border-purple-200 bg-purple-50/75 p-3.5 flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-600 text-white">
                    {m.status}
                  </span>
                  <span className="text-xs font-mono text-purple-900 tabular-nums">
                    {m.date} · {m.time}
                  </span>
                </div>
                <p className="text-sm font-semibold text-on-surface mt-1">{m.title}</p>
                <p className="text-xs text-on-surface-variant">{m.location}</p>
              </div>
              {m.meetingLink && (
                <button
                  type="button"
                  onClick={() => onCopyLink?.(m.meetingLink)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-surface-bright border border-purple-200 text-purple-900 hover:bg-purple-100"
                >
                  Copy link
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {viewMode === 'talks' && (
        <div className="mt-4 space-y-2.5">
          {calendarTalks.length === 0 ? (
            <p className="text-xs text-on-surface-variant">No scheduled or completed talks yet.</p>
          ) : (
            calendarTalks.map((t) => (
              <div
                key={t.id}
                className="rounded-lg border border-teal-200 bg-success-container/60 p-3.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-success text-white">
                      {t.status}
                    </span>
                    <span className="text-xs font-mono text-on-success-container tabular-nums">
                      {t.scheduledDate} · {t.scheduledTime || '06:00 PM'}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-on-surface mt-1">{t.topic}</p>
                  <p className="text-xs text-on-surface-variant">
                    Speaker: {t.preferredSpeaker}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
