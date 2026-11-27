import { DayProgressInfo, ZonedDateParts } from '../types/chronos';

interface WidgetSnapshot {
  timeParts: ZonedDateParts;
  cityLabel: string;
  dayProgress: DayProgressInfo;
  pomodoroText: string;
  nextTaskText: string;
  isDark: boolean;
}

interface DocumentPiPWindow extends Window {
  document: Document;
}

interface WindowWithDocPiP extends Window {
  documentPictureInPicture?: {
    requestWindow: (options: { width: number; height: number }) => Promise<DocumentPiPWindow>;
  };
}

let activePipWindow: DocumentPiPWindow | null = null;
let pipIntervalId: number | null = null;
let canvasVideoCleanup: (() => void) | null = null;

export function isDocumentPiPSupported(): boolean {
  return typeof window !== 'undefined' && 'documentPictureInPicture' in window;
}

export async function launchDesktopPiPWidget(
  getSnapshot: () => WidgetSnapshot,
  onClose?: () => void
): Promise<'doc-pip' | 'video-pip' | 'unsupported'> {
  // Close existing if active
  closeDesktopPiPWidget();

  const win = window as WindowWithDocPiP;

  if (win.documentPictureInPicture) {
    try {
      const pipWin = await win.documentPictureInPicture.requestWindow({
        width: 340,
        height: 210,
      });
      activePipWindow = pipWin;

      const renderDocPiP = () => {
        if (!activePipWindow || activePipWindow.closed) return;
        const snap = getSnapshot();
        const doc = activePipWindow.document;
        const bg = snap.isDark ? '#0B0F17' : '#FFFFFF';
        const fg = snap.isDark ? '#F1F5F9' : '#0F172A';
        const muted = snap.isDark ? '#94A3B8' : '#64748B';
        const border = snap.isDark ? '#1E293B' : '#E2E8F0';
        const accent = snap.isDark ? '#38BDF8' : '#2563EB';

        doc.body.style.margin = '0';
        doc.body.style.padding = '16px';
        doc.body.style.background = bg;
        doc.body.style.color = fg;
        doc.body.style.fontFamily =
          "'JetBrains Mono', 'Plus Jakarta Sans', 'PingFang SC', sans-serif";
        doc.body.style.boxSizing = 'border-box';
        doc.body.style.userSelect = 'none';

        doc.body.innerHTML = `
          <div style="display:flex;flex-direction:column;justify-content:space-between;height:176px;">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:${muted};">
              <span>${snap.cityLabel} · ${snap.timeParts.offsetLabel}</span>
              <span>${snap.timeParts.weekdayZh}</span>
            </div>
            <div style="font-size:42px;font-weight:700;letter-spacing:-0.03em;font-variant-numeric:tabular-nums;line-height:1.1;">
              ${snap.timeParts.formattedTime}
            </div>
            <div>
              <div style="display:flex;justify-content:space-between;font-size:11px;color:${muted};margin-bottom:5px;">
                <span>今日已过 ${snap.dayProgress.percentElapsed}% (${snap.dayProgress.currentSegment.label})</span>
                <span style="color:${accent};font-weight:600;">${snap.pomodoroText}</span>
              </div>
              <div style="width:100%;height:6px;border-radius:3px;background:${border};overflow:hidden;">
                <div style="width:${snap.dayProgress.percentElapsed}%;height:100%;background:linear-gradient(90deg,#3B82F6,${accent});"></div>
              </div>
            </div>
            <div style="font-size:11px;color:${muted};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-top:1px solid ${border};padding-top:8px;">
              待办：${snap.nextTaskText}
            </div>
          </div>
        `;
      };

      renderDocPiP();
      pipIntervalId = window.setInterval(renderDocPiP, 1000);
      pipWin.addEventListener('pagehide', () => {
        closeDesktopPiPWidget();
        onClose?.();
      });
      return 'doc-pip';
    } catch {
      // Fall through to canvas video PiP
    }
  }

  // Fallback: Live Canvas -> Video Picture-in-Picture
  if (document.pictureInPictureEnabled) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 360;
      const ctx = canvas.getContext('2d');
      if (!ctx) return 'unsupported';

      const drawFrame = () => {
        const snap = getSnapshot();
        ctx.fillStyle = snap.isDark ? '#0B0F17' : '#F8FAFC';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = snap.isDark ? '#94A3B8' : '#64748B';
        ctx.font = '500 22px sans-serif';
        ctx.fillText(`${snap.cityLabel} · ${snap.timeParts.formattedDate} ${snap.timeParts.weekdayZh}`, 40, 56);

        ctx.fillStyle = snap.isDark ? '#F8FAFC' : '#0F172A';
        ctx.font = '700 104px monospace';
        ctx.fillText(snap.timeParts.formattedTime, 38, 178);

        ctx.fillStyle = snap.isDark ? '#1E293B' : '#E2E8F0';
        ctx.fillRect(40, 234, 560, 14);
        ctx.fillStyle = snap.isDark ? '#38BDF8' : '#2563EB';
        ctx.fillRect(40, 234, (560 * snap.dayProgress.percentElapsed) / 100, 14);

        ctx.fillStyle = snap.isDark ? '#CBD5E1' : '#334155';
        ctx.font = '500 22px sans-serif';
        ctx.fillText(
          `今日流逝 ${snap.dayProgress.percentElapsed}% · ${snap.pomodoroText}`,
          40,
          292
        );
        ctx.fillStyle = snap.isDark ? '#94A3B8' : '#64748B';
        ctx.font = '400 20px sans-serif';
        ctx.fillText(`待办：${snap.nextTaskText}`, 40, 330);
      };

      drawFrame();
      const stream = canvas.captureStream(2);
      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      video.style.position = 'fixed';
      video.style.opacity = '0';
      video.style.pointerEvents = 'none';
      video.style.width = '1px';
      video.style.height = '1px';
      document.body.appendChild(video);

      await video.play();
      await video.requestPictureInPicture();

      const timer = window.setInterval(drawFrame, 1000);
      const handleLeave = () => {
        closeDesktopPiPWidget();
        onClose?.();
      };
      video.addEventListener('leavepictureinpicture', handleLeave);

      canvasVideoCleanup = () => {
        window.clearInterval(timer);
        video.removeEventListener('leavepictureinpicture', handleLeave);
        stream.getTracks().forEach((t) => t.stop());
        if (document.pictureInPictureElement === video) {
          document.exitPictureInPicture().catch(() => {});
        }
        video.remove();
      };
      return 'video-pip';
    } catch {
      return 'unsupported';
    }
  }

  return 'unsupported';
}

export function closeDesktopPiPWidget() {
  if (pipIntervalId !== null) {
    window.clearInterval(pipIntervalId);
    pipIntervalId = null;
  }
  if (activePipWindow && !activePipWindow.closed) {
    activePipWindow.close();
  }
  activePipWindow = null;
  if (canvasVideoCleanup) {
    canvasVideoCleanup();
    canvasVideoCleanup = null;
  }
}
