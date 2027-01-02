import InputError from '@/components/input-error';
import { ImageUp, XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function UploadImageChannel({
    setData,
    errors,
    data,
}: {
    setData: (field: string, value: File | null | string) => void;
    errors?: string;
    data: string | File;
}) {
    const [imagePreview, setImagePreview] = useState<string>('');

    useEffect(() => {
        if (typeof data === 'string') {
            setImagePreview(data);
        } else if (data instanceof File) {
            const objectUrl = URL.createObjectURL(data);
            setImagePreview(objectUrl);

            return () => URL.revokeObjectURL(objectUrl);
        }
    }, [data]);

    const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setData('image', file);
    };

    const fileDelete = () => {
        setImagePreview('');
        setData('image', '');
    };
    return (
        <div className="w-full">
            {imagePreview ? (
                <>
                    <div className="relative">
                        <button
                            type="button"
                            onClick={fileDelete}
                            aria-label="Hapus gambar"
                            className="absolute top-2.5 right-2.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-gray-900/60 text-white transition hover:bg-gray-900/80"
                        >
                            <XIcon className="h-4 w-4 stroke-2" />
                        </button>
                        <img
                            className="aspect-square w-full rounded-xl border object-cover"
                            src={imagePreview}
                            alt="Preview"
                        />
                    </div>
                    <InputError className="mt-2" message={errors} />
                </>
            ) : (
                <label htmlFor="channel-image-file" className="block">
                    <div className="border-border bg-muted/40 hover:border-primary/60 hover:bg-muted/70 flex aspect-square cursor-pointer items-center justify-center rounded-xl border-2 border-dashed p-6 transition">
                        <div className="flex flex-col items-center justify-center text-center">
                            <ImageUp className="text-muted-foreground inline h-6 w-6 stroke-[1.5]" />
                            <div className="text-foreground mt-2 text-sm font-medium">Upload Logo Channel</div>
                            <div className="text-muted-foreground mt-0.5 text-xs">720 × 720 (1:1) · WebP</div>
                        </div>
                    </div>
                    <input
                        type="file"
                        accept="image/*"
                        onChange={onFileChange}
                        name="image"
                        id="channel-image-file"
                        className="sr-only"
                    />
                </label>
            )}
        </div>
    );
}
