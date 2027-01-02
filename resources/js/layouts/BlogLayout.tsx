import { AnnouncementBar } from '@/components/blog/AnnouncementBar';
import { BlogToaster } from '@/components/blog/BlogToaster';
import { ContentBottomFix } from '@/components/blog/ContentBottomFix';
import { Footer } from '@/components/blog/Footer';
import { Navbar } from '@/components/blog/Navbar';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { Container } from '@/components/Container';
import { BookmarkProvider } from '@/hooks/useBookmark';
import { RadioProvider } from '@/hooks/useRadio';
import { BreadcrumbItem } from '@/types';

const BlogLayout = ({
    children,
    breadcrumbs = [],
}: {
    children: React.ReactNode;
    breadcrumbs?: BreadcrumbItem[];
}) => {
    return (
        <BookmarkProvider>
            <RadioProvider>
                <div className="bg-background text-foreground relative flex min-h-screen flex-col overflow-x-clip">
                    <header className="border-border/80 bg-background/85 sticky top-0 z-30 overflow-x-clip border-b backdrop-blur-md">
                        <AnnouncementBar />
                        <Navbar />
                    </header>

                    {breadcrumbs.length > 0 && (
                        <div className="border-border/60 bg-card/50 border-b py-2.5">
                            <Container className="max-w-7xl">
                                <Breadcrumbs breadcrumbs={breadcrumbs} />
                            </Container>
                        </div>
                    )}

                    <main className="content-container flex-1">{children}</main>

                    <Footer />
                    <ContentBottomFix />
                    <BlogToaster />
                </div>
            </RadioProvider>
        </BookmarkProvider>
    );
};

export default BlogLayout;
