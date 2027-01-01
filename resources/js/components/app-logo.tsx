import { asset } from '@/lib/utils';

export default function AppLogo() {
    return (
        <>
            <div className="border-border flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg border bg-white p-0.5 shadow-xs">
                <img
                    src={asset('assets/logo-kis-new.png')}
                    alt="KIS"
                    className="size-full object-contain"
                />
            </div>
            <div className="ml-1 grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">Kajian Islam Sangatta</span>
                <span className="text-muted-foreground truncate text-[11px]">Panel Admin</span>
            </div>
        </>
    );
}
