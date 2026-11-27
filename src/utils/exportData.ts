import {
  CalendarMetrics,
  DayProgressInfo,
  PomodoroSession,
  TaskItem,
  ZonedDateParts,
} from '../types/chronos';

interface ExportPayload {
  exportedAt: string;
  activeTimeZone: string;
  currentLocalTime: ZonedDateParts;
  calendarMetrics: CalendarMetrics;
  dayProgress: DayProgressInfo;
  tasks: TaskItem[];
  pomodoroSessions: PomodoroSession[];
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportAsJSON(payload: ExportPayload) {
  const dateStamp = payload.currentLocalTime.formattedDate.replace(/[^\d]/g, '');
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  triggerDownload(blob, `chronoatlas_archive_${dateStamp}.json`);
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportAsCSV(payload: ExportPayload) {
  const dateStamp = payload.currentLocalTime.formattedDate.replace(/[^\d]/g, '');
  const lines: string[] = [];

  lines.push('=== 基础时空快照 ===');
  lines.push('日期,时间,星期,时区,当年第几天,当年第几周,生肖干支,星座,月相,当天已过进度');
  lines.push(
    [
      payload.currentLocalTime.formattedDate,
      payload.currentLocalTime.formattedTime,
      payload.calendarMetrics.weekdayZh,
      `${payload.activeTimeZone} (${payload.currentLocalTime.offsetLabel})`,
      `${payload.calendarMetrics.dayOfYear}/${payload.calendarMetrics.totalDaysInYear}`,
      `第${payload.calendarMetrics.isoWeek}周/${payload.calendarMetrics.totalWeeksInYear}周`,
      `${payload.calendarMetrics.chineseZodiac.stemBranch}·属${payload.calendarMetrics.chineseZodiac.animal}`,
      payload.calendarMetrics.westernZodiac.nameZh,
      `${payload.calendarMetrics.moonPhase.phaseNameZh}(${payload.calendarMetrics.moonPhase.illuminationPercent}%)`,
      `${payload.dayProgress.percentElapsed}%`,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  lines.push('');
  lines.push('=== 当日任务轨迹 ===');
  lines.push('计划时段,任务名称,分类,计划时长(分钟),状态,完成时间');
  const categoryLabels: Record<string, string> = {
    'deep-work': '深度工作',
    meeting: '会议沟通',
    learning: '学习成长',
    life: '生活日程',
  };
  for (const t of payload.tasks) {
    lines.push(
      [
        t.scheduledTime,
        t.title,
        categoryLabels[t.category] || t.category,
        t.plannedMinutes,
        t.completed ? '已完成' : '进行中',
        t.completedAt ? new Date(t.completedAt).toLocaleTimeString('zh-CN') : '-',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  lines.push('');
  lines.push('=== 番茄钟专注记录 ===');
  lines.push('类型,时长(分钟),关联任务,完成时间');
  const modeLabels: Record<string, string> = {
    focus: '深度专注',
    'short-break': '短休息',
    'long-break': '长休息',
  };
  for (const s of payload.pomodoroSessions) {
    lines.push(
      [
        modeLabels[s.mode] || s.mode,
        s.durationMinutes,
        s.taskTitle || '自由专注',
        new Date(s.completedAt).toLocaleString('zh-CN'),
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  // Add UTF-8 BOM for proper Chinese rendering in Excel
  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, `chronoatlas_timeline_${dateStamp}.csv`);
}

export function exportAsMarkdown(payload: ExportPayload) {
  const dateStamp = payload.currentLocalTime.formattedDate.replace(/[^\d]/g, '');
  const completedTasks = payload.tasks.filter((t) => t.completed);
  const focusSessions = payload.pomodoroSessions.filter((s) => s.mode === 'focus');
  const totalFocusMins = focusSessions.reduce((acc, s) => acc + s.durationMinutes, 0);

  const md = [
    `# 时间轨迹归档报告 — ${payload.currentLocalTime.formattedDate}`,
    ``,
    `- **基准时区**：${payload.activeTimeZone} (${payload.currentLocalTime.offsetLabel})`,
    `- **快照时间**：${payload.currentLocalTime.formattedTime} · ${payload.calendarMetrics.weekdayZh}`,
    `- **历法与天文**：${payload.calendarMetrics.chineseZodiac.stemBranch}（属${payload.calendarMetrics.chineseZodiac.animal}） · ${payload.calendarMetrics.chineseZodiac.lunarDateText} · ${payload.calendarMetrics.westernZodiac.nameZh} · ${payload.calendarMetrics.moonPhase.phaseNameZh} (${payload.calendarMetrics.moonPhase.illuminationPercent}%)`,
    `- **年度进度**：第 ${payload.calendarMetrics.dayOfYear} / ${payload.calendarMetrics.totalDaysInYear} 天（第 ${payload.calendarMetrics.isoWeek} / ${payload.calendarMetrics.totalWeeksInYear} 周）`,
    `- **当日流逝**：已过 ${payload.dayProgress.percentElapsed}%（当前时段：${payload.dayProgress.currentSegment.label}）`,
    ``,
    `## 当日任务清单 (${completedTasks.length}/${payload.tasks.length} 已完成)`,
    ``,
    ...(payload.tasks.length === 0
      ? ['暂无任务记录']
      : payload.tasks.map(
          (t) =>
            `- [${t.completed ? 'x' : ' '}] **${t.scheduledTime}** ${t.title} (${t.plannedMinutes}分钟)`
        )),
    ``,
    `## 番茄钟专注统计`,
    ``,
    `- **完成专注轮次**：${focusSessions.length} 轮`,
    `- **累计专注时长**：${totalFocusMins} 分钟`,
    ``,
    ...focusSessions.map(
      (s) =>
        `- ${new Date(s.completedAt).toLocaleTimeString('zh-CN')} — ${s.durationMinutes} 分钟 (${s.taskTitle || '自由专注'})`
    ),
  ].join('\n');

  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `chronoatlas_report_${dateStamp}.md`);
}
