import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm } from '@inertiajs/react';
import { CirclePlus, LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { UserParams } from '../Index';

export const ModalFormUser = ({ user, roles = [] }: { user?: UserParams; roles?: string[] }) => {
    const [open, setOpen] = useState<boolean>(false);

    const { data, setData, errors, post, patch, processing, reset } = useForm({
        name: user?.name || '',
        email: user?.email || '',
        username: user?.username || '',
        password: '',
        password_confirmation: '',
        role: user?.role || (roles.length > 0 ? roles[0] : ''),
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        (user ? patch : post)(`users/${user?.id || ''}`, {
            onSuccess: () => {
                reset();
                setOpen(false);
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    variant={user ? 'ghost' : 'default'}
                    size={user ? 'sm' : 'default'}
                    className={
                        user
                            ? 'hover:bg-secondary w-full justify-start rounded-sm px-2 py-1 text-start text-sm font-normal'
                            : 'cursor-pointer'
                    }
                >
                    {user ? (
                        'Edit'
                    ) : (
                        <>
                            <CirclePlus className="mr-2 size-4" />
                            Pengguna
                        </>
                    )}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90dvh] max-w-[calc(100vw-1.5rem)] overflow-y-auto sm:max-w-lg">
                <DialogTitle>{user ? 'Edit' : 'Tambah'} pengguna</DialogTitle>
                <DialogDescription>
                    {user ? 'Edit' : 'Tambah'} pengguna yang dapat mengakses sistem
                </DialogDescription>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-4 sm:items-center sm:gap-4">
                        <Label htmlFor="name" className="sm:text-right">
                            Name
                        </Label>
                        <div className="sm:col-span-3">
                            <Input
                                id="name"
                                defaultValue={user?.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="Masukan Nama"
                            />
                            <InputError message={errors.name} className="mt-2" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-4 sm:items-center sm:gap-4">
                        <Label htmlFor="username" className="sm:text-right">
                            Username (Login)
                        </Label>
                        <div className="sm:col-span-3">
                            <Input
                                id="username"
                                defaultValue={user?.username}
                                placeholder="Masukan username"
                                onChange={(e) => setData('username', e.target.value)}
                            />
                            <InputError message={errors.username} className="mt-2" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-4 sm:items-center sm:gap-4">
                        <Label htmlFor="email" className="sm:text-right">
                            Email
                        </Label>
                        <div className="sm:col-span-3">
                            <Input
                                id="email"
                                defaultValue={user?.email}
                                placeholder="Masukan email"
                                onChange={(e) => setData('email', e.target.value)}
                            />
                            <InputError message={errors.email} className="mt-2" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-4 sm:items-center sm:gap-4">
                        <Label htmlFor="role" className="sm:text-right">
                            Role
                        </Label>
                        <div className="sm:col-span-3">
                            <Select value={data.role} onValueChange={(value) => setData('role', value)}>
                                <SelectTrigger clearable={false}>
                                    <SelectValue placeholder="Pilih role" />
                                </SelectTrigger>
                                <SelectContent>
                                    {roles.map((role) => (
                                        <SelectItem key={role} value={role}>
                                            {role}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.role} className="mt-2" />
                        </div>
                    </div>
                    {user && (
                        <span className="text-sm text-amber-600 dark:text-amber-400">
                            Masukan password jika ingin diganti
                        </span>
                    )}
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-4 sm:items-center sm:gap-4">
                        <Label htmlFor="password" className="sm:text-right">
                            Password
                        </Label>
                        <div className="sm:col-span-3">
                            <Input
                                id="password"
                                placeholder="Masukan password"
                                type="password"
                                onChange={(e) => setData('password', e.target.value)}
                            />
                            <InputError message={errors.password} className="mt-2" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-4 sm:items-center sm:gap-4">
                        <Label htmlFor="confirm_password" className="sm:text-right">
                            Konfirmasi Password
                        </Label>
                        <Input
                            id="confirm_password"
                            placeholder="Masukan Konfirmasi Password"
                            className="sm:col-span-3"
                            type="password"
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                        />
                    </div>
                </div>
                <DialogFooter className="gap-2">
                    <DialogClose asChild>
                        <Button variant="secondary" type="button">
                            Cancel
                        </Button>
                    </DialogClose>
                    <Button disabled={processing} className="cursor-pointer" asChild>
                        <button onClick={submit}>
                            {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                            Simpan
                        </button>
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export const ModalDeleteUser = ({ user }: { user: UserParams }) => {
    const { delete: destroy, processing } = useForm({
        id: user.id || '',
    });
    const [open, setOpen] = useState<boolean>(false);

    const deletePost = (user: UserParams) => {
        destroy(route('users.destroy', user.id), {
            preserveScroll: true,
            onSuccess: () => setOpen(false),
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <button className="hover:bg-secondary w-full rounded-sm px-2 py-1 text-start text-sm text-red-500">
                    Hapus
                </button>
            </DialogTrigger>
            <DialogContent>
                <DialogTitle>Hapus Pengguna</DialogTitle>
                <DialogDescription>
                    Apakah anda ingin menghapus pengguna {user.name}
                </DialogDescription>
                <DialogFooter className="gap-2">
                    <DialogClose asChild>
                        <Button variant="secondary">Cancel</Button>
                    </DialogClose>
                    <Button disabled={processing} variant="destructive" asChild>
                        <button onClick={() => deletePost(user)} disabled={processing}>
                            {processing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                            Delete
                        </button>
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
