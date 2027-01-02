import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { type NavItem, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    Airplay,
    AudioLines,
    CalendarDays,
    DatabaseBackup,
    FolderTree,
    Gauge,
    HeartPulse,
    History,
    LayoutGrid,
    MessageCircleQuestion,
    Newspaper,
    Radio,
    ScrollText,
    Server,
    Settings,
    Tags,
    Users,
} from 'lucide-react';
import AppLogo from './app-logo';
import { NavFooter } from './nav-footer';

const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        url: '/dashboard',
        icon: LayoutGrid,
    },
];

const Blog: NavItem[] = [
    {
        title: 'Banner',
        url: '/banner',
        icon: Airplay,
    },
    {
        title: 'Postingan',
        url: '/posts',
        icon: Newspaper,
    },
    {
        title: 'Kategori',
        url: '/category',
        icon: FolderTree,
    },
    {
        title: 'Tag',
        url: '/tag',
        icon: Tags,
    },
];

const radioMenu: NavItem[] = [
    {
        title: 'Channel',
        url: '/channels',
        icon: Radio,
    },
    {
        title: 'Live Stream',
        url: '/radio/live-stream',
        icon: AudioLines,
    },
    {
        title: 'Audio Rekaman',
        url: '/recordings',
        icon: Airplay,
    },
    {
        title: 'Jadwal Kajian',
        url: '/schedules',
        icon: CalendarDays,
    },
];

const systemMenu: NavItem[] = [
    {
        title: 'Visitor Stats',
        url: '/visitors',
        icon: Activity,
    },
    {
        title: 'Status Layanan',
        url: '/system-health',
        icon: HeartPulse,
    },
    {
        title: 'System Logs',
        url: '/log',
        icon: Server,
    },
    {
        title: 'Activity Log',
        url: '/activity-logs',
        icon: ScrollText,
    },
    {
        title: 'Backup & Restore',
        url: '/backup',
        icon: DatabaseBackup,
    },
    {
        title: 'Changelog',
        url: '/changelog',
        icon: History,
    },
    {
        title: 'Pengaturan Situs',
        url: '/settings/site',
        icon: Settings,
    },
    {
        title: 'Horizon Queue',
        url: '/horizon',
        icon: Gauge,
        isExternal: true,
    },
];

const footerNavItems: NavItem[] = [
    {
        title: 'Manajemen User',
        url: '/users',
        icon: Users,
    },
];

export function AppSidebar() {
    const { auth, app_version, pending_qna_count } = usePage<
        SharedData & { app_version?: string; pending_qna_count?: number }
    >().props;
    const isSuperAdmin = auth.roles?.includes('super-admin');

    const blogItems: NavItem[] = [
        ...Blog,
        {
            title: 'Pending / Q&A',
            url: '/posts?status=pending',
            icon: MessageCircleQuestion,
            badge: pending_qna_count || 0,
        },
    ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/dashboard" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} title="Platform" />
                <NavMain items={blogItems} title="Blog" />
                <NavMain items={radioMenu} title="Radio" />
                <NavMain
                    items={systemMenu.filter(
                        (item) =>
                            isSuperAdmin ||
                            !['/log', '/system-health', '/activity-logs', '/backup', '/horizon'].includes(item.url),
                    )}
                    title="Sistem"
                />
            </SidebarContent>

            <SidebarFooter>
                {isSuperAdmin && <NavFooter items={footerNavItems} className="mt-auto" />}
                <NavUser />
                {app_version && (
                    <Link
                        href="/changelog"
                        className="text-muted-foreground hover:text-foreground flex items-center justify-between border-t px-2 pt-2 text-[11px] transition-colors group-data-[collapsible=icon]:hidden"
                    >
                        <span>Versi</span>
                        <span className="bg-muted text-foreground rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                            {app_version}
                        </span>
                    </Link>
                )}
            </SidebarFooter>
        </Sidebar>
    );
}
