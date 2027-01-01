import { cn } from '@/lib/utils';
import { Activity, BarChart3, Monitor, Smartphone, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';

export interface DailyVisit {
    visited_date: string;
    total_views: number;
    unique_visitors?: number;
    mobile_views: number;
    desktop_views: number;
}

export interface BrowserStat {
    browser: string;
    total: number;
}

export const parseLocalDate = (ymd?: string) => {
    if (!ymd) return undefined;
    const [y, m, d] = ymd.split('-').map(Number);
    if (!y || !m || !d) return undefined;
    return new Date(y, m - 1, d);
};

const formatShortDate = (ymd: string) => {
    const dt = parseLocalDate(ymd);
    if (!dt) return ymd;
    return dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
};

const formatFullDate = (ymd: string) => {
    const dt = parseLocalDate(ymd);
    if (!dt) return ymd;
    return dt.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
};

const getNiceMax = (value: number) => {
    if (value <= 4) return 4;
    const magnitude = Math.pow(10, Math.floor(Math.log10(value)));
    const normalized = value / magnitude;
    if (normalized <= 1) return magnitude;
    if (normalized <= 2) return 2 * magnitude;
    if (normalized <= 2.5) return 2.5 * magnitude;
    if (normalized <= 5) return 5 * magnitude;
    return 10 * magnitude;
};

const buildSmoothPath = (points: Array<{ x: number; y: number }>) => {
    if (points.length === 0) return '';
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i === 0 ? i : i - 1];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = p1.y + (p2.y - p0.y) / 6;
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = p2.y - (p3.y - p1.y) / 6;
        d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
    }
    return d;
};

const BROWSER_COLORS = [
    '#3b82f6', // blue
    '#10b981', // emerald
    '#8b5cf6', // violet
    '#f59e0b', // amber
    '#ec4899', // pink
    '#64748b', // slate
];

