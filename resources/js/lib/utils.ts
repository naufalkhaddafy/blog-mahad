import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

const stripHtmlSsr = (html: string): string => {
    return html
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/\s+/g, ' ')
        .trim();
};

export const getLimitTextContent = (html: string, maxLength: number) => {
    if (!html) return '';

    let stringText = '';
    if (typeof DOMParser !== 'undefined') {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        stringText = doc.body.textContent || '';
    } else {
        stringText = stripHtmlSsr(html);
    }

    if (stringText.length <= maxLength) return stringText;
    const cutIndex = stringText.lastIndexOf(' ', maxLength);
    return stringText.substring(0, cutIndex > 0 ? cutIndex : maxLength) + '...';
};

export const asset = (url: string) => {
    const cleanPath = url.replace(/^\/+/, '');
    if (typeof window !== 'undefined' && window.location?.origin) {
        return `${window.location.origin}/${cleanPath}`;
    }
    return `/${cleanPath}`;
};
