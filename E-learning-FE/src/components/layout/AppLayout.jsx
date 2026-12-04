import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
    BookOpen,
    ClipboardList,
    GraduationCap,
    History,
    LayoutDashboard,
    Library,
    LogOut,
    Menu,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { initials } from '@/lib/format';
import { cn } from '@/lib/utils';

const NAV = {
    student: [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
        { to: '/courses', label: 'Browse Courses', icon: Library },
        { to: '/my-courses', label: 'My Courses', icon: BookOpen },
        { to: '/tests', label: 'Tests', icon: ClipboardList },
        { to: '/results', label: 'Results', icon: History },
    ],
    admin: [
        { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
        { to: '/admin/courses', label: 'Courses', icon: Library },
        { to: '/admin/tests', label: 'Tests', icon: ClipboardList },
    ],
};

function Brand() {
    return (
        <div className="flex items-center gap-2 font-semibold">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <GraduationCap className="size-5" />
            </div>
            <span>LearnHub</span>
        </div>
    );
}

function NavItems({ items, onNavigate }) {
    return (
        <nav className="flex flex-col gap-1">
            {items.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                        cn(
                            'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                            isActive
                                ? 'bg-primary text-primary-foreground'
                                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        )
                    }
                >
                    <Icon className="size-4" />
                    {label}
                </NavLink>
            ))}
        </nav>
    );
}

export default function AppLayout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);
    const items = NAV[user.role] ?? [];

    const handleLogout = () => {
        logout();
        toast.success('You have been logged out');
        navigate('/login', { replace: true });
    };

    return (
        <div className="min-h-svh bg-muted/30">
            {/* Desktop sidebar */}
            <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r bg-background p-4 lg:flex">
                <div className="mb-6 px-2">
                    <Brand />
                </div>
                <NavItems items={items} />
                <div className="mt-auto px-2 text-xs text-muted-foreground">
                    Signed in as <span className="font-medium capitalize">{user.role}</span>
                </div>
            </aside>

            <div className="lg:pl-60">
                <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur sm:px-6">
                    <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                        <SheetTrigger asChild>
                            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                                <Menu />
                            </Button>
                        </SheetTrigger>
                        <SheetContent side="left" className="w-64 p-4">
                            <SheetHeader className="mb-4 p-0">
                                <SheetTitle>
                                    <Brand />
                                </SheetTitle>
                            </SheetHeader>
                            <NavItems items={items} onNavigate={() => setMobileOpen(false)} />
                        </SheetContent>
                    </Sheet>

                    <div className="lg:hidden">
                        <Brand />
                    </div>

                    <div className="ml-auto flex items-center gap-3">
                        <Badge variant="outline" className="hidden capitalize sm:inline-flex">
                            {user.role}
                        </Badge>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-9 gap-2 px-2" aria-label="Account menu">
                                    <Avatar className="size-7">
                                        <AvatarFallback className="text-xs">{initials(user.name)}</AvatarFallback>
                                    </Avatar>
                                    <span className="hidden max-w-40 truncate text-sm sm:inline">{user.name}</span>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56">
                                <DropdownMenuLabel>
                                    <div className="truncate font-medium">{user.name}</div>
                                    <div className="truncate text-xs font-normal text-muted-foreground">{user.email}</div>
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={handleLogout} variant="destructive">
                                    <LogOut /> Log out
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </header>

                <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
