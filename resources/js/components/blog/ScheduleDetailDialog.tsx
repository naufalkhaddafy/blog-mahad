import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
    formatScheduleDate,
    getGoogleCalendarUrl,
    getIcsUrl,
    getScheduleImageUrl,
    getScheduleTypeBadgeClass,
    getScheduleTypeLabel,
    type PublicScheduleItem,
} from '@/lib/calendarReminder';
import { cn } from '@/lib/utils';
import {
    BookOpen,
    CalendarDays,
    CalendarPlus,
    Clock,
    Download,
    ExternalLink,
    Image as ImageIcon,
    MapPin,
    UserRound,
} from 'lucide-react';

export function ScheduleDetailDialog({
    schedule,
    onOpenChange,
}: {
    schedule: PublicScheduleItem | null;
    onOpenChange: (open: boolean) => void;
}) {
    if (!schedule) return null;

    const imageUrl = getScheduleImageUrl(schedule);
    const downloadName = `${schedule.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'poster-kajian'}`;

    return (
        <Dialog open={Boolean(schedule)} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90dvh] max-w-[calc(100vw-1.5rem)] overflow-y-auto p-5 sm:max-w-xl sm:p-6">
                <DialogHeader className="space-y-2 text-left">
                    <div className="flex flex-wrap items-center gap-2">
                        <span
                            className={cn(
                                'inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase',
                                getScheduleTypeBadgeClass(schedule.type),
                            )}
                        >
                            {getScheduleTypeLabel(schedule.type)}
                        </span>
                        {schedule.type === 'rutin' && (
                            <span className="text-muted-foreground text-xs">Kajian mingguan</span>
                        )}
                    </div>
                    <DialogTitle className="font-heading text-xl font-bold leading-snug sm:text-2xl">
                        {schedule.title}
                    </DialogTitle>
                    <DialogDescription className="sr-only">Detail jadwal kajian dan poster</DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Poster attachment preview + download */}
                    {imageUrl && (
                        <div className="border-border bg-secondary/40 overflow-hidden rounded-2xl border">
                            <a href={imageUrl} target="_blank" rel="noopener noreferrer" className="block bg-black/5">
                                <img
                                    src={imageUrl}
                                    alt={`Poster ${schedule.title}`}
                                    className="max-h-[380px] w-full object-contain"
                                />
                            </a>
                            <div className="border-border/70 bg-card flex flex-wrap items-center justify-between gap-2 border-t px-3.5 py-2.5 text-xs">
                                <span className="text-muted-foreground inline-flex items-center gap-1.5">
                                    <ImageIcon className="size-3.5" /> Poster Kajian
                                </span>
                                <div className="flex items-center gap-2">
                                    <a
                                        href={imageUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="border-border bg-background hover:border-primary hover:text-primary inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-medium transition-colors"
                                    >
                                        <ExternalLink className="size-3" /> Lihat Penuh
                                    </a>
                                    <a
                                        href={imageUrl}
                                        download={downloadName}
                                        className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors"
                                    >
                                        <Download className="size-3" /> Download Foto
                                    </a>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Metadata */}
                    <div className="bg-secondary/50 border-border/80 space-y-2.5 rounded-xl border p-4 text-sm">
                        {schedule.speaker && (
                            <p className="flex items-center gap-2.5">
                                <UserRound className="text-gold size-4 shrink-0" />
                                <span className="font-semibold">{schedule.speaker}</span>
                            </p>
                        )}
                        {schedule.kitab && (
                            <p className="flex items-center gap-2.5">
                                <BookOpen className="text-primary size-4 shrink-0" />
                                <span>{schedule.kitab}</span>
                            </p>
                        )}
                        <p className="flex items-center gap-2.5">
                            <CalendarDays className="text-primary size-4 shrink-0" />
                            <span className="font-medium">{formatScheduleDate(schedule)}</span>
                        </p>
                        {(schedule.start_time || schedule.end_time) && (
                            <p className="text-muted-foreground flex items-center gap-2.5">
                                <Clock className="size-4 shrink-0" />
                                <span>
                                    {schedule.start_time || '?'} – {schedule.end_time || 'Selesai'} WITA
                                </span>
                            </p>
                        )}
                        {schedule.location && (
                            <p className="text-muted-foreground flex items-start gap-2.5">
                                <MapPin className="mt-0.5 size-4 shrink-0" />
                                <span className="min-w-0 flex-1 break-words">{schedule.location}</span>
                            </p>
                        )}
                        {schedule.maps_url && (
                            <a
                                href={schedule.maps_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary inline-flex items-center gap-1 pt-0.5 text-xs font-semibold hover:underline"
                            >
                                Buka di Google Maps <ExternalLink className="size-3" />
                            </a>
                        )}
                    </div>

                    {schedule.notes && (
                        <div className="space-y-1">
                            <p className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">Catatan</p>
                            <p className="text-foreground/90 whitespace-pre-wrap text-sm leading-relaxed">
                                {schedule.notes}
                            </p>
                        </div>
                    )}

                    {/* Calendar Reminder Actions */}
                    <div className="border-border/70 flex flex-wrap items-center gap-2 border-t pt-4">
                        <a
                            href={getGoogleCalendarUrl(schedule)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors sm:text-sm"
                        >
                            <CalendarPlus className="size-4" />
                            Simpan ke Google Calendar
                        </a>
                        <a
                            href={getIcsUrl(schedule)}
                            className="border-border bg-background text-foreground hover:border-primary hover:text-primary inline-flex items-center justify-center gap-1.5 rounded-lg border px-4 py-2.5 text-xs font-semibold transition-colors sm:text-sm"
                        >
                            <Download className="size-4" />
                            Unduh .ICS
                        </a>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
