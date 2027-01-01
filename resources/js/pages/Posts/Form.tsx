'use client';
import Editor from '@/components/Editor';
import InputError from '@/components/input-error';
import { MultiSelect } from '@/components/multi-select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import axios from 'axios';
import { ArrowLeft, CheckCircle, Eye, LoaderCircle, Save } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CategoryProps } from '../Categories/Partials/Type';
import { TagPropsSelect } from '../Tags/Partials/Type';
import { PageSettingsProps, PostProps } from './Partials/Type';
import PreviewModal from './Partials/PreviewModal';
import UploadImage from './Partials/UploadImage';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Postingan Blog',
        href: '/posts/',
    },
    {
        title: 'Form Postingan Blog',
        href: '/',
    },
];

type FormAddProps = {
    posts: PostProps;
    page_settings: PageSettingsProps;
    categories: Array<CategoryProps>;
    tags: Array<TagPropsSelect>;
    status: Array<number>;
};

type DraftStatus = 'idle' | 'saving' | 'saved' | 'error';

export default function Form({ posts, page_settings, categories, tags, status }: FormAddProps) {
    const { errors } = usePage().props;
    const [processing, setProcessing] = useState<boolean>();
    const [previewOpen, setPreviewOpen] = useState(false);
    const [draftStatus, setDraftStatus] = useState<DraftStatus>('idle');
    const [savedAt, setSavedAt] = useState<string | null>(null);
    const [draftPostId, setDraftPostId] = useState<number | null>(posts.id ?? null);
    const [draftUpdateUrl, setDraftUpdateUrl] = useState<string | null>(
        posts.id ? page_settings.url : null,
    );
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isFirstRender = useRef(true);

    const { data, setData, reset } = useForm({
        title: posts.title || '',
        category_id: posts.category?.id || '',
        description: posts.description || '',
        image: posts.image || '',
        status: posts.status || '',
        tags: posts.tags?.map((tag) => tag.value) || [],
    });

    // Debounced auto-save
    const performAutosave = useCallback(async () => {
        if (!data.title || data.title.trim() === '') return;

        setDraftStatus('saving');
        try {
            const autosaveUrl = draftPostId
                ? `/posts/autosave/${draftPostId}`
                : '/posts/autosave';

            const response = await axios.post(autosaveUrl, {
                title: data.title,
                description: data.description,
                category_id: data.category_id || null,
                tags: data.tags.length > 0 ? data.tags : null,
            });

            setDraftPostId(response.data.id);
            setDraftUpdateUrl(response.data.url);
            setSavedAt(response.data.saved_at);
            setDraftStatus('saved');
        } catch {
            setDraftStatus('error');
        }
    }, [data.title, data.description, data.category_id, data.tags, draftPostId]);

    // Watch form changes and trigger auto-save with debounce
    useEffect(() => {
        // Skip first render
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        // Don't auto-save if editing an already published/pending/archived post
        if (posts.id && posts.status !== 'draft' && posts.status !== '') {
            return;
        }

        if (timerRef.current) clearTimeout(timerRef.current);

        timerRef.current = setTimeout(() => {
            performAutosave();
        }, 3000);

        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, [data.title, data.description, data.category_id, data.tags]);

    function onSubmit(e: React.FormEvent) {
        e.preventDefault();

        // Jika post sudah punya ID dari auto-save, kirim update request
        const submitUrl = draftUpdateUrl || page_settings.url;
        const submitMethod = draftUpdateUrl && !posts.id ? 'PATCH' : page_settings.method;

        router.post(
            submitUrl,
            {
                _method: submitMethod === 'POST' ? 'POST' : 'PATCH',
                ...data,
            },
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onSuccess: () => (page_settings.method == 'POST' ? reset() : ''),
                onFinish: () => setProcessing(false),
            },
        );
    }

    // Image preview URL for PreviewModal
    const imagePreviewUrl =
        typeof data.image === 'object' && data.image !== null
            ? URL.createObjectURL(data.image as unknown as Blob)
            : posts.imageSrc || undefined;

    // Selected tags for preview
    const selectedTags = tags.filter((tag) => data.tags.includes(tag.value));

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={page_settings.title} />
            <div className="px-4 py-6 sm:px-6">
                <div className="mb-5 flex flex-col justify-between gap-3 border-b pb-4 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                        <Button variant="outline" size="icon" className="mt-0.5 size-9 shrink-0" asChild>
                            <Link href="/posts" aria-label="Kembali ke daftar postingan">
                                <ArrowLeft className="size-4" />
                            </Link>
                        </Button>
                        <div className="space-y-0.5">
                            <h1 className="text-xl font-bold tracking-tight">{page_settings.title}</h1>
                            <p className="text-muted-foreground text-sm">{page_settings.description}</p>
                        </div>
                    </div>

                    {/* Draft Status Indicator */}
                    <div className="flex items-center gap-2 text-xs font-medium sm:text-sm">
                        {draftStatus === 'saving' && (
                            <span className="flex items-center gap-1.5 rounded-full bg-amber-500/12 px-3 py-1.5 text-amber-700 dark:text-amber-300">
                                <LoaderCircle className="size-3.5 animate-spin" />
                                Menyimpan draft...
                            </span>
                        )}
                        {draftStatus === 'saved' && savedAt && (
                            <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-1.5 text-emerald-700 dark:text-emerald-300">
                                <CheckCircle className="size-3.5" />
                                Draft tersimpan {savedAt}
                            </span>
                        )}
                        {draftStatus === 'error' && (
                            <span className="flex items-center gap-1.5 rounded-full bg-red-500/12 px-3 py-1.5 text-red-700 dark:text-red-300">
                                Gagal menyimpan draft
                            </span>
                        )}
                    </div>
                </div>

                <form onSubmit={onSubmit} className="grid gap-6 xl:grid-cols-12">
                    {/* Main Writing Area (left, wide) */}
                    <div className="space-y-5 xl:col-span-8">
                        <div className="bg-card space-y-5 rounded-xl border p-4 shadow-xs sm:p-6">
                            <div className="space-y-2">
                                <Label htmlFor="title" className="text-sm font-semibold">
                                    Judul Artikel
                                </Label>
                                <Input
                                    id="title"
                                    type="text"
                                    className="h-11 w-full text-base font-medium"
                                    value={data.title}
                                    onChange={(e) => setData('title', e.target.value)}
                                    placeholder="Tulis judul artikel yang jelas dan menarik..."
                                />
                                <InputError message={errors.title} />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="description" className="text-sm font-semibold">
                                    Isi Artikel
                                </Label>
                                <Editor
                                    content={data.description}
                                    setContent={(newContent) =>
                                        setData('description', newContent)
                                    }
                                />
                                <InputError message={errors.description} />
                            </div>
                        </div>
                    </div>

                    {/* Publish & Metadata Sidebar (right) */}
                    <div className="space-y-5 xl:col-span-4">
                        <div className="bg-card space-y-4 rounded-xl border p-4 shadow-xs sm:p-5 xl:sticky xl:top-6">
                            <h2 className="text-sm font-semibold">Publikasi</h2>

                            <div className="space-y-2">
                                <Label htmlFor="status">Status</Label>
                                <Select
                                    value={data.status}
                                    onValueChange={(value) => setData('status', value)}
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Pilih Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {status.map((st, index) => (
                                            <SelectItem
                                                key={index}
                                                value={`${st}`}
                                                className="capitalize"
                                            >
                                                {st}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={errors.status} />
                            </div>

                            <div className="flex items-center gap-2 pt-1">
                                <Button disabled={processing} type="submit" className="flex-1 cursor-pointer">
                                    {processing && (
                                        <LoaderCircle className="mr-1.5 size-4 animate-spin" />
                                    )}
                                    <Save className="mr-1.5 size-4" />
                                    Simpan
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="cursor-pointer"
                                    onClick={() => setPreviewOpen(true)}
                                >
                                    <Eye className="mr-1.5 size-4" />
                                    Preview
                                </Button>
                            </div>

                            <div className="space-y-4 border-t pt-4">
                                <div className="space-y-2">
                                    <Label htmlFor="kategori">Kategori</Label>
                                    <Select
                                        value={`${data.category_id}`}
                                        onValueChange={(value) => setData('category_id', value)}
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Pilih Kategori" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {categories.map((category) => (
                                                <SelectItem
                                                    key={category.id}
                                                    value={`${category.id}`}
                                                >
                                                    {category.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError message={errors.category_id} />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="tags">Tag</Label>
                                    <MultiSelect
                                        options={tags}
                                        onValueChange={(selected) => setData('tags', selected)}
                                        defaultValue={data.tags}
                                        placeholder="Pilih Tags"
                                        variant="default"
                                        maxCount={10}
                                    />
                                    <InputError message={errors.tags} />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="image">Gambar Cover</Label>
                                    <UploadImage
                                        setData={setData}
                                        data={posts.imageSrc}
                                        errors={errors.image}
                                    />
                                    <p className="text-muted-foreground text-[11px]">
                                        Otomatis dioptimasi ke format WebP (maks 1600px).
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </form>
            </div>

            <PreviewModal
                open={previewOpen}
                onClose={() => setPreviewOpen(false)}
                title={data.title}
                description={data.description}
                imageSrc={imagePreviewUrl}
                tags={selectedTags}
                categories={categories}
                categoryId={data.category_id}
            />
        </AppLayout>
    );
}
