import { createContext, useContext, useEffect, useRef, useState } from 'react';

export type BookmarkProps = {
    slug: string;
    title: string;
    image: string;
};

type BookmarkContextType = {
    bookmarks: BookmarkProps[];
    addBookmark: (newBookmark: BookmarkProps) => void;
    removeBoomark: (slug: string) => void;
};

const BookmarkContext = createContext<BookmarkContextType | undefined>(undefined);

const readStoredBookmarks = (): BookmarkProps[] => {
    if (typeof window === 'undefined') return [];
    try {
        const saved = localStorage.getItem('bookmarks');
        return saved ? JSON.parse(saved) : [];
    } catch {
        return [];
    }
};

export const BookmarkProvider = ({ children }: { children: React.ReactNode }) => {
    const [bookmarks, setBookmarks] = useState<BookmarkProps[]>([]);
    const hydratedRef = useRef(false);

    useEffect(() => {
        setBookmarks(readStoredBookmarks());
        hydratedRef.current = true;
    }, []);

    useEffect(() => {
        if (!hydratedRef.current || typeof window === 'undefined') return;
        try {
            localStorage.setItem('bookmarks', JSON.stringify(bookmarks));
        } catch {
            // ignore storage quota errors
        }
    }, [bookmarks]);

    const addBookmark = (newBookmark: BookmarkProps) => {
        setBookmarks((prev) => {
            if (prev.some((b) => b.slug === newBookmark.slug)) return prev;
            return [...prev, newBookmark];
        });
    };

    const removeBoomark = (slug: string) => {
        setBookmarks((prev) => prev.filter((bookmark) => bookmark.slug !== slug));
    };

    return (
        <BookmarkContext.Provider value={{ bookmarks, addBookmark, removeBoomark }}>
            {children}
        </BookmarkContext.Provider>
    );
};

const useBookmark = () => {
    const context = useContext(BookmarkContext);
    if (!context) {
        throw new Error('useBookmark must be used within a BookmarkProvider');
    }
    return context;
};

export default useBookmark;
