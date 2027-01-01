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
import { useForm } from '@inertiajs/react';
import { PencilIcon, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { CategoryProps } from './Type';

export const ModalEditCategory = ({ category }: { category: CategoryProps }) => {
    const { data, setData, patch, processing, errors } = useForm({
        name: category.name || '',
    });

    const [open, setOpen] = useState<boolean>(false);

    const updateCategory = (e: React.FormEvent) => {
        e.preventDefault();
        patch(route('category.update', category.id), {
            preserveScroll: true,
            onSuccess: () => setOpen(false),
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="icon" className="size-8 border-amber-500/40 text-amber-600 hover:bg-amber-500/10 hover:text-amber-700 dark:text-amber-400">
                    <PencilIcon className="size-4" />
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogTitle>Ubah kategori {category.name}?</DialogTitle>
                <DialogDescription>
                    Mengubah kategori ini akan memperbarui semua postingan terkait.
                </DialogDescription>
                <form onSubmit={updateCategory}>
                    <div className="flex items-center space-x-2">
                        <div className="grid flex-1 gap-2">
                            <Label htmlFor="name">Nama Kategori</Label>
                            <Input
                                id="name"
                                type="text"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                            />
                            <InputError message={errors.name} className="mt-2" />
                        </div>
                    </div>
                    <DialogFooter className="mt-4 gap-2">
                        <DialogClose asChild>
                            <Button variant="secondary">Cancel</Button>
                        </DialogClose>
                        <Button asChild>
                            <button type="submit" disabled={processing}>
                                Simpan
                            </button>
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export const ModalDeleteCategory = ({ category }: { category: CategoryProps }) => {
    const { delete: destroy, processing } = useForm({
        id: category.id || '',
    });
    const [open, setOpen] = useState<boolean>(false);

    const deleteCategory = (category: CategoryProps) => {
        destroy(route('category.destroy', category.id), {
            preserveScroll: true,
            onSuccess: () => setOpen(false),
        });
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="icon" className="size-8 border-red-500/40 text-red-600 hover:bg-red-500/10 hover:text-red-700 dark:text-red-400">
                    <Trash2 className="size-4" />
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogTitle>Apakah anda ingin mengapus {category.name}?</DialogTitle>
                <DialogDescription>
                    Perhatian menghapus kategori menyebabkan data postingan blog juga ikut terhapus
                </DialogDescription>
                <DialogFooter className="gap-2">
                    <DialogClose asChild>
                        <Button variant="secondary">Cancel</Button>
                    </DialogClose>
                    <Button variant="destructive" asChild>
                        <button onClick={() => deleteCategory(category)} disabled={processing}>
                            Delete
                        </button>
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
