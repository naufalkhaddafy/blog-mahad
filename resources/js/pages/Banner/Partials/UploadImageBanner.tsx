import InputError from '@/components/input-error';
import { ImageUp, XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function UploadImageBanner({
    setData,
    errors,
    data,
}: {
    setData: (field: string, value: File | null) => void;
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
        setData('image', null);
    };
    return (
        <div className="w-full">
            {imagePreview ? (
                <>
                    <div className="relative">
                        <button
                            onClick={fileDelete}
                            className="absolute top-0 right-0 mt-4 mr-4 flex h-7 w-7 items-center justify-center rounded-full bg-gray-900/50 px-2 py-1 text-xs text-white uppercase hover:bg-gray-900/70"
                        >
                            <XIcon className="h-6 w-6 stroke-2" />
                        </button>
                        <img
                            className="mb-4 w-full rounded-lg"
                            width="1280"
                            height="720"
                            src={imagePreview}
                            alt="Preview"
                        />
                    </div>
                    <InputError className="mt-2" message={errors} />
                </>
            ) : (
                <label htmlFor="image" className="block">
                    <div className="border-border bg-muted/40 hover:border-primary/60 hover:bg-muted/70 flex aspect-16/9 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed p-10 transition">
                        <div className="flex flex-col items-center justify-center">
                            <ImageUp className="text-muted-foreground inline h-6 w-6 stroke-[1.5]" />
                            <div className="text-foreground my-2 text-sm font-medium">Upload image</div>
                            <div className="text-muted-foreground text-xl">1280 × 720 (16:9)</div>
                        </div>
                    </div>
                    <input
                        type="file"
                        onChange={onFileChange}
                        name="image"
                        id="image"
                        className="sr-only"
                    />
                </label>
            )}
        </div>
    );
}