export function TrafficChart({ data }: { data: DailyVisit[] }) {
    const [mode, setMode] = useState<'area' | 'bar'>('area');
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    const normalized = useMemo(
        () =>
            data.map((d) => ({
                visited_date: d.visited_date,
                total_views: Number(d.total_views) || 0,
                unique_visitors: Number(d.unique_visitors ?? 0) || 0,
                mobile_views: Number(d.mobile_views) || 0,
                desktop_views: Number(d.desktop_views) || 0,
            })),
        [data],
    );

    const hasUnique = normalized.some((d) => d.unique_visitors > 0);
    const totalPeriodViews = normalized.reduce((sum, d) => sum + d.total_views, 0);
    const avgViews = normalized.length > 0 ? Math.round(totalPeriodViews / normalized.length) : 0;
    const peakDay = normalized.reduce<(typeof normalized)[number] | null>(
        (best, d) => (!best || d.total_views > best.total_views ? d : best),
        null,
    );

    const rawMax = Math.max(...normalized.map((d) => d.total_views), 1);
    const niceMax = getNiceMax(rawMax);
    const ticks = [niceMax, Math.round(niceMax * 0.75), Math.round(niceMax * 0.5), Math.round(niceMax * 0.25), 0];

    // SVG coordinate box
    const width = 680;
    const height = 220;
    const padLeft = 40;
    const padRight = 14;
    const padTop = 14;
    const padBottom = 10;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const getX = (i: number) =>
        normalized.length <= 1 ? padLeft + plotW / 2 : padLeft + (i / (normalized.length - 1)) * plotW;
    const getY = (val: number) => padTop + plotH - (Math.max(0, Math.min(val, niceMax)) / niceMax) * plotH;

    const viewPoints = normalized.map((d, i) => ({ x: getX(i), y: getY(d.total_views) }));
    const uniquePoints = normalized.map((d, i) => ({ x: getX(i), y: getY(d.unique_visitors) }));

    const viewLinePath = buildSmoothPath(viewPoints);
    const uniqueLinePath = buildSmoothPath(uniquePoints);
    const baselineY = padTop + plotH;
    const areaPath =
        viewPoints.length > 1
            ? `${viewLinePath} L ${viewPoints[viewPoints.length - 1].x.toFixed(2)} ${baselineY} L ${viewPoints[0].x.toFixed(2)} ${baselineY} Z`
            : '';

    const labelStep = normalized.length <= 8 ? 1 : Math.ceil(normalized.length / 6);
    const activeDay = hoveredIndex !== null ? normalized[hoveredIndex] : null;
    const activePctX =
        hoveredIndex !== null && normalized.length > 0
            ? normalized.length === 1
                ? 50
                : (hoveredIndex / (normalized.length - 1)) * 100
            : 50;

    if (normalized.length === 0) {
        return (
            <div className="flex h-[240px] flex-col items-center justify-center text-center text-muted-foreground">
                <Activity className="mb-2.5 size-9 opacity-25" />
                <p className="text-sm font-medium">Belum ada data kunjungan</p>
                <p className="text-xs">Ubah rentang tanggal untuk melihat statistik lain.</p>
            </div>
        );
    }

    return (
        <div className="min-w-0 space-y-4">
            {/* Summary row + Chart mode toggle */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-4">
                    <div className="min-w-0 rounded-lg border bg-muted/40 px-2.5 py-1.5 sm:border-0 sm:bg-transparent sm:p-0">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Total Periode</p>
                        <p className="truncate text-sm font-bold tabular-nums sm:text-base">{totalPeriodViews.toLocaleString('id-ID')}</p>
                    </div>
                    <div className="hidden h-7 w-px bg-border sm:block" />
                    <div className="min-w-0 rounded-lg border bg-muted/40 px-2.5 py-1.5 sm:border-0 sm:bg-transparent sm:p-0">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Rata-rata/Hari</p>
                        <p className="truncate text-sm font-bold tabular-nums sm:text-base">{avgViews.toLocaleString('id-ID')}</p>
                    </div>
                    <div className="hidden h-7 w-px bg-border sm:block" />
                    <div className="min-w-0 rounded-lg border bg-muted/40 px-2.5 py-1.5 sm:border-0 sm:bg-transparent sm:p-0">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Puncak</p>
                        <p className="truncate text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400 sm:text-base">
                            {peakDay ? `${peakDay.total_views.toLocaleString('id-ID')}` : '0'}
                            {peakDay && (
                                <span className="ml-1 hidden text-xs font-normal text-muted-foreground md:inline">
                                    ({formatShortDate(peakDay.visited_date)})
                                </span>
                            )}
                        </p>
                    </div>
                </div>

                <div className="inline-flex w-fit shrink-0 items-center rounded-lg bg-muted p-0.5">
                    <button
                        type="button"
                        onClick={() => setMode('area')}
                        className={cn(
                            'inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                            mode === 'area' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
                        )}
                    >
                        <TrendingUp className="size-3.5" /> Area
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode('bar')}
                        className={cn(
                            'inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                            mode === 'bar' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
                        )}
                    >
                        <BarChart3 className="size-3.5" /> Bar
                    </button>
                </div>
            </div>

            {/* Chart canvas */}
            <div className="relative w-full min-w-0 select-none" onMouseLeave={() => setHoveredIndex(null)}>
                {activeDay && (
                    <div
                        className="pointer-events-none absolute top-0 z-20 w-44 rounded-lg border bg-popover/95 p-2.5 text-xs shadow-lg backdrop-blur-sm transition-all duration-75"
                        style={{
                            left: `clamp(0px, calc(${activePctX}% - 88px), calc(100% - 176px))`,
                        }}
                    >
                        <p className="mb-1.5 font-semibold text-foreground">{formatFullDate(activeDay.visited_date)}</p>
                        <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                                <span className="flex items-center gap-1.5 text-muted-foreground">
                                    <span className="size-2 rounded-full bg-blue-500" /> Views
                                </span>
                                <span className="font-semibold tabular-nums">{activeDay.total_views.toLocaleString('id-ID')}</span>
                            </div>
                            {hasUnique && (
                                <div className="flex items-center justify-between gap-2">
                                    <span className="flex items-center gap-1.5 text-muted-foreground">
                                        <span className="size-2 rounded-full bg-emerald-500" /> Unik
                                    </span>
                                    <span className="font-semibold tabular-nums">{activeDay.unique_visitors.toLocaleString('id-ID')}</span>
                                </div>
                            )}
                            <div className="mt-1 flex items-center justify-between border-t border-border/60 pt-1 text-[11px] text-muted-foreground">
                                <span>D: {activeDay.desktop_views}</span>
                                <span>M: {activeDay.mobile_views}</span>
                            </div>
                        </div>
                    </div>
                )}

                {mode === 'area' ? (
                    <svg viewBox={`0 0 ${width} ${height}`} className="h-[220px] w-full overflow-visible">
                        <defs>
                            <linearGradient id="visitorAreaGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.32" />
                                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.01" />
                            </linearGradient>
                            <linearGradient id="uniqueAreaGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
                                <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                            </linearGradient>
                        </defs>

                        {/* Horizontal gridlines + Y labels */}
                        {ticks.map((val, i) => {
                            const y = getY(val);
                            return (
                                <g key={i}>
                                    <line
                                        x1={padLeft}
                                        y1={y}
                                        x2={width - padRight}
                                        y2={y}
                                        className="stroke-border"
                                        strokeWidth="1"
                                        strokeDasharray={val === 0 ? undefined : '4 4'}
                                    />
                                    <text
                                        x={padLeft - 8}
                                        y={y + 3.5}
                                        textAnchor="end"
                                        className="fill-muted-foreground text-[10px] tabular-nums"
                                    >
                                        {val >= 1000 ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : val}
                                    </text>
                                </g>
                            );
                        })}

                        {/* Hover vertical guide */}
                        {hoveredIndex !== null && viewPoints[hoveredIndex] && (
                            <line
                                x1={viewPoints[hoveredIndex].x}
                                y1={padTop}
                                x2={viewPoints[hoveredIndex].x}
                                y2={baselineY}
                                className="stroke-muted-foreground/40"
                                strokeWidth="1"
                                strokeDasharray="3 3"
                            />
                        )}

                        {/* Area fills */}
                        {areaPath && <path d={areaPath} fill="url(#visitorAreaGrad)" />}
                        {hasUnique && uniquePoints.length > 1 && (
                            <path
                                d={`${uniqueLinePath} L ${uniquePoints[uniquePoints.length - 1].x.toFixed(2)} ${baselineY} L ${uniquePoints[0].x.toFixed(2)} ${baselineY} Z`}
                                fill="url(#uniqueAreaGrad)"
                            />
                        )}

                        {/* Lines */}
                        {viewPoints.length > 1 && (
                            <path
                                d={viewLinePath}
                                fill="none"
                                stroke="#3b82f6"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        )}
                        {hasUnique && uniquePoints.length > 1 && (
                            <path
                                d={uniqueLinePath}
                                fill="none"
                                stroke="#10b981"
                                strokeWidth="2"
                                strokeDasharray="5 4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        )}

                        {/* Active dots (always show single point or hovered point) */}
                        {viewPoints.map((pt, i) => {
                            const isActive = hoveredIndex === i || viewPoints.length === 1;
                            if (!isActive) return null;
                            return (
                                <g key={`dot-${i}`}>
                                    <circle cx={pt.x} cy={pt.y} r="7" fill="#3b82f6" fillOpacity="0.2" />
                                    <circle cx={pt.x} cy={pt.y} r="4" fill="#3b82f6" className="stroke-card" strokeWidth="2" />
                                    {hasUnique && uniquePoints[i] && (
                                        <>
                                            <circle cx={uniquePoints[i].x} cy={uniquePoints[i].y} r="6" fill="#10b981" fillOpacity="0.2" />
                                            <circle
                                                cx={uniquePoints[i].x}
                                                cy={uniquePoints[i].y}
                                                r="3.5"
                                                fill="#10b981"
                                                className="stroke-card"
                                                strokeWidth="1.5"
                                            />
                                        </>
                                    )}
                                </g>
                            );
                        })}

                        {/* Invisible hover hit zones */}
                        {normalized.map((_, i) => {
                            const step = normalized.length > 1 ? plotW / (normalized.length - 1) : plotW;
                            const x = normalized.length > 1 ? Math.max(padLeft, getX(i) - step / 2) : padLeft;
                            const w = normalized.length > 1 ? Math.min(step, width - padRight - x) : plotW;
                            return (
                                <rect
                                    key={`hit-${i}`}
                                    x={x}
                                    y={padTop}
                                    width={Math.max(w, 8)}
                                    height={plotH}
                                    fill="transparent"
                                    className="cursor-pointer"
                                    onMouseEnter={() => setHoveredIndex(i)}
                                    onClick={() => setHoveredIndex(i)}
                                />
                            );
                        })}
                    </svg>
                ) : (
                    <div className="flex h-[220px] flex-col justify-end">
                        <div className="relative flex h-[200px] w-full items-end border-b border-border pl-10">
                            {/* Gridlines behind bars */}
                            <div className="pointer-events-none absolute inset-0 left-10 flex flex-col justify-between">
                                {[0, 1, 2, 3].map((row) => (
                                    <div key={row} className="w-full border-t border-dashed border-border/70" />
                                ))}
                            </div>
                            {/* Y labels */}
                            <div className="pointer-events-none absolute inset-y-0 left-0 flex w-8 flex-col justify-between text-right text-[10px] tabular-nums text-muted-foreground">
                                <span>{niceMax}</span>
                                <span>{Math.round(niceMax * 0.66)}</span>
                                <span>{Math.round(niceMax * 0.33)}</span>
                                <span>0</span>
                            </div>

                            <div
                                className={cn(
                                    'relative z-10 flex h-full w-full items-end',
                                    normalized.length > 35 ? 'gap-px' : normalized.length > 14 ? 'gap-0.5' : 'gap-1.5',
                                )}
                            >
                                {normalized.map((day, i) => {
                                    const viewPct = Math.max((day.total_views / niceMax) * 100, day.total_views > 0 ? 3 : 0);
                                    const uniqPct =
                                        day.total_views > 0 ? Math.min(100, (day.unique_visitors / day.total_views) * 100) : 0;
                                    const isActive = hoveredIndex === i;

                                    return (
                                        <div
                                            key={day.visited_date}
                                            className="relative flex h-full min-w-0 flex-1 cursor-pointer items-end justify-center"
                                            onMouseEnter={() => setHoveredIndex(i)}
                                            onClick={() => setHoveredIndex(i)}
                                        >
                                            <div
                                                className={cn(
                                                    'relative w-full max-w-[36px] overflow-hidden rounded-t-md bg-blue-500/80 transition-all',
                                                    isActive && 'bg-blue-600 ring-2 ring-blue-500/30',
                                                )}
                                                style={{ height: `${viewPct}%` }}
                                            >
                                                {hasUnique && (
                                                    <div
                                                        className="absolute inset-x-0 bottom-0 bg-emerald-500/85"
                                                        style={{ height: `${uniqPct}%` }}
                                                    />
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}

                {/* X-axis labels */}
                <div className="mt-1.5 flex w-full items-center justify-between pl-10 text-[10px] tabular-nums text-muted-foreground">
                    {normalized.map((day, i) => {
                        const show = i === 0 || i === normalized.length - 1 || i % labelStep === 0;
                        if (normalized.length > 8 && !show) return null;
                        return (
                            <span
                                key={`xlbl-${day.visited_date}`}
                                className={normalized.length > 8 ? 'whitespace-nowrap' : 'min-w-0 flex-1 truncate text-center'}
                            >
                                {formatShortDate(day.visited_date)}
                            </span>
                        );
                    })}
                </div>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center justify-end gap-4 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-blue-500" />
                    <span>Total Page Views</span>
                </div>
                {hasUnique && (
                    <div className="flex items-center gap-1.5">
                        <span className={cn('h-0.5 w-3.5 rounded-full bg-emerald-500', mode === 'area' && 'border-t-2 border-dashed border-emerald-500 bg-transparent')} />
                        <span>Visitor Unik</span>
                    </div>
                )}
            </div>
        </div>
    );
}

export function DeviceChart({ data }: { data: DailyVisit[] }) {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    const normalized = useMemo(
        () =>
            data.map((d) => ({
                visited_date: d.visited_date,
                desktop: Number(d.desktop_views) || 0,
                mobile: Number(d.mobile_views) || 0,
                total: (Number(d.desktop_views) || 0) + (Number(d.mobile_views) || 0),
            })),
        [data],
    );

    const totalDesktop = normalized.reduce((sum, d) => sum + d.desktop, 0);
    const totalMobile = normalized.reduce((sum, d) => sum + d.mobile, 0);
    const grandTotal = totalDesktop + totalMobile;
    const desktopPct = grandTotal > 0 ? Math.round((totalDesktop / grandTotal) * 100) : 0;
    const mobilePct = grandTotal > 0 ? 100 - desktopPct : 0;

    const maxTotal = Math.max(...normalized.map((d) => d.total), 1);
    const labelStep = normalized.length <= 8 ? 1 : Math.ceil(normalized.length / 6);
    const activeDay = hoveredIndex !== null ? normalized[hoveredIndex] : null;
    const activePctX =
        hoveredIndex !== null && normalized.length > 0
            ? normalized.length === 1
                ? 50
                : (hoveredIndex / (normalized.length - 1)) * 100
            : 50;

    if (normalized.length === 0 || grandTotal === 0) {
        return (
            <div className="flex h-[220px] flex-col items-center justify-center text-center text-muted-foreground">
                <Monitor className="mb-2.5 size-9 opacity-25" />
                <p className="text-sm font-medium">Belum ada data perangkat</p>
            </div>
        );
    }

    return (
        <div className="min-w-0 space-y-5">
            {/* Summary proportion cards */}
            <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-3">
                    <div className="flex min-w-0 items-center gap-3 rounded-xl border bg-blue-500/5 p-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400">
                            <Monitor className="size-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs text-muted-foreground">Desktop</p>
                            <p className="truncate text-base font-bold tabular-nums">
                                {totalDesktop.toLocaleString('id-ID')}{' '}
                                <span className="text-xs font-medium text-blue-600 dark:text-blue-400">({desktopPct}%)</span>
                            </p>
                        </div>
                    </div>

                    <div className="flex min-w-0 items-center gap-3 rounded-xl border bg-emerald-500/5 p-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            <Smartphone className="size-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs text-muted-foreground">Mobile</p>
                            <p className="truncate text-base font-bold tabular-nums">
                                {totalMobile.toLocaleString('id-ID')}{' '}
                                <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">({mobilePct}%)</span>
                            </p>
                        </div>
                    </div>
                </div>

                {/* Combined ratio bar */}
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
                    <div className="bg-blue-500 transition-all duration-500" style={{ width: `${desktopPct}%` }} />
                    <div className="bg-emerald-500 transition-all duration-500" style={{ width: `${mobilePct}%` }} />
                </div>
            </div>

            {/* Stacked daily chart */}
            <div className="relative min-w-0 select-none" onMouseLeave={() => setHoveredIndex(null)}>
                {activeDay && (
                    <div
                        className="pointer-events-none absolute -top-2 z-20 w-40 rounded-lg border bg-popover/95 p-2 text-xs shadow-lg backdrop-blur-sm"
                        style={{
                            left: `clamp(0px, calc(${activePctX}% - 80px), calc(100% - 160px))`,
                        }}
                    >
                        <p className="mb-1 font-semibold">{formatShortDate(activeDay.visited_date)}</p>
                        <div className="space-y-0.5 tabular-nums">
                            <div className="flex justify-between">
                                <span className="flex items-center gap-1.5 text-muted-foreground">
                                    <span className="size-2 rounded-full bg-blue-500" /> Desktop
                                </span>
                                <span className="font-semibold">{activeDay.desktop}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="flex items-center gap-1.5 text-muted-foreground">
                                    <span className="size-2 rounded-full bg-emerald-500" /> Mobile
                                </span>
                                <span className="font-semibold">{activeDay.mobile}</span>
                            </div>
                        </div>
                    </div>
                )}

                <div
                    className={cn(
                        'flex h-[155px] w-full items-end border-b border-border',
                        normalized.length > 35 ? 'gap-px' : normalized.length > 14 ? 'gap-0.5' : 'gap-1.5',
                    )}
                >
                    {normalized.map((day, i) => {
                        const heightPct = day.total > 0 ? Math.max((day.total / maxTotal) * 100, 5) : 0;
                        const deskShare = day.total > 0 ? (day.desktop / day.total) * 100 : 0;
                        const mobShare = day.total > 0 ? (day.mobile / day.total) * 100 : 0;
                        const isActive = hoveredIndex === i;

                        return (
                            <div
                                key={day.visited_date}
                                className="flex h-full min-w-0 flex-1 cursor-pointer items-end justify-center"
                                onMouseEnter={() => setHoveredIndex(i)}
                                onClick={() => setHoveredIndex(i)}
                            >
                                <div
                                    className={cn(
                                        'flex w-full max-w-[34px] flex-col overflow-hidden rounded-t-md transition-opacity',
                                        hoveredIndex !== null && !isActive && 'opacity-45',
                                        isActive && 'ring-2 ring-primary/30',
                                    )}
                                    style={{ height: `${heightPct}%` }}
                                >
                                    {deskShare > 0 && <div className="w-full bg-blue-500" style={{ height: `${deskShare}%` }} />}
                                    {mobShare > 0 && <div className="w-full bg-emerald-500" style={{ height: `${mobShare}%` }} />}
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="mt-1.5 flex w-full items-center justify-between text-[10px] tabular-nums text-muted-foreground">
                    {normalized.map((day, i) => {
                        const show = i === 0 || i === normalized.length - 1 || i % labelStep === 0;
                        if (normalized.length > 8 && !show) return null;
                        return (
                            <span
                                key={`dlbl-${day.visited_date}`}
                                className={normalized.length > 8 ? 'whitespace-nowrap' : 'min-w-0 flex-1 truncate text-center'}
                            >
                                {formatShortDate(day.visited_date)}
                            </span>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

export function BrowserChart({ data }: { data: BrowserStat[] }) {
    const [hovered, setHovered] = useState<number | null>(null);

    const normalized = useMemo(
        () => data.map((b) => ({ browser: b.browser, total: Number(b.total) || 0 })).filter((b) => b.total > 0),
        [data],
    );

    const grandTotal = normalized.reduce((sum, b) => sum + b.total, 0);

    if (normalized.length === 0 || grandTotal === 0) {
        return (
            <div className="flex h-[200px] flex-col items-center justify-center text-center text-muted-foreground">
                <Monitor className="mb-2.5 size-9 opacity-25" />
                <p className="text-sm font-medium">Belum ada data browser</p>
            </div>
        );
    }

    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;

    const segments = normalized.map((b, i) => {
        const fraction = b.total / grandTotal;
        const dash = fraction * circumference;
        const offset = -cumulative * circumference;
        cumulative += fraction;
        return {
            ...b,
            pct: Math.round(fraction * 100),
            color: BROWSER_COLORS[i % BROWSER_COLORS.length],
            dash,
            offset,
        };
    });

    const activeSeg = hovered !== null ? segments[hovered] : null;

    return (
        <div className="grid min-w-0 items-center gap-6 sm:grid-cols-[176px_1fr]" onMouseLeave={() => setHovered(null)}>
            {/* Donut SVG */}
            <div className="relative mx-auto flex size-[164px] items-center justify-center">
                <svg viewBox="0 0 148 148" className="size-full -rotate-90">
                    <circle cx="74" cy="74" r={radius} fill="none" className="stroke-muted" strokeWidth="18" />
                    {segments.map((seg, i) => {
                        const isActive = hovered === i;
                        return (
                            <circle
                                key={seg.browser}
                                cx="74"
                                cy="74"
                                r={radius}
                                fill="none"
                                stroke={seg.color}
                                strokeWidth={isActive ? 22 : 18}
                                strokeDasharray={`${seg.dash} ${circumference}`}
                                strokeDashoffset={seg.offset}
                                className="cursor-pointer transition-all duration-200"
                                opacity={hovered === null || isActive ? 1 : 0.35}
                                onMouseEnter={() => setHovered(i)}
                            />
                        );
                    })}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-xl font-bold tabular-nums leading-none">
                        {activeSeg ? `${activeSeg.pct}%` : grandTotal.toLocaleString('id-ID')}
                    </span>
                    <span className="mt-1 max-w-[84px] truncate text-[11px] text-muted-foreground">
                        {activeSeg ? activeSeg.browser : 'Total'}
                    </span>
                </div>
            </div>

            {/* Breakdown list */}
            <div className="min-w-0 space-y-3">
                {segments.map((seg, i) => {
                    const isActive = hovered === i;
                    return (
                        <div
                            key={seg.browser}
                            onMouseEnter={() => setHovered(i)}
                            className={cn(
                                'cursor-pointer space-y-1.5 rounded-lg p-1.5 transition-colors',
                                isActive ? 'bg-muted/70' : 'hover:bg-muted/40',
                            )}
                        >
                            <div className="flex items-center justify-between gap-2 text-sm">
                                <span className="flex min-w-0 items-center gap-2 font-medium">
                                    <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: seg.color }} />
                                    <span className="truncate">{seg.browser}</span>
                                </span>
                                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                                    <strong className="font-semibold text-foreground">{seg.total.toLocaleString('id-ID')}</strong> ({seg.pct}%)
                                </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{ width: `${seg.pct}%`, backgroundColor: seg.color }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
